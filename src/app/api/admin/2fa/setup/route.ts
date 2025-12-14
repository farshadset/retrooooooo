import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { authenticator } from 'otplib'
import QRCode from 'qrcode'
import bcrypt from 'bcryptjs'

// تنظیمات TOTP
authenticator.options = {
  step: 30, // کد هر 30 ثانیه تغییر می‌کند
  window: 1, // فقط کد فعلی معتبر است
}

export async function POST(request: NextRequest) {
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

    // پیدا کردن کاربر
    const isEmail = username.includes('@')
    let query = supabaseServer
      .from('admins')
      .select('id, email, name, password_hash, two_factor_enabled, two_factor_verified')
    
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

    // اگر 2FA قبلاً فعال شده و تأیید شده، اجازه فعال‌سازی مجدد نده
    if (admin.two_factor_enabled && admin.two_factor_verified) {
      return NextResponse.json(
        { error: '2FA قبلاً فعال شده است. برای غیرفعال کردن، ابتدا باید آن را غیرفعال کنید.' },
        { status: 400 }
      )
    }

    // تولید secret key جدید
    const secret = authenticator.generateSecret()
    
    // ساخت label برای QR Code (مطابق استاندارد Google Authenticator)
    const serviceName = 'Retro Menu Admin'
    const accountName = admin.email || admin.name || username
    const otpAuthUrl = authenticator.keyuri(accountName, serviceName, secret)

    // تولید QR Code
    const qrCodeDataUrl = await QRCode.toDataURL(otpAuthUrl)

    // ذخیره secret در دیتابیس (قبل از تأیید)
    const { error: updateError } = await supabaseServer
      .from('admins')
      .update({
        two_factor_secret: secret,
        two_factor_enabled: false, // هنوز فعال نشده، باید تأیید شود
        two_factor_verified: false, // هنوز تأیید نشده
        updated_at: new Date().toISOString()
      })
      .eq('id', admin.id)

    if (updateError) {
      console.error('Error updating admin 2FA secret:', updateError)
      return NextResponse.json(
        { error: 'خطا در ذخیره‌سازی اطلاعات' },
        { status: 500 }
      )
    }

    // بازگرداندن QR Code و secret (فقط برای این درخواست)
    return NextResponse.json({
      success: true,
      qrCode: qrCodeDataUrl,
      secret: secret, // فقط برای نمایش در صورت نیاز (اختیاری)
      message: 'QR Code تولید شد. لطفاً آن را با Google Authenticator اسکن کنید.'
    })
  } catch (error) {
    console.error('2FA Setup error:', error)
    return NextResponse.json(
      { error: 'خطا در پردازش درخواست' },
      { status: 500 }
    )
  }
}











