import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

export async function POST(request: NextRequest) {
  try {
    const { username, credentialId } = await request.json()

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
      .select('id')
    
    if (isEmail) {
      query = query.eq('email', username)
    } else {
      query = query.or(`email.eq.${username}@admin.com,name.eq.${username}`)
    }
    
    const { data: admins, error: fetchError } = await query.limit(1)

    if (fetchError || !admins || admins.length === 0) {
      return NextResponse.json({
        success: true,
        hasCredential: false,
        isSameDevice: false
      })
    }

    const admin = admins[0]

    // بررسی وجود credential
    const { data: credential, error: credError } = await supabaseServer
      .from('biometric_credentials')
      .select('credential_id')
      .eq('admin_id', admin.id)
      .single()

    if (credError || !credential) {
      return NextResponse.json({
        success: true,
        hasCredential: false,
        isSameDevice: false
      })
    }

    // اگر credentialId ارسال شده، چک کن که match می‌کنه یا نه
    if (credentialId) {
      const isSameDevice = credential.credential_id === credentialId
      return NextResponse.json({
        success: true,
        hasCredential: true,
        isSameDevice
      })
    }

    // اگر credentialId ارسال نشده، فقط بگو که credential وجود داره
    return NextResponse.json({
      success: true,
      hasCredential: true,
      isSameDevice: null // نمی‌دونیم چون credentialId رو نداریم
    })
  } catch (error) {
    console.error('Check device error:', error)
    return NextResponse.json(
      { error: 'خطا در ارتباط با سرور' },
      { status: 500 }
    )
  }
}








