// Helper functions for image upload to Supabase Storage
import imageCompression from 'browser-image-compression'

export interface UploadResult {
  success: boolean
  url?: string
  path?: string
  error?: string
}

/**
 * Check if image has transparency (for PNG files)
 * Note: This is a simple check based on file type. For more accurate detection,
 * we would need to analyze the actual image data.
 */
function hasTransparency(file: File): boolean {
  return file.type === 'image/png' || file.name.toLowerCase().endsWith('.png')
}

/**
 * Optimize image before upload
 * Compresses image and converts to WebP format if supported
 * Preserves transparency for PNG files
 * @param file - Original image file
 * @returns Optimized image file
 */
async function optimizeImage(file: File): Promise<File> {
  try {
    // Skip optimization for already small files (< 100KB)
    if (file.size < 100 * 1024) {
      console.log(`Skipping optimization for small file: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`)
      return file
    }

    // Check if browser supports WebP
    let supportsWebP = false
    try {
      const canvas = document.createElement('canvas')
      canvas.width = 1
      canvas.height = 1
      supportsWebP = canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0
    } catch (e) {
      supportsWebP = false
    }

    // Determine output format based on input and transparency
    const hasAlpha = hasTransparency(file)
    let outputMimeType: string
    
    if (hasAlpha) {
      // PNG with transparency - preserve format to keep transparency
      // Use WebP if supported (WebP supports transparency), otherwise keep PNG
      outputMimeType = supportsWebP ? 'image/webp' : 'image/png'
    } else {
      // No transparency - can convert to WebP or JPEG
      outputMimeType = supportsWebP ? 'image/webp' : 'image/jpeg'
    }

    const options = {
      maxSizeMB: 0.5, // Target size: 500KB after compression (reduces storage by ~70%)
      maxWidthOrHeight: 1920, // Max dimensions for menu images
      useWebWorker: true, // Use web worker for better performance
      fileType: outputMimeType, // Preserve transparency for PNG, convert others to WebP/JPEG
      initialQuality: 0.85, // 85% quality - good balance between size and quality
    }

    console.log(`🖼️ Optimizing image: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`)
    if (hasAlpha) {
      console.log(`ℹ️ PNG detected - preserving transparency in ${outputMimeType}`)
    }
    
    const compressedFile = await imageCompression(file, options)
    
    const sizeReduction = ((1 - compressedFile.size / file.size) * 100).toFixed(1)
    console.log(`✅ Image optimized: ${compressedFile.name} (${(compressedFile.size / 1024 / 1024).toFixed(2)} MB) - ${sizeReduction}% reduction`)

    return compressedFile
  } catch (error) {
    console.error('❌ Image optimization error:', error)
    // If optimization fails, return original file
    console.warn('⚠️ Using original file without optimization')
    return file
  }
}

/**
 * Upload image to Supabase Storage
 * Optimizes image (compression + WebP conversion) before upload
 * @param file - File object to upload
 * @param folder - Folder path in bucket (e.g., 'menu' or 'logo')
 * @returns Upload result with URL or error
 */
export async function uploadImage(file: File, folder: 'menu' | 'logo' | 'picture-password' = 'menu'): Promise<UploadResult> {
  try {
    // Validate file size (max 10MB before optimization)
    // After optimization, images will be much smaller (~70% reduction)
    const MAX_INPUT_SIZE = 10 * 1024 * 1024 // 10MB
    if (file.size > MAX_INPUT_SIZE) {
      return {
        success: false,
        error: 'حجم فایل نباید بیشتر از 10 مگابایت باشد'
      }
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return {
        success: false,
        error: 'فقط فایل‌های تصویری مجاز هستند'
      }
    }

    // Optimize image before upload (compression + WebP conversion)
    const optimizedFile = await optimizeImage(file)

    // Upload optimized image via API route
    const formData = new FormData()
    formData.append('file', optimizedFile)
    formData.append('folder', folder)

    const response = await fetch('/api/upload-image', {
      method: 'POST',
      body: formData,
    })

    const result = await response.json()

    if (!response.ok || !result.success) {
      return {
        success: false,
        error: result.error || 'خطا در آپلود فایل'
      }
    }

    return {
      success: true,
      url: result.url,
      path: result.path
    }
  } catch (error: any) {
    console.error('Image upload error:', error)
    return {
      success: false,
      error: error?.message || 'خطا در ارتباط با سرور'
    }
  }
}

/**
 * Delete image from Supabase Storage
 * @param path - Path of the image in storage
 * @returns Delete result
 */
export async function deleteImage(path: string): Promise<UploadResult> {
  try {
    const response = await fetch(`/api/upload-image?path=${encodeURIComponent(path)}`, {
      method: 'DELETE',
    })

    const result = await response.json()

    if (!response.ok || !result.success) {
      return {
        success: false,
        error: result.error || 'خطا در حذف فایل'
      }
    }

    return {
      success: true
    }
  } catch (error: any) {
    console.error('Image delete error:', error)
    return {
      success: false,
      error: error?.message || 'خطا در ارتباط با سرور'
    }
  }
}

/**
 * Extract path from Supabase Storage URL
 * @param url - Full URL from Supabase Storage
 * @returns Path in storage or null if not a Supabase URL
 */
export function extractPathFromUrl(url: string): string | null {
  // Supabase Storage URLs look like:
  // https://xyhamvsnfsphqxvvksxs.supabase.co/storage/v1/object/public/menu-images/menu/1234-abc.jpg
  const match = url.match(/\/storage\/v1\/object\/public\/menu-images\/(.+)$/)
  return match ? match[1] : null
}

/**
 * Check if URL is from Supabase Storage
 */
export function isSupabaseStorageUrl(url: string): boolean {
  return url.includes('/storage/v1/object/public/menu-images/')
}

/**
 * Generate thumbnail from image (optional, for future gallery optimization)
 * Creates a 300px version of the image for faster loading
 * @param file - Original image file
 * @returns Thumbnail file (300px width/height, WebP format)
 */
export async function generateThumbnail(file: File): Promise<File | null> {
  try {
    const options = {
      maxSizeMB: 0.1, // Target size: 100KB for thumbnails
      maxWidthOrHeight: 300, // Thumbnail size
      useWebWorker: true,
      fileType: 'image/webp', // Always use WebP for thumbnails (best compression)
      initialQuality: 0.75, // Lower quality for thumbnails
    }

    console.log(`📸 Generating thumbnail: ${file.name}`)
    const thumbnailFile = await imageCompression(file, options)
    console.log(`✅ Thumbnail created: ${thumbnailFile.name} (${(thumbnailFile.size / 1024).toFixed(2)} KB)`)
    
    return thumbnailFile
  } catch (error) {
    console.error('❌ Thumbnail generation error:', error)
    return null
  }
}

