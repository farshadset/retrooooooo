import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const { username, password, deviceId } = await request.json()

    // فقط رمز عبور و deviceId الزامی است
    if (!password || !deviceId) {
      return NextResponse.json(
        { error: 'رمز عبور و شناسه دستگاه الزامی است' },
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
      const isPasswordValid = await bcrypt.compare(password, foundAdmin.password_hash || '')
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

    // بررسی که دستگاه متعلق به این ادمین باشد
    const { data: device, error: deviceError } = await supabaseServer
      .from('biometric_credentials')
      .select('id')
      .eq('id', deviceId)
      .eq('admin_id', admin.id)
      .single()

    if (deviceError || !device) {
      return NextResponse.json(
        { error: 'دستگاه یافت نشد' },
        { status: 404 }
      )
    }

    // حذف دستگاه
    const { error: deleteError } = await supabaseServer
      .from('biometric_credentials')
      .delete()
      .eq('id', deviceId)

    if (deleteError) {
      console.error('Delete device error:', deleteError)
      return NextResponse.json(
        { error: 'خطا در حذف دستگاه' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'دستگاه با موفقیت حذف شد'
    })
  } catch (error) {
    console.error('Delete device error:', error)
    return NextResponse.json(
      { error: 'خطا در ارتباط با سرور' },
      { status: 500 }
    )
  }
}






