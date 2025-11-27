import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'
import { generateRegistrationOptions } from '@simplewebauthn/server'

// RP (Relying Party) configuration
const rpName = 'RETRO Cafe'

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
  try {
    const { username, password } = await request.json()

    if (!username || !password) {
      return NextResponse.json(
        { error: 'نام کاربری و رمز عبور الزامی است' },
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

    // دریافت credentials موجود برای جلوگیری از ثبت مجدد
    const { data: existingCredentials } = await supabaseServer
      .from('biometric_credentials')
      .select('credential_id')
      .eq('admin_id', admin.id)

    // Type assertion for WebAuthn transports
    type TransportType = 'internal' | 'hybrid' | 'usb' | 'ble' | 'nfc'
    const defaultTransports: TransportType[] = ['internal', 'hybrid']
    
    const excludeCredentials = existingCredentials?.map(cred => ({
      id: cred.credential_id,
      type: 'public-key' as const,
      transports: defaultTransports
    })) || []

    // Generate registration options
    const options = await generateRegistrationOptions({
      rpName,
      rpID,
      userID: new TextEncoder().encode(admin.id),
      userName: admin.email,
      userDisplayName: admin.name || admin.email,
      attestationType: 'none',
      excludeCredentials,
      authenticatorSelection: {
        userVerification: 'discouraged', // ساده‌ترین حالت - بدون نیاز به تأیید بیومتریک اجباری
        residentKey: 'discouraged'
      },
      timeout: 300000 // 5 دقیقه timeout
    })

    // ذخیره challenge در دیتابیس یا session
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
    console.error('Register options error:', error)
    return NextResponse.json(
      { error: 'خطا در تولید گزینه‌های ثبت' },
      { status: 500 }
    )
  }
}

