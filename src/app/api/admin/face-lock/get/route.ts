import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json()

    if (!username) {
      return NextResponse.json(
        { error: 'نام کاربری الزامی است' },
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

    // اگر password ارائه شده، بررسی رمز عبور
    if (password) {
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
    }

    // دریافت Face Lock
    const { data: faceLock, error: flError } = await supabaseServer
      .from('face_locks')
      .select('id, enabled, created_at, updated_at')
      .eq('admin_id', admin.id)
      .single()

    if (flError || !faceLock) {
      return NextResponse.json({
        success: true,
        faceLock: null,
        message: 'Face Lock تنظیم نشده است'
      })
    }

    return NextResponse.json({
      success: true,
      faceLock: {
        id: faceLock.id,
        enabled: faceLock.enabled,
        created_at: faceLock.created_at,
        updated_at: faceLock.updated_at
      }
    })
  } catch (error) {
    console.error('Face lock get error:', error)
    return NextResponse.json(
      { error: 'خطا در ارتباط با سرور' },
      { status: 500 }
    )
  }
}

