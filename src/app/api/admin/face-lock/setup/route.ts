import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const { username, password, faceDescriptor } = await request.json()

    if (!username || !password) {
      return NextResponse.json(
        { error: 'نام کاربری و رمز عبور الزامی است' },
        { status: 400 }
      )
    }

    if (!faceDescriptor || !Array.isArray(faceDescriptor) || faceDescriptor.length !== 128) {
      return NextResponse.json(
        { error: 'داده‌های چهره نامعتبر است' },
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

    // بررسی وجود Face Lock قبلی
    const { data: existingFaceLock } = await supabaseServer
      .from('face_locks')
      .select('id')
      .eq('admin_id', admin.id)
      .single()

    // ذخیره یا به‌روزرسانی Face Lock
    const faceDescriptorJson = JSON.stringify(faceDescriptor)

    if (existingFaceLock) {
      // به‌روزرسانی
      const { error: updateError } = await supabaseServer
        .from('face_locks')
        .update({
          face_descriptor: faceDescriptorJson,
          enabled: true,
          updated_at: new Date().toISOString()
        })
        .eq('admin_id', admin.id)

      if (updateError) {
        console.error('Update error:', updateError)
        return NextResponse.json(
          { error: 'خطا در به‌روزرسانی Face Lock' },
          { status: 500 }
        )
      }
    } else {
      // ایجاد جدید
      const { error: insertError } = await supabaseServer
        .from('face_locks')
        .insert({
          admin_id: admin.id,
          face_descriptor: faceDescriptorJson,
          enabled: true
        })

      if (insertError) {
        console.error('Insert error:', insertError)
        return NextResponse.json(
          { error: 'خطا در ثبت Face Lock' },
          { status: 500 }
        )
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Face Lock با موفقیت ثبت شد'
    })
  } catch (error) {
    console.error('Face lock setup error:', error)
    return NextResponse.json(
      { error: 'خطا در ارتباط با سرور' },
      { status: 500 }
    )
  }
}

