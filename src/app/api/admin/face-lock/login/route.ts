import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

// Calculate Euclidean distance between two face descriptors
function calculateDistance(descriptor1: number[], descriptor2: number[]): number {
  if (descriptor1.length !== descriptor2.length) {
    return Infinity
  }
  
  let sum = 0
  for (let i = 0; i < descriptor1.length; i++) {
    const diff = descriptor1[i] - descriptor2[i]
    sum += diff * diff
  }
  
  return Math.sqrt(sum)
}

// Threshold for face recognition (lower is more strict)
const FACE_MATCH_THRESHOLD = 0.6

export async function POST(request: NextRequest) {
  try {
    const { username, faceDescriptor } = await request.json()

    if (!username || !faceDescriptor || !Array.isArray(faceDescriptor) || faceDescriptor.length !== 128) {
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
      .select('id, email, name')
    
    if (isEmail) {
      query = query.eq('email', username)
    } else {
      query = query.or(`email.eq.${username}@admin.com,name.eq.${username}`)
    }
    
    const { data: admins, error: fetchError } = await query.limit(1)

    if (fetchError || !admins || admins.length === 0) {
      return NextResponse.json(
        { error: 'نام کاربری اشتباه است' },
        { status: 401 }
      )
    }

    const admin = admins[0]

    // دریافت Face Lock
    const { data: faceLock, error: flError } = await supabaseServer
      .from('face_locks')
      .select('*')
      .eq('admin_id', admin.id)
      .eq('enabled', true)
      .single()

    if (flError || !faceLock) {
      return NextResponse.json(
        { error: 'Face Lock تنظیم نشده است' },
        { status: 404 }
      )
    }

    // مقایسه چهره
    const storedDescriptor = JSON.parse(faceLock.face_descriptor)
    const distance = calculateDistance(faceDescriptor, storedDescriptor)

    if (distance > FACE_MATCH_THRESHOLD) {
      return NextResponse.json(
        { error: 'چهره شناسایی نشد. لطفا دوباره تلاش کنید.' },
        { status: 401 }
      )
    }

    return NextResponse.json({
      success: true,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name
      }
    })
  } catch (error) {
    console.error('Face lock login error:', error)
    return NextResponse.json(
      { error: 'خطا در ارتباط با سرور' },
      { status: 500 }
    )
  }
}

