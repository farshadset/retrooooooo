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
    
    // در setup از یک IV برای هر دو استفاده می‌شود، پس باید همان IV را برای هر دو استفاده کنیم
    // اما برای سازگاری، از IV اول استفاده می‌کنیم (هر دو باید یکسان باشند)
    const iv = Buffer.from(ivHexX, 'hex')
    
    const decipherX = crypto.createDecipheriv(algorithm, key, iv)
    const decipherY = crypto.createDecipheriv(algorithm, key, iv)
    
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
    const { username, numberPositions } = await request.json()

    // Validate input - numberPositions should be an object with keys 0-9
    if (!username || !numberPositions || typeof numberPositions !== 'object') {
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

    const acceptableRadius = picturePassword.acceptable_radius || 30
    const correctNumber = picturePassword.selected_number

    // بررسی اینکه آیا عدد صحیح در محدوده قابل قبول از نقطه مخفی قرار دارد
    const correctNumberPositions = numberPositions[correctNumber]
    
    if (!correctNumberPositions || !Array.isArray(correctNumberPositions) || correctNumberPositions.length === 0) {
      // عدد صحیح در محدوده تصویر نیست
      await supabaseServer
        .from('picture_passwords')
        .update({
          failed_attempts: (picturePassword.failed_attempts || 0) + 1,
          last_failed_attempt_at: new Date().toISOString()
        })
        .eq('id', picturePassword.id)

      return NextResponse.json(
        { error: 'ورود ناموفق بود' },
        { status: 401 }
      )
    }

    // بررسی همه موقعیت‌های عدد صحیح
    let isWithinRadius = false

    for (const pos of correctNumberPositions) {
      if (typeof pos.x !== 'number' || typeof pos.y !== 'number') continue
      
      const distance = calculateDistance(
        pos.x,
        pos.y,
        decryptedPoint.x,
        decryptedPoint.y
      )
      
      if (distance <= acceptableRadius) {
        isWithinRadius = true
        break
      }
    }

    if (!isWithinRadius) {
      // فقط failed attempts را track می‌کنیم
      await supabaseServer
        .from('picture_passwords')
        .update({
          failed_attempts: (picturePassword.failed_attempts || 0) + 1,
          last_failed_attempt_at: new Date().toISOString()
        })
        .eq('id', picturePassword.id)

      return NextResponse.json(
        { error: 'ورود ناموفق بود' },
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
