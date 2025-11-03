// Supabase Theme Storage Service - برای ذخیره‌سازی theme در Supabase
import { ThemeConfig } from '@/types/theme'

interface ThemeStorageResult {
  success: boolean
  error?: string
  timestamp: string
}

export class SupabaseThemeService {
  private readonly TABLE_NAME = 'settings'
  private readonly KEY_NAME = 'theme_data'

  /**
   * ذخیره theme در Supabase
   * Uses API route for server-side access (bypasses RLS)
   */
  async saveTheme(theme: ThemeConfig, userId?: string): Promise<ThemeStorageResult> {
    try {
      console.log('💾 SupabaseThemeService.saveTheme: Starting save via API route...')
      
      // Use API route for saving (server-side with service role)
      const response = await fetch('/api/theme', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ theme }),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        console.error('❌ API theme save failed:', result.error)
        throw new Error(result.error || 'Failed to save theme')
      }

      console.log('✅ Theme saved to Supabase successfully via API route')
      return {
        success: true,
        timestamp: result.timestamp || new Date().toISOString()
      }
    } catch (error: any) {
      console.error('❌ Supabase theme save error:', error)
      return {
        success: false,
        error: `Supabase theme save failed: ${error?.message || error}`,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * بارگذاری theme از Supabase
   * Uses API route for server-side access (bypasses RLS)
   */
  async loadTheme(): Promise<{ success: boolean; theme?: ThemeConfig; error?: string }> {
    try {
      console.log('📥 SupabaseThemeService.loadTheme: Loading via API route...')
      
      // Use API route for loading (server-side with service role)
      const response = await fetch('/api/theme', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      // Check if response is JSON before parsing
      const contentType = response.headers.get('content-type')
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response format from server')
      }

      const result = await response.json()

      if (!response.ok || !result.success) {
        if (response.status === 404) {
          console.warn('⚠️ No theme data found in Supabase')
          return {
            success: false,
            error: 'No theme data found in Supabase'
          }
        }
        console.error('❌ API theme load failed:', result.error)
        throw new Error(result.error || 'Failed to load theme')
      }

      console.log('✅ Theme loaded from Supabase successfully via API route')
      return {
        success: true,
        theme: result.theme as ThemeConfig
      }
    } catch (error: any) {
      // Only log network errors once, reduce console noise
      if (error?.message?.includes('fetch') || error?.message?.includes('Network')) {
        console.warn('⚠️ Network error loading theme - using cached theme')
      } else {
        console.error('❌ Supabase theme load error:', error?.message || error)
      }
      return {
        success: false,
        error: `Supabase theme load failed: ${error?.message || error}`
      }
    }
  }

  /**
   * ذخیره فقط بخش colors (برای تست مرحله به مرحله)
   */
  async saveColorsOnly(colors: ThemeConfig['colors'], userId?: string): Promise<ThemeStorageResult> {
    try {
      // First, try to load existing theme
      const existingTheme = await this.loadTheme()
      
      let themeData: any
      if (existingTheme.success && existingTheme.theme) {
        // Update only colors
        themeData = {
          ...existingTheme.theme,
          colors: colors,
          lastSaved: new Date().toISOString(),
          version: '1.0.0'
        }
      } else {
        // Create new theme with default values and only colors updated
        const { defaultTheme } = await import('@/types/theme')
        themeData = {
          ...defaultTheme,
          colors: colors,
          lastSaved: new Date().toISOString(),
          version: '1.0.0'
        }
      }

      return await this.saveTheme(themeData as ThemeConfig, userId)
    } catch (error: any) {
      return {
        success: false,
        error: `Save colors failed: ${error?.message || error}`,
        timestamp: new Date().toISOString()
      }
    }
  }
}

// Export singleton instance
export const supabaseThemeService = new SupabaseThemeService()



