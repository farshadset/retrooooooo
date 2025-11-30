import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json()

    // فقط رمز عبور الزامی است
    if (!password) {
      return NextResponse.json(
        { error: 'رمز عبور الزامی است' },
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

    let admin: any = null

    // اگر username وارد شده، با username پیدا کن
    if (username) {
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
          { error: 'رمز عبور اشتباه است' },
          { status: 401 }
        )
      }

      const foundAdmin = admins[0]

      // بررسی رمز عبور
      if (!foundAdmin.password_hash) {
        return NextResponse.json(
          { error: 'رمز عبور تنظیم نشده است' },
          { status: 401 }
        )
      }

      const isPasswordValid = await bcrypt.compare(password, foundAdmin.password_hash)
      if (!isPasswordValid) {
        return NextResponse.json(
          { error: 'رمز عبور اشتباه است' },
          { status: 401 }
        )
      }
      
      admin = foundAdmin
    } else {
      // اگر username نداریم، رمز عبور رو با همه ادمین‌ها چک کن
      const { data: allAdmins, error: fetchError } = await supabaseServer
        .from('admins')
        .select('id, email, name, password_hash')

      if (fetchError || !allAdmins || allAdmins.length === 0) {
        return NextResponse.json(
          { error: 'رمز عبور اشتباه است' },
          { status: 401 }
        )
      }

      // پیدا کردن ادمینی که رمز عبورش match میکنه
      for (const a of allAdmins) {
        if (a.password_hash) {
          const isValid = await bcrypt.compare(password, a.password_hash)
          if (isValid) {
            admin = a
            break
          }
        }
      }

      if (!admin) {
        return NextResponse.json(
          { error: 'رمز عبور اشتباه است' },
          { status: 401 }
        )
      }
    }

    // دریافت credentials (همه دستگاه‌ها)
    const { data: credentials, error: credError } = await supabaseServer
      .from('biometric_credentials')
      .select('id, device_name, device_type, created_at, last_used_at')
      .eq('admin_id', admin.id)
      .order('created_at', { ascending: false })

    if (credError || !credentials || credentials.length === 0) {
      return NextResponse.json({
        success: true,
        credential: null,
        credentials: [],
        message: 'احراز هویت بیومتریک تنظیم نشده است'
      })
    }

    return NextResponse.json({
      success: true,
      credential: credentials[0], // اولین credential برای سازگاری با کد قبلی
      credentials // همه credentials
    })
  } catch (error) {
    console.error('Get biometric error:', error)
    return NextResponse.json(
      { error: 'خطا در ارتباط با سرور' },
      { status: 500 }
    )
  }
}

