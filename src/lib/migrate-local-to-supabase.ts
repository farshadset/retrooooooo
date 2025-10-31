// Migration Script - انتقال داده‌های localStorage به Supabase
// این اسکریپت را یک بار اجرا کن تا داده‌های موجود را به Supabase منتقل کنی

import { supabaseThemeService } from './supabase-theme-service'
import { supabaseStorageService } from './supabase-storage-service'
import { ThemeConfig } from '@/types/theme'
import { StorageData } from './storage-service'

export interface MigrationResult {
  success: boolean
  message: string
  migratedItems: string[]
}

/**
 * انتقال theme از localStorage به Supabase
 */
export async function migrateThemeToSupabase(): Promise<MigrationResult> {
  const migratedItems: string[] = []
  
  try {
    if (typeof window === 'undefined') {
      return {
        success: false,
        message: 'این function فقط در browser قابل اجرا است',
        migratedItems: []
      }
    }

    // Load theme from localStorage
    const themeJson = localStorage.getItem('retro-theme')
    if (!themeJson) {
      return {
        success: false,
        message: 'هیچ theme در localStorage یافت نشد',
        migratedItems: []
      }
    }

    const theme: ThemeConfig = JSON.parse(themeJson)
    
    // Save to Supabase
    const adminUserId = localStorage.getItem('admin_user_id') || undefined
    const result = await supabaseThemeService.saveTheme(theme, adminUserId)
    
    if (result.success) {
      migratedItems.push('theme')
      return {
        success: true,
        message: 'Theme با موفقیت به Supabase منتقل شد',
        migratedItems
      }
    } else {
      return {
        success: false,
        message: `خطا در ذخیره theme: ${result.error}`,
        migratedItems
      }
    }
  } catch (error: any) {
    return {
      success: false,
      message: `خطا در migration theme: ${error?.message || error}`,
      migratedItems
    }
  }
}

/**
 * انتقال menu data از localStorage به Supabase
 */
export async function migrateMenuDataToSupabase(): Promise<MigrationResult> {
  const migratedItems: string[] = []
  
  try {
    if (typeof window === 'undefined') {
      return {
        success: false,
        message: 'این function فقط در browser قابل اجرا است',
        migratedItems: []
      }
    }

    // Load menu data from localStorage
    const menuDataJson = localStorage.getItem('retro-menu-data')
    if (!menuDataJson) {
      return {
        success: false,
        message: 'هیچ menu data در localStorage یافت نشد',
        migratedItems: []
      }
    }

    const menuData: StorageData = JSON.parse(menuDataJson)
    
    // Save to Supabase
    const adminUserId = localStorage.getItem('admin_user_id') || undefined
    const result = await supabaseStorageService.saveData(menuData, adminUserId)
    
    if (result.success) {
      migratedItems.push('menuData')
      return {
        success: true,
        message: 'Menu data با موفقیت به Supabase منتقل شد',
        migratedItems
      }
    } else {
      return {
        success: false,
        message: `خطا در ذخیره menu data: ${result.error}`,
        migratedItems
      }
    }
  } catch (error: any) {
    return {
      success: false,
      message: `خطا در migration menu data: ${error?.message || error}`,
      migratedItems: []
    }
  }
}

/**
 * انتقال همه داده‌ها (theme + menu data)
 */
export async function migrateAllDataToSupabase(): Promise<MigrationResult> {
  const migratedItems: string[] = []
  const results: string[] = []

  // Migrate theme
  const themeResult = await migrateThemeToSupabase()
  if (themeResult.success) {
    migratedItems.push('theme')
    results.push('Theme: ✅')
  } else {
    results.push(`Theme: ❌ ${themeResult.message}`)
  }

  // Migrate menu data
  const menuResult = await migrateMenuDataToSupabase()
  if (menuResult.success) {
    migratedItems.push('menuData')
    results.push('Menu Data: ✅')
  } else {
    results.push(`Menu Data: ❌ ${menuResult.message}`)
  }

  return {
    success: migratedItems.length > 0,
    message: results.join('\n'),
    migratedItems
  }
}

/**
 * بررسی که آیا داده‌ای در localStorage هست که باید migrate شود
 */
export function checkLocalStorageData(): {
  hasTheme: boolean
  hasMenuData: boolean
  needsMigration: boolean
} {
  if (typeof window === 'undefined') {
    return {
      hasTheme: false,
      hasMenuData: false,
      needsMigration: false
    }
  }

  const hasTheme = !!localStorage.getItem('retro-theme')
  const hasMenuData = !!localStorage.getItem('retro-menu-data')

  return {
    hasTheme,
    hasMenuData,
    needsMigration: hasTheme || hasMenuData
  }
}

