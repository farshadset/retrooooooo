import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import bcrypt from 'bcryptjs'
import { verifyRegistrationResponse } from '@simplewebauthn/server'

// RP (Relying Party) configuration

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
  const origin = getOrigin(request)
  try {
    const { username, password, credential, challenge } = await request.json()

    // فقط رمز عبور و credential الزامی است
    if (!password || !credential) {
      return NextResponse.json(
        { error: 'رمز عبور و اطلاعات احراز هویت الزامی است' },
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

    // دریافت challenge ذخیره شده
    const { data: savedChallenge, error: challengeError } = await supabaseServer
      .from('biometric_challenges')
      .select('challenge, expires_at')
      .eq('admin_id', admin.id)
      .single()

    if (challengeError || !savedChallenge) {
      return NextResponse.json(
        { error: 'Challenge یافت نشد. لطفا دوباره تلاش کنید.' },
        { status: 400 }
      )
    }

    // بررسی انقضای challenge
    if (new Date(savedChallenge.expires_at) < new Date()) {
      return NextResponse.json(
        { error: 'Challenge منقضی شده است. لطفا دوباره تلاش کنید.' },
        { status: 400 }
      )
    }

    // Verify registration response
    let verification
    try {
      verification = await verifyRegistrationResponse({
        response: credential,
        expectedChallenge: savedChallenge.challenge,
        expectedOrigin: origin,
        expectedRPID: rpID
      })
    } catch (error) {
      console.error('Verification error:', error)
      return NextResponse.json(
        { error: 'تأیید credential ناموفق بود' },
        { status: 400 }
      )
    }

    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json(
        { error: 'تأیید credential ناموفق بود' },
        { status: 400 }
      )
    }

    const { credential: verifiedCredential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo

    // بررسی که credential تکراری نباشد
    const { data: existingCred } = await supabaseServer
      .from('biometric_credentials')
      .select('id')
      .eq('credential_id', credential.id)
      .single()

    if (existingCred) {
      return NextResponse.json(
        { error: 'این دستگاه قبلاً ثبت شده است' },
        { status: 400 }
      )
    }

    // پارس اطلاعات کامل دستگاه
    const deviceFullInfo = parseUserAgent(request)

    // ذخیره credential جدید (بدون حذف قبلی‌ها - حالا چند دستگاه پشتیبانی میشه)
    // credential.id از مرورگر همان base64url encoded ID است که باید ذخیره شود
    const { error: saveError } = await supabaseServer
      .from('biometric_credentials')
      .insert({
        admin_id: admin.id,
        credential_id: credential.id, // استفاده از credential.id اصلی (base64url از مرورگر)
        public_key: Buffer.from(verifiedCredential.publicKey).toString('base64'),
        counter: verifiedCredential.counter,
        device_type: credentialDeviceType,
        backed_up: credentialBackedUp,
        transports: credential.response.transports || [],
        device_name: deviceFullInfo.deviceName,
        device_info: {
          deviceModel: deviceFullInfo.deviceModel,
          deviceType: deviceFullInfo.deviceType,
          browserName: deviceFullInfo.browserName,
          browserVersion: deviceFullInfo.browserVersion
        }
      })

    if (saveError) {
      console.error('Save credential error:', saveError)
      return NextResponse.json(
        { error: 'خطا در ذخیره credential' },
        { status: 500 }
      )
    }

    // حذف challenge
    await supabaseServer
      .from('biometric_challenges')
      .delete()
      .eq('admin_id', admin.id)

    return NextResponse.json({
      success: true,
      message: 'احراز هویت بیومتریک با موفقیت ثبت شد'
    })
  } catch (error) {
    console.error('Register verify error:', error)
    return NextResponse.json(
      { error: 'خطا در ثبت credential' },
      { status: 500 }
    )
  }
}

// اطلاعات کامل دستگاه
interface DeviceFullInfo {
  deviceName: string        // نام نمایشی کوتاه (نام تجاری)
  deviceModel: string       // مدل دستگاه (SM-S918B)
  deviceType: string        // نوع دستگاه (mobile, tablet, desktop)
  browserName: string       // نام مرورگر
  browserVersion: string    // نسخه مرورگر
}

// تبدیل کد مدل سامسونگ به نام تجاری
function getSamsungName(modelCode: string): string {
  const samsungModels: Record<string, string> = {
    // S23 Series
    'SM-S911': 'Galaxy S23',
    'SM-S916': 'Galaxy S23+',
    'SM-S918': 'Galaxy S23 Ultra',
    // S22 Series
    'SM-S901': 'Galaxy S22',
    'SM-S906': 'Galaxy S22+',
    'SM-S908': 'Galaxy S22 Ultra',
    // S21 Series
    'SM-G991': 'Galaxy S21',
    'SM-G996': 'Galaxy S21+',
    'SM-G998': 'Galaxy S21 Ultra',
    // S20 Series
    'SM-G980': 'Galaxy S20',
    'SM-G981': 'Galaxy S20 5G',
    'SM-G985': 'Galaxy S20+',
    'SM-G986': 'Galaxy S20+ 5G',
    'SM-G988': 'Galaxy S20 Ultra',
    // A Series
    'SM-A546': 'Galaxy A54',
    'SM-A536': 'Galaxy A53',
    'SM-A526': 'Galaxy A52',
    'SM-A346': 'Galaxy A34',
    'SM-A336': 'Galaxy A33',
    'SM-A146': 'Galaxy A14',
    // Note Series
    'SM-N986': 'Galaxy Note 20 Ultra',
    'SM-N981': 'Galaxy Note 20',
    'SM-N975': 'Galaxy Note 10+',
    'SM-N970': 'Galaxy Note 10',
    // Z Fold/Flip
    'SM-F946': 'Galaxy Z Fold 5',
    'SM-F936': 'Galaxy Z Fold 4',
    'SM-F926': 'Galaxy Z Fold 3',
    'SM-F731': 'Galaxy Z Flip 5',
    'SM-F721': 'Galaxy Z Flip 4',
    'SM-F711': 'Galaxy Z Flip 3',
  }
  
  // گرفتن 6 کاراکتر اول کد مدل (مثل SM-S918)
  const baseModel = modelCode.substring(0, 6)
  return samsungModels[baseModel] || modelCode
}

// پارس کردن User-Agent برای گرفتن اطلاعات کامل
function parseUserAgent(request: NextRequest): DeviceFullInfo {
  const userAgent = request.headers.get('user-agent') || ''
  
  let deviceModel = ''
  let deviceType = 'desktop'
  let browserName = ''
  let browserVersion = ''
  let deviceName = 'دستگاه نامشخص'

  // تشخیص iPhone
  if (userAgent.includes('iPhone')) {
    deviceType = 'mobile'
    deviceModel = 'iPhone'
    deviceName = 'iPhone'
  }
  // تشخیص iPad
  else if (userAgent.includes('iPad')) {
    deviceType = 'tablet'
    deviceModel = 'iPad'
    deviceName = 'iPad'
  }
  // تشخیص Android
  else if (userAgent.includes('Android')) {
    deviceType = userAgent.includes('Mobile') ? 'mobile' : 'tablet'
    
    // گرفتن مدل دستگاه با regex بهتر
    // User-Agent: Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36...
    const modelMatch = userAgent.match(/;\s*([A-Za-z]{2}-[A-Za-z0-9]+)/)
    if (modelMatch && modelMatch[1]) {
      deviceModel = modelMatch[1].trim()
      // تبدیل به نام تجاری برای سامسونگ
      if (deviceModel.startsWith('SM-')) {
        deviceName = getSamsungName(deviceModel)
      } else {
        deviceName = deviceModel
      }
    } else {
      // تلاش برای گرفتن نام دستگاه به روش دیگر
      const altMatch = userAgent.match(/Android[^;]*;\s*([^)]+)/)
      if (altMatch && altMatch[1]) {
        const fullModel = altMatch[1].trim().split(' Build')[0].trim()
        // اگه با SM- شروع شد، کد مدل هست
        if (fullModel.startsWith('SM-')) {
          deviceModel = fullModel
          deviceName = getSamsungName(fullModel)
        } else {
          deviceModel = fullModel
          deviceName = fullModel
        }
      } else {
        deviceName = 'Android'
      }
    }
  }
  // تشخیص Windows
  else if (userAgent.includes('Windows')) {
    deviceType = 'desktop'
    deviceModel = 'PC'
    deviceName = 'Windows'
  }
  // تشخیص Mac
  else if (userAgent.includes('Macintosh') || userAgent.includes('Mac OS')) {
    deviceType = 'desktop'
    deviceModel = 'Mac'
    deviceName = 'Mac'
  }
  // تشخیص Linux
  else if (userAgent.includes('Linux') && !userAgent.includes('Android')) {
    deviceType = 'desktop'
    deviceModel = 'Linux PC'
    deviceName = 'Linux'
  }

  // تشخیص مرورگر و نسخه
  if (userAgent.includes('Firefox/')) {
    browserName = 'Firefox'
    const match = userAgent.match(/Firefox\/([\d.]+)/)
    if (match) browserVersion = match[1]
  } else if (userAgent.includes('Edg/')) {
    browserName = 'Edge'
    const match = userAgent.match(/Edg\/([\d.]+)/)
    if (match) browserVersion = match[1]
  } else if (userAgent.includes('OPR/')) {
    browserName = 'Opera'
    const match = userAgent.match(/OPR\/([\d.]+)/)
    if (match) browserVersion = match[1]
  } else if (userAgent.includes('Chrome/')) {
    browserName = 'Chrome'
    const match = userAgent.match(/Chrome\/([\d.]+)/)
    if (match) browserVersion = match[1]
  } else if (userAgent.includes('Safari/') && !userAgent.includes('Chrome')) {
    browserName = 'Safari'
    const match = userAgent.match(/Version\/([\d.]+)/)
    if (match) browserVersion = match[1]
  }

  // ساخت نام نمایشی
  if (browserName) {
    deviceName = `${deviceName} - ${browserName}`
  }

  return {
    deviceName,
    deviceModel,
    deviceType,
    browserName,
    browserVersion
  }
}

// تابع قدیمی برای سازگاری
function getDeviceInfo(request: NextRequest): string {
  return parseUserAgent(request).deviceName
}

