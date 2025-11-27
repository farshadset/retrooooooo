import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { generateAuthenticationOptions } from '@simplewebauthn/server'

// RP (Relying Party) configuration

// Get RP ID from request host
function getRpId(request: NextRequest): string {
  const host = request.headers.get('host') || ''
  // Remove port if exists (for localhost:3000)
  const hostname = host.split(':')[0]
  return hostname
}

export async function POST(request: NextRequest) {
  const rpID = getRpId(request)
  try {
    const { username } = await request.json()

    if (!username) {
      return NextResponse.json(
        { error: 'نام کاربری الزامی است' },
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

    // دریافت credentials ثبت شده
    const { data: credentials, error: credError } = await supabaseServer
      .from('biometric_credentials')
      .select('credential_id, transports')
      .eq('admin_id', admin.id)

    if (credError || !credentials || credentials.length === 0) {
      return NextResponse.json(
        { error: 'احراز هویت بیومتریک برای این کاربر تنظیم نشده است' },
        { status: 404 }
      )
    }

    const allowCredentials = credentials.map(cred => ({
      id: cred.credential_id,
      type: 'public-key' as const,
      transports: (cred.transports || ['internal', 'hybrid']) as ('internal' | 'hybrid' | 'usb' | 'ble' | 'nfc' | 'smart-card')[]
    }))

    // Generate authentication options
    const options = await generateAuthenticationOptions({
      rpID,
      allowCredentials,
      userVerification: 'preferred',
      timeout: 300000 // 5 دقیقه timeout
    })

    // ذخیره challenge
    const { error: challengeError } = await supabaseServer
      .from('biometric_challenges')
      .upsert({
        admin_id: admin.id,
        challenge: options.challenge,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString() // 5 دقیقه
      }, {
        onConflict: 'admin_id'
      })

    if (challengeError) {
      console.error('Challenge save error:', challengeError)
      return NextResponse.json(
        { error: 'خطا در ذخیره challenge' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      options,
      challenge: options.challenge
    })
  } catch (error) {
    console.error('Login options error:', error)
    return NextResponse.json(
      { error: 'خطا در تولید گزینه‌های ورود' },
      { status: 500 }
    )
  }
}

