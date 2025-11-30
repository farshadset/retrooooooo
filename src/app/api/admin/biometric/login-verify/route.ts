import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { verifyAuthenticationResponse } from '@simplewebauthn/server'

// RP (Relying Party) configuration

// Get RP ID from request host
function getRpId(request: NextRequest): string {
  const host = request.headers.get('host') || ''
  // Remove port if exists (for localhost:3000)
  const hostname = host.split(':')[0]
  return hostname
}

// Get origin from request
function getOrigin(request: NextRequest): string {
  const protocol = request.headers.get('x-forwarded-proto') || 'https'
  const host = request.headers.get('host') || ''
  return `${protocol}://${host}`
}

export async function POST(request: NextRequest) {
  const rpID = getRpId(request)
  const origin = getOrigin(request)
  try {
    const { username, credential, challenge, sessionId, discoverable } = await request.json()

    if (!credential) {
      return NextResponse.json(
        { error: 'Credential الزامی است' },
        { status: 400 }
      )
    }

    // بررسی پیکربندی Supabase
    const hasServiceRoleKey = !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !hasServiceRoleKey) {
      return NextResponse.json(
        { error: 'خطا در پیکربندی سرور' },
        { status: 500 }
      )
    }

    // حالت Discoverable - پیدا کردن ادمین از روی credential ID
    if (discoverable && sessionId) {
      // پیدا کردن credential از روی credential_id
      const { data: storedCredential, error: credError } = await supabaseServer
        .from('biometric_credentials')
        .select('*, admins!inner(id, email, name)')
        .eq('credential_id', credential.id)
        .single()

      if (credError || !storedCredential) {
        return NextResponse.json(
          { error: 'این دستگاه برای احراز هویت بیومتریک ثبت نشده است' },
          { status: 404 }
        )
      }

      // دریافت challenge ذخیره شده با session_id
      const { data: savedChallenge, error: challengeError } = await supabaseServer
        .from('biometric_challenges')
        .select('challenge, expires_at')
        .eq('session_id', sessionId)
        .single()

      if (challengeError || !savedChallenge) {
        return NextResponse.json(
          { error: 'Challenge یافت نشد. لطفا دوباره تلاش کنید.' },
          { status: 400 }
        )
      }

      // بررسی انقضای challenge
      if (new Date(savedChallenge.expires_at) < new Date()) {
        return NextResponse.json(
          { error: 'Challenge منقضی شده است. لطفا دوباره تلاش کنید.' },
          { status: 400 }
        )
      }

      // Verify authentication response
      let verification
      try {
        verification = await verifyAuthenticationResponse({
          response: credential,
          expectedChallenge: savedChallenge.challenge,
          expectedOrigin: origin,
          expectedRPID: rpID,
          credential: {
            id: storedCredential.credential_id,
            publicKey: Buffer.from(storedCredential.public_key, 'base64'),
            counter: storedCredential.counter,
            transports: storedCredential.transports
          }
        })
      } catch (error) {
        console.error('Verification error:', error)
        return NextResponse.json(
          { error: 'تأیید احراز هویت ناموفق بود' },
          { status: 400 }
        )
      }

      if (!verification.verified) {
        return NextResponse.json(
          { error: 'احراز هویت ناموفق بود' },
          { status: 401 }
        )
      }

      // به‌روزرسانی counter
      await supabaseServer
        .from('biometric_credentials')
        .update({
          counter: verification.authenticationInfo.newCounter,
          last_used_at: new Date().toISOString()
        })
        .eq('id', storedCredential.id)

      // حذف challenge
      await supabaseServer
        .from('biometric_challenges')
        .delete()
        .eq('session_id', sessionId)

      const admin = storedCredential.admins as { id: string; email: string; name: string }
      return NextResponse.json({
        success: true,
        admin: {
          id: admin.id,
          email: admin.email,
          name: admin.name
        }
      })
    }

    // حالت عادی با username
    if (!username) {
      return NextResponse.json(
        { error: 'نام کاربری الزامی است' },
        { status: 400 }
      )
    }

    // پیدا کردن ادمین
    const isEmail = username.includes('@')
    let query = supabaseServer
      .from('admins')
      .select('id, email, name')
    
    if (isEmail) {
      query = query.eq('email', username)
    } else {
      query = query.or(`email.eq.${username}@admin.com,name.eq.${username}`)
    }
    
    const { data: admins, error: fetchError } = await query.limit(1)

    if (fetchError || !admins || admins.length === 0) {
      return NextResponse.json(
        { error: 'کاربر یافت نشد' },
        { status: 404 }
      )
    }

    const admin = admins[0]

    // دریافت challenge ذخیره شده
    const { data: savedChallenge, error: challengeError } = await supabaseServer
      .from('biometric_challenges')
      .select('challenge, expires_at')
      .eq('admin_id', admin.id)
      .single()

    if (challengeError || !savedChallenge) {
      return NextResponse.json(
        { error: 'Challenge یافت نشد. لطفا دوباره تلاش کنید.' },
        { status: 400 }
      )
    }

    // بررسی انقضای challenge
    if (new Date(savedChallenge.expires_at) < new Date()) {
      return NextResponse.json(
        { error: 'Challenge منقضی شده است. لطفا دوباره تلاش کنید.' },
        { status: 400 }
      )
    }

    // دریافت credential ذخیره شده
    const { data: storedCredential, error: credError } = await supabaseServer
      .from('biometric_credentials')
      .select('*')
      .eq('admin_id', admin.id)
      .eq('credential_id', credential.id)
      .single()

    if (credError || !storedCredential) {
      return NextResponse.json(
        { error: 'Credential یافت نشد' },
        { status: 404 }
      )
    }

    // Verify authentication response
    let verification
    try {
      verification = await verifyAuthenticationResponse({
        response: credential,
        expectedChallenge: savedChallenge.challenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
        credential: {
          id: storedCredential.credential_id,
          publicKey: Buffer.from(storedCredential.public_key, 'base64'),
          counter: storedCredential.counter,
          transports: storedCredential.transports
        }
      })
    } catch (error) {
      console.error('Verification error:', error)
      return NextResponse.json(
        { error: 'تأیید احراز هویت ناموفق بود' },
        { status: 400 }
      )
    }

    if (!verification.verified) {
      return NextResponse.json(
        { error: 'احراز هویت ناموفق بود' },
        { status: 401 }
      )
    }

    // به‌روزرسانی counter برای جلوگیری از replay attack
    const { error: updateError } = await supabaseServer
      .from('biometric_credentials')
      .update({
        counter: verification.authenticationInfo.newCounter,
        last_used_at: new Date().toISOString()
      })
      .eq('id', storedCredential.id)

    if (updateError) {
      console.error('Counter update error:', updateError)
    }

    // حذف challenge
    await supabaseServer
      .from('biometric_challenges')
      .delete()
      .eq('admin_id', admin.id)

    return NextResponse.json({
      success: true,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name
      }
    })
  } catch (error) {
    console.error('Login verify error:', error)
    return NextResponse.json(
      { error: 'خطا در احراز هویت' },
      { status: 500 }
    )
  }
}

