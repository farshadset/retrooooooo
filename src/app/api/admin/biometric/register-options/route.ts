import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'
import { generateRegistrationOptions } from '@simplewebauthn/server'

// RP (Relying Party) configuration
const rpName = 'RETRO Cafe'

// Get RP ID from request host
function getRpId(request: NextRequest): string {
  const host = request.headers.get('host') || ''
  // Remove port if exists (for localhost:3000)
  const hostname = host.split(':')[0]
  return hostname
}

// Get origin from request
function getOrigin(request: NextRequest): string {
  const protocol = request.headers.get('x-forwarded-proto') || 'https'
  const host = request.headers.get('host') || ''
  return `${protocol}://${host}`
}

export async function POST(request: NextRequest) {
  const rpID = getRpId(request)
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

    // Generate registration options
    // نکته: excludeCredentials رو حذف کردیم چون باعث خطا میشد
    // حالا چند دستگاه مجاز هست پس نیازی به exclude نیست
    const options = await generateRegistrationOptions({
      rpName,
      rpID,
      userID: new TextEncoder().encode(admin.id),
      userName: admin.email,
      userDisplayName: admin.name || admin.email,
      attestationType: 'none',
      authenticatorSelection: {
        // حذف authenticatorAttachment برای پشتیبانی از همه نوع authenticator
        userVerification: 'preferred',
        residentKey: 'discouraged',
        requireResidentKey: false
      },
      timeout: 120000 // 2 دقیقه timeout
    })

    // حذف challenge قدیمی و ذخیره جدید
    await supabaseServer
      .from('biometric_challenges')
      .delete()
      .eq('admin_id', admin.id)

    const { error: challengeError } = await supabaseServer
      .from('biometric_challenges')
      .insert({
        admin_id: admin.id,
        challenge: options.challenge,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString() // 5 دقیقه
      })

    if (challengeError) {
      console.error('Challenge save error:', challengeError)
      return NextResponse.json(
        { error: 'خطا در ذخیره challenge' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      options,
      challenge: options.challenge
    })
  } catch (error) {
    console.error('Register options error:', error)
    return NextResponse.json(
      { error: 'خطا در تولید گزینه‌های ثبت' },
      { status: 500 }
    )
  }
}

