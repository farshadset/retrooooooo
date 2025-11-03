import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

const BUCKET_NAME = 'menu-images'
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'فایل ارسال نشده است' },
        { status: 400 }
      )
    }

    // Validate file type - common font formats
    const validFontTypes = [
      'font/ttf',
      'font/otf',
      'font/woff',
      'font/woff2',
      'application/font-woff',
      'application/font-woff2',
      'application/x-font-ttf',
      'application/x-font-opentype',
    ]
    
    const validExtensions = ['.ttf', '.otf', '.woff', '.woff2']
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
    
    if (!validFontTypes.includes(file.type) && !validExtensions.includes(fileExtension)) {
      return NextResponse.json(
        { success: false, error: 'فرمت فایل فونت نامعتبر است. فرمت‌های مجاز: TTF, OTF, WOFF, WOFF2' },
        { status: 400 }
      )
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: `حجم فایل نباید بیشتر از ${MAX_FILE_SIZE / (1024 * 1024)} مگابایت باشد` },
        { status: 400 }
      )
    }

    // Generate unique filename
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 15)
    const fileName = `fonts/${timestamp}-${randomString}${fileExtension}`

    // Convert File to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer()
    const fileBuffer = Buffer.from(arrayBuffer)

    // Determine MIME type
    let mimeType = file.type
    if (!mimeType || !validFontTypes.includes(mimeType)) {
      if (fileExtension === '.ttf') mimeType = 'font/ttf'
      else if (fileExtension === '.otf') mimeType = 'font/otf'
      else if (fileExtension === '.woff') mimeType = 'font/woff'
      else if (fileExtension === '.woff2') mimeType = 'font/woff2'
      else mimeType = 'application/octet-stream'
    }

    // Upload to Supabase Storage
    const { data, error } = await supabaseServer.storage
      .from(BUCKET_NAME)
      .upload(fileName, fileBuffer, {
        contentType: mimeType,
        upsert: false,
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

    // Extract font name from filename (without extension)
    const fontName = file.name.substring(0, file.name.lastIndexOf('.')) || 'CustomFont'

    return NextResponse.json({
      success: true,
      url: urlData.publicUrl,
      path: data.path,
      fontName: fontName
    })
  } catch (error: any) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'خطا در پردازش درخواست' },
      { status: 500 }
    )
  }
}

