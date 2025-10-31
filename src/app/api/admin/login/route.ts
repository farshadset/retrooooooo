import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    // Check if Supabase is configured
    const hasServiceRoleKey = !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !hasServiceRoleKey) {
      console.error('❌ Supabase configuration missing!')
      console.error('NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '✅ Set' : '❌ Missing')
      console.error('SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? '✅ Set' : '❌ Missing')
      console.error('SUPABASE_SECRET_KEY:', process.env.SUPABASE_SECRET_KEY ? '✅ Set' : '❌ Missing')
      
      return NextResponse.json(
        { 
          error: 'خطا در پیکربندی سرور. لطفا تنظیمات را بررسی کنید.',
          details: process.env.NODE_ENV === 'development' ? 'Supabase credentials not configured' : undefined
        },
        { status: 500 }
      )
    }

    const { username, password } = await request.json()

    if (!username || !password) {
      return NextResponse.json(
        { error: 'نام کاربری و رمز عبور الزامی است' },
        { status: 400 }
      )
    }

    // Verify service_role key is working by testing connection
    // This helps identify configuration issues early
    const testConnection = await supabaseServer
      .from('admins')
      .select('id')
      .limit(1)
    
    if (testConnection.error) {
      console.error('❌ Supabase connection test failed:', testConnection.error)
      console.error('Error code:', testConnection.error.code)
      console.error('Error message:', testConnection.error.message)
      
      // Check if it's an authentication error (likely missing service_role key)
      if (testConnection.error.code === 'PGRST301' || testConnection.error.message?.includes('JWT')) {
        return NextResponse.json(
          { 
            error: 'خطا در پیکربندی سرور: کلید دسترسی تنظیم نشده است',
            details: process.env.NODE_ENV === 'development' 
              ? 'SUPABASE_SERVICE_ROLE_KEY is missing or invalid. Please check your .env.local file.' 
              : undefined
          },
          { status: 500 }
        )
      }
    }

    // Find admin by email or name using server-side client (bypasses RLS)
    // If username contains @, treat it as email, otherwise check both email (username@admin.com) and name
    const isEmail = username.includes('@')
    let query = supabaseServer
      .from('admins')
      .select('id, email, name, role, password_hash')
    
    if (isEmail) {
      query = query.eq('email', username)
    } else {
      query = query.or(`email.eq.${username}@admin.com,name.eq.${username}`)
    }
    
    const { data: admins, error: fetchError } = await query.limit(1)

    if (fetchError) {
      console.error('Error fetching admin:', fetchError)
      console.error('Error details:', {
        message: fetchError.message,
        code: fetchError.code,
        details: fetchError.details,
        hint: fetchError.hint
      })
      
      // Provide more specific error messages based on error code
      let errorMessage = 'خطا در ارتباط با سرور'
      if (fetchError.code === 'PGRST301' || fetchError.message?.includes('JWT')) {
        errorMessage = 'خطا در پیکربندی سرور: کلید دسترسی نامعتبر است'
      } else if (fetchError.code === '42501') {
        errorMessage = 'خطا در دسترسی: RLS policy مشکل دارد'
      }
      
      return NextResponse.json(
        { 
          error: errorMessage,
          details: process.env.NODE_ENV === 'development' 
            ? `${fetchError.message} (code: ${fetchError.code})` 
            : undefined
        },
        { status: 500 }
      )
    }

    if (!admins || admins.length === 0) {
      return NextResponse.json(
        { error: 'نام کاربری یا رمز عبور اشتباه است' },
        { status: 401 }
      )
    }

    const admin = admins[0]

    if (!admin.password_hash) {
      return NextResponse.json(
        { error: 'رمز عبور تنظیم نشده است' },
        { status: 401 }
      )
    }

    // Verify password using bcrypt
    const isPasswordValid = await bcrypt.compare(password, admin.password_hash)

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'نام کاربری یا رمز عبور اشتباه است' },
        { status: 401 }
      )
    }

    // Password is correct - return success (excluding password hash)
    const { password_hash, ...adminWithoutPassword } = admin

    return NextResponse.json({
      success: true,
      admin: adminWithoutPassword
    })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'خطا در پردازش درخواست' },
      { status: 500 }
    )
  }
}

