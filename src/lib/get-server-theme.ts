import { supabaseServer } from '@/lib/supabase-server'
import { ThemeConfig, defaultTheme } from '@/types/theme'

const TABLE_NAME = 'settings'
const KEY_NAME = 'theme_data'

/**
 * لود theme از Supabase در server-side
 * این برای جلوگیری از Flash of Default Theme استفاده می‌شود
 */
export async function getServerTheme(): Promise<ThemeConfig> {
  // Only run on server
  if (typeof window !== 'undefined') {
    return defaultTheme
  }

  try {
    const { data, error } = await supabaseServer
      .from(TABLE_NAME)
      .select('value')
      .eq('key', KEY_NAME)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // No rows found - return default theme
        return defaultTheme
      }
      console.error('❌ Error loading theme from Supabase:', error)
      return defaultTheme
    }

    // Remove version and lastSaved from theme data
    const { version, lastSaved, ...theme } = data.value
    return theme as ThemeConfig
  } catch (error) {
    console.error('❌ Error in getServerTheme:', error)
    return defaultTheme
  }
}

