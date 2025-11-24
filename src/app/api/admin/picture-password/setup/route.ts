import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

// کلید رمزنگاری (در production باید از environment variable استفاده شود)
const getEncryptionKey = (): Buffer => {
  const key = process.env.PICTURE_PASSWORD_ENCRYPTION_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'default-key-change-in-production'
  // استفاده از SHA-256 برای تولید کلید 32 بایتی برای AES-256
  return crypto.createHash('sha256').update(key).digest()
}

// رمزنگاری مختصات
function encryptCoordinates(x: number, y: number): { encryptedX: string; encryptedY: string } {
  const key = getEncryptionKey()
  const algorithm = 'aes-256-cbc'
  const iv = crypto.randomBytes(16)
  
  const cipherX = crypto.createCipheriv(algorithm, key, iv)
  const cipherY = crypto.createCipheriv(algorithm, key, iv)
  
  let encryptedX = cipherX.update(x.toString(), 'utf8', 'hex')
  encryptedX += cipherX.final('hex')
  
  let encryptedY = cipherY.update(y.toString(), 'utf8', 'hex')
  encryptedY += cipherY.final('hex')
  
  // ذخیره IV با encrypted data
  return {
    encryptedX: iv.toString('hex') + ':' + encryptedX,
    encryptedY: iv.toString('hex') + ':' + encryptedY
  }
}

export async function POST(request: NextRequest) {
  try {
    const { username, password, imageUrl, pointX, pointY, selectedNumber, acceptableRadius } = await request.json()

    if (!username || !password) {
      return NextResponse.json(
        { error: 'نام کاربری و رمز عبور الزامی است' },
        { status: 400 }
      )
    }

    if (!imageUrl || pointX === undefined || pointY === undefined || selectedNumber === undefined) {
      return NextResponse.json(
        { error: 'تصویر، نقطه و عدد الزامی است' },
        { status: 400 }
      )
    }

    if (selectedNumber < 0 || selectedNumber > 9) {
      return NextResponse.json(
        { error: 'عدد باید بین 0 تا 9 باشد' },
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

    // رمزنگاری مختصات
    const { encryptedX, encryptedY } = encryptCoordinates(pointX, pointY)

    // بررسی وجود picture password قبلی
    const { data: existing, error: existingError } = await supabaseServer
      .from('picture_passwords')
      .select('id')
      .eq('admin_id', admin.id)
      .maybeSingle()

    const radius = acceptableRadius || 30

    if (existing && !existingError) {
      // به‌روزرسانی
      const { error: updateError } = await supabaseServer
        .from('picture_passwords')
        .update({
          image_url: imageUrl,
          encrypted_point_x: encryptedX,
          encrypted_point_y: encryptedY,
          selected_number: selectedNumber,
          acceptable_radius: radius,
          enabled: true,
          failed_attempts: 0,
          last_failed_attempt_at: null,
          locked_until: null,
          updated_at: new Date().toISOString()
        })
        .eq('admin_id', admin.id)

      if (updateError) {
        console.error('Error updating picture password:', updateError)
        return NextResponse.json(
          { error: 'خطا در به‌روزرسانی Picture Password' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        message: 'Picture Password با موفقیت به‌روزرسانی شد'
      })
    } else {
      // ایجاد جدید
      const { error: insertError } = await supabaseServer
        .from('picture_passwords')
        .insert({
          admin_id: admin.id,
          image_url: imageUrl,
          encrypted_point_x: encryptedX,
          encrypted_point_y: encryptedY,
          selected_number: selectedNumber,
          acceptable_radius: radius,
          enabled: true
        })

      if (insertError) {
        console.error('Error creating picture password:', insertError)
        return NextResponse.json(
          { error: 'خطا در ایجاد Picture Password' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        message: 'Picture Password با موفقیت ایجاد شد'
      })
    }
  } catch (error) {
    console.error('Picture Password setup error:', error)
    return NextResponse.json(
      { error: 'خطا در پردازش درخواست' },
      { status: 500 }
    )
  }
}

