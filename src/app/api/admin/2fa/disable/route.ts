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
    const { username, password, token, useAlternativeMethod } = await request.json()

    // اگر از روش جایگزین استفاده می‌شود، token اختیاری است
    if (!username || !password) {
      return NextResponse.json(
        { error: 'نام کاربری و رمز عبور الزامی است' },
        { status: 400 }
      )
    }

    // اگر از روش عادی استفاده می‌شود، token الزامی است
    if (!useAlternativeMethod && !token) {
      return NextResponse.json(
        { error: 'کد تأیید 2FA الزامی است' },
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

    // بررسی اینکه 2FA فعال است
    if (!admin.two_factor_enabled || !admin.two_factor_verified) {
      return NextResponse.json(
        { error: '2FA فعال نیست' },
        { status: 400 }
      )
    }

    // اگر از روش جایگزین استفاده نمی‌شود، باید کد OTP را بررسی کنیم
    if (!useAlternativeMethod) {
      // بررسی وجود secret
      if (!admin.two_factor_secret) {
        return NextResponse.json(
          { error: 'خطا در اطلاعات 2FA' },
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
    }

    // غیرفعال کردن 2FA و پاک کردن secret
    const { error: updateError } = await supabaseServer
      .from('admins')
      .update({
        two_factor_enabled: false,
        two_factor_verified: false,
        two_factor_secret: null, // پاک کردن secret برای امنیت بیشتر
        updated_at: new Date().toISOString()
      })
      .eq('id', admin.id)

    if (updateError) {
      console.error('Error disabling 2FA:', updateError)
      return NextResponse.json(
        { error: 'خطا در غیرفعال‌سازی 2FA' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: '2FA با موفقیت غیرفعال شد.'
    })
  } catch (error) {
    console.error('2FA Disable error:', error)
    return NextResponse.json(
      { error: 'خطا در پردازش درخواست' },
      { status: 500 }
    )
  }
}








