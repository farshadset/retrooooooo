import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const { username, password, deviceId } = await request.json()

    if (!username || !password || !deviceId) {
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
      .select('id, email, name, password_hash')
    
    if (isEmail) {
      query = query.eq('email', username)
    } else {
      query = query.or(`email.eq.${username}@admin.com,name.eq.${username}`)
    }
    
    const { data: admins, error: fetchError } = await query.limit(1)

    if (fetchError || !admins || admins.length === 0) {
      return NextResponse.json(
        { error: 'کاربر یافت نشد' },
        { status: 404 }
      )
    }

    const admin = admins[0]

    // بررسی رمز عبور
    const isPasswordValid = await bcrypt.compare(password, admin.password_hash)
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'رمز عبور اشتباه است' },
        { status: 401 }
      )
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
