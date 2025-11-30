import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

export async function POST(request: NextRequest) {
  try {
    const { username } = await request.json()

    // بررسی پیکربندی Supabase
    const hasServiceRoleKey = !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !hasServiceRoleKey) {
      return NextResponse.json(
        { error: 'خطا در پیکربندی سرور' },
        { status: 500 }
      )
    }

    // اگر username خالی باشد، بررسی کن که آیا هیچ biometric credential ای وجود دارد
    if (!username) {
      const { data: anyCredential, error: anyCredError } = await supabaseServer
        .from('biometric_credentials')
        .select('id')
        .limit(1)
      
      return NextResponse.json({
        success: true,
        hasCredential: !anyCredError && anyCredential && anyCredential.length > 0
      })
    }

    // پیدا کردن ادمین با username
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
        hasCredential: false
      })
    }

    const admin = admins[0]

    // بررسی وجود credential (حداقل یک دستگاه)
    const { data: credentials, error: credError } = await supabaseServer
      .from('biometric_credentials')
      .select('id')
      .eq('admin_id', admin.id)
      .limit(1)

    return NextResponse.json({
      success: true,
      hasCredential: !credError && credentials && credentials.length > 0
    })
  } catch (error) {
    console.error('Check biometric error:', error)
    return NextResponse.json(
      { error: 'خطا در ارتباط با سرور' },
      { status: 500 }
    )
  }
}

