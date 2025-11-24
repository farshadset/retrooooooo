import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

const BUCKET_NAME = 'menu-images'
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB (after optimization, images should be much smaller)

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const folder = formData.get('folder') || 'menu' // 'menu', 'logo', or 'picture-password'

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'فایل ارسال نشده است' },
        { status: 400 }
      )
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { success: false, error: 'فقط فایل‌های تصویری مجاز هستند' },
        { status: 400 }
      )
    }

    // Validate file size (after optimization)
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: `حجم فایل بهینه‌شده نباید بیشتر از ${MAX_FILE_SIZE / (1024 * 1024)} مگابایت باشد` },
        { status: 400 }
      )
    }

    // Generate unique filename with WebP extension if it's WebP
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 15)
    // Use file.type to determine extension (WebP will have image/webp type)
    let fileExtension = 'jpg'
    if (file.type === 'image/webp') {
      fileExtension = 'webp'
    } else if (file.type === 'image/png') {
      fileExtension = 'png'
    } else if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
      fileExtension = 'jpg'
    }
    const fileName = `${folder}/${timestamp}-${randomString}.${fileExtension}`

    // Convert File to ArrayBuffer for Supabase
    const arrayBuffer = await file.arrayBuffer()
    const fileBuffer = Buffer.from(arrayBuffer)

    // Upload to Supabase Storage
    const { data, error } = await supabaseServer.storage
      .from(BUCKET_NAME)
      .upload(fileName, fileBuffer, {
        contentType: file.type,
        upsert: false, // Don't overwrite existing files
      })

    if (error) {
      console.error('Upload error:', error)
      return NextResponse.json(
        { success: false, error: error.message || 'خطا در آپلود فایل' },
        { status: 500 }
      )
    }

    // Get public URL
    const { data: urlData } = supabaseServer.storage
      .from(BUCKET_NAME)
      .getPublicUrl(data.path)

    return NextResponse.json({
      success: true,
      url: urlData.publicUrl,
      path: data.path
    })
  } catch (error: any) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'خطا در پردازش درخواست' },
      { status: 500 }
    )
  }
}

// DELETE endpoint for removing images
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const path = searchParams.get('path')

    if (!path) {
      return NextResponse.json(
        { success: false, error: 'مسیر فایل مشخص نشده است' },
        { status: 400 }
      )
    }

    const { error } = await supabaseServer.storage
      .from(BUCKET_NAME)
      .remove([path])

    if (error) {
      console.error('Delete error:', error)
      return NextResponse.json(
        { success: false, error: error.message || 'خطا در حذف فایل' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'فایل با موفقیت حذف شد'
    })
  } catch (error: any) {
    console.error('Delete error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'خطا در پردازش درخواست' },
      { status: 500 }
    )
  }
}

