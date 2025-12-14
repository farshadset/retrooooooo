import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'

// تشخیص نام دستگاه و مرورگر از User-Agent
function getDeviceInfo(request: NextRequest): string {
  const userAgent = request.headers.get('user-agent') || ''
  
  // تشخیص دستگاه
  let device = 'دستگاه نامشخص'
  if (userAgent.includes('iPhone')) device = 'iPhone'
  else if (userAgent.includes('iPad')) device = 'iPad'
  else if (userAgent.includes('Android')) {
    const match = userAgent.match(/Android[^;]*;\s*([^)]+)/)
    if (match && match[1]) {
      device = match[1].split(' Build')[0].trim()
    } else {
      device = 'Android'
    }
  }
  else if (userAgent.includes('Windows')) device = 'Windows'
  else if (userAgent.includes('Macintosh') || userAgent.includes('Mac OS')) device = 'Mac'
  else if (userAgent.includes('Linux')) device = 'Linux'
  
  // تشخیص مرورگر
  let browser = ''
  if (userAgent.includes('Firefox')) browser = 'Firefox'
  else if (userAgent.includes('Edg/')) browser = 'Edge'
  else if (userAgent.includes('OPR/') || userAgent.includes('Opera')) browser = 'Opera'
  else if (userAgent.includes('Chrome')) browser = 'Chrome'
  else if (userAgent.includes('Safari')) browser = 'Safari'
  
  if (browser) {
    return `${device} - ${browser}`
  }
  return device
}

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

    // دریافت لیست دستگاه‌ها
    const { data: devices, error: devicesError } = await supabaseServer
      .from('biometric_credentials')
      .select('id, device_name, device_info, created_at, last_used_at')
      .eq('admin_id', admin.id)
      .order('created_at', { ascending: false })

    if (devicesError) {
      console.error('Devices fetch error:', devicesError)
      return NextResponse.json(
        { error: 'خطا در دریافت لیست دستگاه‌ها' },
        { status: 500 }
      )
    }

    // نام دستگاه فعلی
    const currentDeviceName = getDeviceInfo(request)

    return NextResponse.json({
      success: true,
      devices: devices || [],
      currentDeviceName
    })
  } catch (error) {
    console.error('List devices error:', error)
    return NextResponse.json(
      { error: 'خطا در ارتباط با سرور' },
      { status: 500 }
    )
  }
}






