import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import crypto from 'crypto'

// کلید رمزنگاری (باید همان کلید setup باشد)
const getEncryptionKey = (): Buffer => {
  const key = process.env.PICTURE_PASSWORD_ENCRYPTION_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'default-key-change-in-production'
  // استفاده از SHA-256 برای تولید کلید 32 بایتی برای AES-256
  return crypto.createHash('sha256').update(key).digest()
}

// رمزگشایی مختصات
function decryptCoordinates(encryptedX: string, encryptedY: string): { x: number; y: number } | null {
  try {
    const key = getEncryptionKey()
    const algorithm = 'aes-256-cbc'
    
    const [ivHexX, encryptedDataX] = encryptedX.split(':')
    const [ivHexY, encryptedDataY] = encryptedY.split(':')
    
    if (!ivHexX || !encryptedDataX || !ivHexY || !encryptedDataY) {
      return null
    }
    
    const ivX = Buffer.from(ivHexX, 'hex')
    const ivY = Buffer.from(ivHexY, 'hex')
    
    const decipherX = crypto.createDecipheriv(algorithm, key, ivX)
    const decipherY = crypto.createDecipheriv(algorithm, key, ivY)
    
    let decryptedX = decipherX.update(encryptedDataX, 'hex', 'utf8')
    decryptedX += decipherX.final('utf8')
    
    let decryptedY = decipherY.update(encryptedDataY, 'hex', 'utf8')
    decryptedY += decipherY.final('utf8')
    
    return {
      x: parseFloat(decryptedX),
      y: parseFloat(decryptedY)
    }
  } catch (error) {
    console.error('Decryption error:', error)
    return null
  }
}

// محاسبه فاصله بین دو نقطه
function calculateDistance(x1: number, y1: number, x2: number, y2: number): number {
  return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2))
}

export async function POST(request: NextRequest) {
  try {
    const { username, selectedNumber, dropX, dropY } = await request.json()

    if (!username || selectedNumber === undefined || dropX === undefined || dropY === undefined) {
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
      .select('id, email, name')
    
    if (isEmail) {
      query = query.eq('email', username)
    } else {
      query = query.or(`email.eq.${username}@admin.com,name.eq.${username}`)
    }
    
    const { data: admins, error: fetchError } = await query.limit(1)

    if (fetchError || !admins || admins.length === 0) {
      return NextResponse.json(
        { error: 'نام کاربری اشتباه است' },
        { status: 401 }
      )
    }

    const admin = admins[0]

    // دریافت Picture Password
    const { data: picturePassword, error: ppError } = await supabaseServer
      .from('picture_passwords')
      .select('*')
      .eq('admin_id', admin.id)
      .eq('enabled', true)
      .single()

    if (ppError || !picturePassword) {
      return NextResponse.json(
        { error: 'Picture Password تنظیم نشده است' },
        { status: 404 }
      )
    }

    // بررسی lock شدن - موقتاً غیرفعال برای تست
    // TODO: در production این بخش را فعال کنید
    /*
    if (picturePassword.locked_until) {
      const lockedUntil = new Date(picturePassword.locked_until)
      if (lockedUntil > new Date()) {
        const minutesLeft = Math.ceil((lockedUntil.getTime() - Date.now()) / 60000)
        return NextResponse.json(
          { error: `حساب به دلیل تلاش‌های ناموفق قفل شده است. لطفا ${minutesLeft} دقیقه دیگر تلاش کنید.` },
          { status: 423 }
        )
      } else {
        // Unlock
        await supabaseServer
          .from('picture_passwords')
          .update({
            locked_until: null,
            failed_attempts: 0
          })
          .eq('id', picturePassword.id)
      }
    }
    */

    // بررسی عدد انتخاب شده
    if (picturePassword.selected_number !== selectedNumber) {
      // Rate limiting موقتاً غیرفعال برای تست
      // TODO: در production این بخش را فعال کنید
      /*
      const newFailedAttempts = (picturePassword.failed_attempts || 0) + 1
      const updateData: any = {
        failed_attempts: newFailedAttempts,
        last_failed_attempt_at: new Date().toISOString()
      }

      // اگر بیش از 5 تلاش ناموفق، قفل کن
      if (newFailedAttempts >= 5) {
        updateData.locked_until = new Date(Date.now() + 15 * 60 * 1000).toISOString() // 15 دقیقه
      }

      await supabaseServer
        .from('picture_passwords')
        .update(updateData)
        .eq('id', picturePassword.id)
      */

      return NextResponse.json(
        { error: 'عدد انتخاب شده اشتباه است' },
        { status: 401 }
      )
    }

    // رمزگشایی مختصات نقطه مخفی
    const decryptedPoint = decryptCoordinates(
      picturePassword.encrypted_point_x,
      picturePassword.encrypted_point_y
    )

    if (!decryptedPoint) {
      return NextResponse.json(
        { error: 'خطا در رمزگشایی مختصات' },
        { status: 500 }
      )
    }

    // محاسبه فاصله
    const distance = calculateDistance(
      dropX,
      dropY,
      decryptedPoint.x,
      decryptedPoint.y
    )

    const acceptableRadius = picturePassword.acceptable_radius || 30

    // Debug logging
    console.log('Login API Debug:', {
      dropX,
      dropY,
      decryptedPointX: decryptedPoint.x,
      decryptedPointY: decryptedPoint.y,
      distance,
      acceptableRadius,
      selectedNumber,
      expectedNumber: picturePassword.selected_number
    })

    if (distance > acceptableRadius) {
      // Rate limiting موقتاً غیرفعال برای تست
      // TODO: در production این بخش را فعال کنید
      /*
      const newFailedAttempts = (picturePassword.failed_attempts || 0) + 1
      const updateData: any = {
        failed_attempts: newFailedAttempts,
        last_failed_attempt_at: new Date().toISOString()
      }

      if (newFailedAttempts >= 5) {
        updateData.locked_until = new Date(Date.now() + 15 * 60 * 1000).toISOString()
      }

      await supabaseServer
        .from('picture_passwords')
        .update(updateData)
        .eq('id', picturePassword.id)
      */

      return NextResponse.json(
        { error: 'نقطه drop شده در شعاع قابل قبول نیست' },
        { status: 401 }
      )
    }

    // موفقیت! Reset failed attempts
    await supabaseServer
      .from('picture_passwords')
      .update({
        failed_attempts: 0,
        last_failed_attempt_at: null,
        locked_until: null
      })
      .eq('id', picturePassword.id)

    return NextResponse.json({
      success: true,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name
      }
    })
  } catch (error) {
    console.error('Picture Password login error:', error)
    return NextResponse.json(
      { error: 'خطا در پردازش درخواست' },
      { status: 500 }
    )
  }
}

