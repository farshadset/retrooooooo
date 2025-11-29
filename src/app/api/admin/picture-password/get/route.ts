import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

// کلید رمزنگاری (باید همان کلید setup باشد)
const getEncryptionKey = (): Buffer => {
  const key = process.env.PICTURE_PASSWORD_ENCRYPTION_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'default-key-change-in-production'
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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const { username, password } = body

    // بررسی پیکربندی Supabase
    const hasServiceRoleKey = !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !hasServiceRoleKey) {
      return NextResponse.json(
        { error: 'خطا در پیکربندی سرور' },
        { status: 500 }
      )
    }

    // اگر username ارائه نشده، اولین Picture Password فعال را برگردان (برای ورود بدون username)
    if (!username) {
      // دریافت اولین Picture Password فعال با تمام اطلاعات لازم
      const { data: picturePasswords, error: ppError } = await supabaseServer
        .from('picture_passwords')
        .select('admin_id, image_url, enabled, acceptable_radius, selected_number, encrypted_point_x, encrypted_point_y')
        .eq('enabled', true)
        .not('image_url', 'is', null)
        .limit(1)

      if (ppError) {
        console.error('Error fetching picture password:', ppError)
        return NextResponse.json({
          success: false,
          error: 'خطا در دریافت Picture Password'
        }, { status: 500 })
      }

      if (!picturePasswords || picturePasswords.length === 0) {
        return NextResponse.json({
          success: false,
          error: 'Picture Password تنظیم نشده است'
        }, { status: 404 })
      }

      const picturePassword = picturePasswords[0]

      // رمزگشایی مختصات نقطه مخفی برای ارسال به فرانت‌اند
      // این برای جلوگیری از اسپان عدد انتخابی در شعاع نقطه مخفی است
      let forbiddenZone = null
      if (picturePassword.encrypted_point_x && picturePassword.encrypted_point_y) {
        const point = decryptCoordinates(
          picturePassword.encrypted_point_x,
          picturePassword.encrypted_point_y
        )
        if (point) {
          forbiddenZone = {
            x: point.x,
            y: point.y,
            radius: picturePassword.acceptable_radius || 30
          }
        }
      }

      return NextResponse.json({
        success: true,
        picturePassword: {
          imageUrl: picturePassword.image_url,
          enabled: picturePassword.enabled,
          acceptableRadius: picturePassword.acceptable_radius,
          selectedNumber: picturePassword.selected_number,
          forbiddenZone: forbiddenZone
        }
      })
    }

    // اگر username ارائه شده، ادمین مربوطه را پیدا کن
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

    // دریافت Picture Password
    const { data: picturePassword, error: ppError } = await supabaseServer
      .from('picture_passwords')
      .select('image_url, selected_number, enabled, acceptable_radius')
      .eq('admin_id', admin.id)
      .maybeSingle()

    if (ppError) {
      console.error('Error fetching picture password:', ppError)
      return NextResponse.json({
        success: false,
        error: 'خطا در دریافت Picture Password'
      }, { status: 500 })
    }

    if (!picturePassword) {
      return NextResponse.json({
        success: true,
        picturePassword: null,
        message: 'Picture Password تنظیم نشده است'
      })
    }

    // بررسی اینکه تصویر تنظیم شده باشد
    if (!picturePassword.image_url) {
      return NextResponse.json({
        success: false,
        error: 'تصویر Picture Password تنظیم نشده است'
      }, { status: 404 })
    }

    // اگر password ارائه شده، اطلاعات کامل را برگردان
    if (password) {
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

      return NextResponse.json({
        success: true,
        picturePassword: {
          imageUrl: picturePassword.image_url,
          selectedNumber: picturePassword.selected_number,
          enabled: picturePassword.enabled,
          acceptableRadius: picturePassword.acceptable_radius
        }
      })
    } else {
      // بدون password، فقط image URL را برگردان (برای صفحه login)
      return NextResponse.json({
        success: true,
        picturePassword: {
          imageUrl: picturePassword.image_url,
          enabled: picturePassword.enabled,
          acceptableRadius: picturePassword.acceptable_radius
        }
      })
    }
  } catch (error) {
    console.error('Get Picture Password error:', error)
    return NextResponse.json(
      { error: 'خطا در پردازش درخواست' },
      { status: 500 }
    )
  }
}

