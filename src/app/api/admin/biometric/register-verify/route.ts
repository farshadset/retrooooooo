import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'
import { verifyRegistrationResponse } from '@simplewebauthn/server'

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
    const { username, password, credential, challenge } = await request.json()

    if (!username || !password || !credential) {
      return NextResponse.json(
        { error: 'تمام فیلدها الزامی است' },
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
      .select('id, email, name, password_hash')
    
    if (isEmail) {
      query = query.eq('email', username)
    } else {
      query = query.or(`email.eq.${username}@admin.com,name.eq.${username}`)
    }
    
    const { data: admins, error: fetchError } = await query.limit(1)

    if (fetchError || !admins || admins.length === 0) {
      return NextResponse.json(
        { error: 'نام کاربری یا رمز عبور اشتباه است' },
        { status: 401 }
      )
    }

    const admin = admins[0]

    // بررسی رمز عبور
    if (!admin.password_hash) {
      return NextResponse.json(
        { error: 'رمز عبور تنظیم نشده است' },
        { status: 401 }
      )
    }

    const isPasswordValid = await bcrypt.compare(password, admin.password_hash)
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'نام کاربری یا رمز عبور اشتباه است' },
        { status: 401 }
      )
    }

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

    // Verify registration response
    let verification
    try {
      verification = await verifyRegistrationResponse({
        response: credential,
        expectedChallenge: savedChallenge.challenge,
        expectedOrigin: origin,
        expectedRPID: rpID
      })
    } catch (error) {
      console.error('Verification error:', error)
      return NextResponse.json(
        { error: 'تأیید credential ناموفق بود' },
        { status: 400 }
      )
    }

    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json(
        { error: 'تأیید credential ناموفق بود' },
        { status: 400 }
      )
    }

    const { credential: verifiedCredential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo

    // بررسی که credential تکراری نباشد
    const { data: existingCred } = await supabaseServer
      .from('biometric_credentials')
      .select('id')
      .eq('credential_id', credential.id)
      .single()

    if (existingCred) {
      return NextResponse.json(
        { error: 'این دستگاه قبلاً ثبت شده است' },
        { status: 400 }
      )
    }

    // ذخیره credential جدید (بدون حذف قبلی‌ها - حالا چند دستگاه پشتیبانی میشه)
    // credential.id از مرورگر همان base64url encoded ID است که باید ذخیره شود
    const { error: saveError } = await supabaseServer
      .from('biometric_credentials')
      .insert({
        admin_id: admin.id,
        credential_id: credential.id, // استفاده از credential.id اصلی (base64url از مرورگر)
        public_key: Buffer.from(verifiedCredential.publicKey).toString('base64'),
        counter: verifiedCredential.counter,
        device_type: credentialDeviceType,
        backed_up: credentialBackedUp,
        transports: credential.response.transports || [],
        device_name: getDeviceInfo(request)
      })

    if (saveError) {
      console.error('Save credential error:', saveError)
      return NextResponse.json(
        { error: 'خطا در ذخیره credential' },
        { status: 500 }
      )
    }

    // حذف challenge
    await supabaseServer
      .from('biometric_challenges')
      .delete()
      .eq('admin_id', admin.id)

    return NextResponse.json({
      success: true,
      message: 'احراز هویت بیومتریک با موفقیت ثبت شد'
    })
  } catch (error) {
    console.error('Register verify error:', error)
    return NextResponse.json(
      { error: 'خطا در ثبت credential' },
      { status: 500 }
    )
  }
}

// تشخیص نام دستگاه و مرورگر از User-Agent
function getDeviceInfo(request: NextRequest): string {
  const userAgent = request.headers.get('user-agent') || ''
  
  // تشخیص دستگاه
  let device = 'دستگاه نامشخص'
  if (userAgent.includes('iPhone')) device = 'iPhone'
  else if (userAgent.includes('iPad')) device = 'iPad'
  else if (userAgent.includes('Android')) {
    // تلاش برای گرفتن مدل گوشی
    const match = userAgent.match(/Android[^;]*;\s*([^)]+)/)
    if (match && match[1]) {
      device = match[1].split(' Build')[0].trim()
    } else {
      device = 'Android'
    }
  }
  else if (userAgent.includes('Windows')) device = 'Windows'
  else if (userAgent.includes('Macintosh') || userAgent.includes('Mac OS')) device = 'Mac'
  else if (userAgent.includes('Linux')) device = 'Linux'
  
  // تشخیص مرورگر
  let browser = ''
  if (userAgent.includes('Firefox')) browser = 'Firefox'
  else if (userAgent.includes('Edg/')) browser = 'Edge'
  else if (userAgent.includes('OPR/') || userAgent.includes('Opera')) browser = 'Opera'
  else if (userAgent.includes('Chrome')) browser = 'Chrome'
  else if (userAgent.includes('Safari')) browser = 'Safari'
  
  if (browser) {
    return `${device} - ${browser}`
  }
  return device
}

