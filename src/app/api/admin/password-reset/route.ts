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
    const { username, twoFactorToken, newPassword } = await request.json()

    if (!username || !twoFactorToken || !newPassword) {
      return NextResponse.json(
        { error: 'نام کاربری، کد تأیید 2FA و رمز عبور جدید الزامی است' },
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
      .select('id, email, name, two_factor_enabled, two_factor_verified, two_factor_secret')
    
    if (isEmail) {
      query = query.eq('email', username)
    } else {
      query = query.or(`email.eq.${username}@admin.com,name.eq.${username}`)
    }
    
    const { data: admins, error: fetchError } = await query.limit(1)

    if (fetchError || !admins || admins.length === 0) {
      return NextResponse.json(
        { error: 'نام کاربری یافت نشد' },
        { status: 404 }
      )
    }

    const admin = admins[0]

    // بررسی اینکه 2FA فعال است
    if (!admin.two_factor_enabled || !admin.two_factor_verified) {
      return NextResponse.json(
        { error: '2FA برای این حساب فعال نیست. برای بازیابی رمز عبور، باید 2FA فعال باشد.' },
        { status: 400 }
      )
    }

    // بررسی وجود secret
    if (!admin.two_factor_secret) {
      return NextResponse.json(
        { error: 'خطا در اطلاعات 2FA' },
        { status: 500 }
      )
    }

    // بررسی اعتبار کد OTP
    const isValid = authenticator.verify({
      token: twoFactorToken,
      secret: admin.two_factor_secret,
    })

    if (!isValid) {
      return NextResponse.json(
        { error: 'کد تأیید 2FA نامعتبر است. لطفاً کد جدیدی از Google Authenticator دریافت کنید.' },
        { status: 401 }
      )
    }

    // بررسی قدرت رمز عبور جدید (حداقل 6 کاراکتر)
    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'رمز عبور جدید باید حداقل 6 کاراکتر باشد' },
        { status: 400 }
      )
    }

    // هش کردن رمز عبور جدید
    const saltRounds = 10
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds)

    // به‌روزرسانی رمز عبور
    const { error: updateError } = await supabaseServer
      .from('admins')
      .update({
        password_hash: newPasswordHash,
        updated_at: new Date().toISOString()
      })
      .eq('id', admin.id)

    if (updateError) {
      console.error('Error updating password:', updateError)
      return NextResponse.json(
        { error: 'خطا در به‌روزرسانی رمز عبور' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'رمز عبور با موفقیت تغییر یافت.'
    })
  } catch (error) {
    console.error('Password reset error:', error)
    return NextResponse.json(
      { error: 'خطا در پردازش درخواست' },
      { status: 500 }
    )
  }
}











