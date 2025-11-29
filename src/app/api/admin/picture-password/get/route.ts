import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'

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
      // دریافت اولین Picture Password فعال
      const { data: picturePasswords, error: ppError } = await supabaseServer
        .from('picture_passwords')
        .select('admin_id, image_url, enabled, acceptable_radius')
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

      return NextResponse.json({
        success: true,
        picturePassword: {
          imageUrl: picturePassword.image_url,
          enabled: picturePassword.enabled,
          acceptableRadius: picturePassword.acceptable_radius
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

