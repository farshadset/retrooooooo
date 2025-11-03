// Helper function for font file upload to Supabase Storage

export interface FontUploadResult {
  success: boolean
  url?: string
  path?: string
  error?: string
}

const BUCKET_NAME = 'menu-images'
const MAX_FONT_SIZE = 5 * 1024 * 1024 // 5MB

/**
 * Upload font file to Supabase Storage
 * @param file - Font file to upload (TTF, OTF, WOFF, WOFF2)
 * @returns Upload result with URL or error
 */
export async function uploadFont(file: File): Promise<FontUploadResult> {
  try {
    // Validate file size
    if (file.size > MAX_FONT_SIZE) {
      return {
        success: false,
        error: 'حجم فایل فونت نباید بیشتر از 5 مگابایت باشد'
      }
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
      return {
        success: false,
        error: 'فرمت فایل فونت نامعتبر است. فرمت‌های مجاز: TTF, OTF, WOFF, WOFF2'
      }
    }

    // Upload to Supabase Storage via API route
    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch('/api/upload-font', {
      method: 'POST',
      body: formData,
    })

    const result = await response.json()

    if (!response.ok || !result.success) {
      return {
        success: false,
        error: result.error || 'خطا در آپلود فونت'
      }
    }

    return {
      success: true,
      url: result.url,
      path: result.path
    }
  } catch (error: any) {
    console.error('Font upload error:', error)
    return {
      success: false,
      error: error?.message || 'خطا در ارتباط با سرور'
    }
  }
}

