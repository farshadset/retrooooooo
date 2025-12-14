import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { authenticator } from 'otplib'
import bcrypt from 'bcryptjs'

// تنظیمات TOTP
authenticator.options = {
  step: 30,
  window: 1,
}

export async function POST(request: NextRequest) {
  try {
    const { username, password, token } = await request.json()

    if (!username || !password || !token) {
      return NextResponse.json(
        { error: 'نام کاربری، رمز عبور و کد تأیید الزامی است' },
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

    // پیدا کردن کاربر
    const isEmail = username.includes('@')
    let query = supabaseServer
      .from('admins')
      .select('id, email, name, password_hash, two_factor_secret, two_factor_enabled, two_factor_verified')
    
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

    // بررسی وجود secret
    if (!admin.two_factor_secret) {
      return NextResponse.json(
        { error: 'ابتدا باید QR Code را تولید کنید' },
        { status: 400 }
      )
    }

    // بررسی اعتبار کد OTP
    const isValid = authenticator.verify({
      token,
      secret: admin.two_factor_secret,
    })

    if (!isValid) {
      return NextResponse.json(
        { error: 'کد تأیید نامعتبر است. لطفاً کد جدیدی از Google Authenticator دریافت کنید.' },
        { status: 401 }
      )
    }

    // فعال کردن 2FA
    const { error: updateError } = await supabaseServer
      .from('admins')
      .update({
        two_factor_enabled: true,
        two_factor_verified: true,
        updated_at: new Date().toISOString()
      })
      .eq('id', admin.id)

    if (updateError) {
      console.error('Error enabling 2FA:', updateError)
      return NextResponse.json(
        { error: 'خطا در فعال‌سازی 2FA' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: '2FA با موفقیت فعال شد.'
    })
  } catch (error) {
    console.error('2FA Verify error:', error)
    return NextResponse.json(
      { error: 'خطا در پردازش درخواست' },
      { status: 500 }
    )
  }
}











