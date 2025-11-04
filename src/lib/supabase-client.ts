// Supabase Client Configuration
import { createClient } from '@supabase/supabase-js'

// Clean environment variables - remove all whitespace, newlines, and control characters
// This is critical to avoid WebSocket connection errors
// %0D%0A in URL indicates \r\n (carriage return + line feed) in the environment variable
const cleanEnvVar = (value: string): string => {
  if (!value) return ''
  // Remove all control characters (including \r, \n, \t, etc.), carriage returns, line feeds
  // and trim whitespace from both ends
  // This is especially important for API keys that may have been copied/pasted with hidden characters
  let cleaned = value
    .replace(/\r\n/g, '')  // Remove Windows line endings (CRLF -> %0D%0A)
    .replace(/\n/g, '')    // Remove Unix line endings (LF -> %0A)
    .replace(/\r/g, '')    // Remove carriage returns (CR -> %0D)
    .replace(/[\x00-\x1F\x7F]/g, '') // Remove all other control characters (0x00-0x1F, 0x7F)
    .trim()                // Trim whitespace from both ends
  
  // Additional validation: ensure no URL-encoded newlines remain (in case they were already encoded)
  cleaned = cleaned.replace(/%0D%0A/gi, '').replace(/%0A/gi, '').replace(/%0D/gi, '')
  
  return cleaned
}

// Get raw environment variables
const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

// Clean environment variables
const supabaseUrl = cleanEnvVar(rawUrl)
const supabaseAnonKey = cleanEnvVar(rawKey)

// Debug logging in both development and production to track cleaning
if (typeof window !== 'undefined') {
  // Check if cleaning was needed
  if (rawKey !== supabaseAnonKey) {
    console.warn('🔧 Cleaned API key (removed', rawKey.length - supabaseAnonKey.length, 'characters)')
    console.warn('🔧 Original key length:', rawKey.length, 'Cleaned key length:', supabaseAnonKey.length)
  }
  
  // Verify no problematic characters remain
  if (supabaseAnonKey.includes('\r') || supabaseAnonKey.includes('\n') || supabaseAnonKey.includes('%0D%0A')) {
    console.error('❌ ERROR: API key still contains problematic characters after cleaning!')
    console.error('❌ Key contains \\r:', supabaseAnonKey.includes('\r'))
    console.error('❌ Key contains \\n:', supabaseAnonKey.includes('\n'))
    console.error('❌ Key contains %0D%0A:', supabaseAnonKey.includes('%0D%0A'))
  }
}

// Use placeholder values during build time to avoid errors
const placeholderUrl = 'https://placeholder.supabase.co'
const placeholderKey = 'placeholder-key'

if (typeof window !== 'undefined') {
  // Client-side: validate and warn
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('⚠️ Supabase credentials are missing. Make sure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set in .env.local')
  }
}

// Create Supabase client
// During build, use placeholder values. At runtime, actual values will be used
export const supabase = createClient(
  supabaseUrl || placeholderUrl, 
  supabaseAnonKey || placeholderKey, 
  {
    auth: {
      persistSession: false // We're not using auth for this use case
    },
    realtime: {
      params: {
        eventsPerSecond: 10
      }
    }
  }
)

// Helper function to set current user for audit logs
export async function setCurrentUser(userId: string) {
  try {
    await supabase.rpc('set_current_user', { user_id: userId })
  } catch (error) {
    // Function might not exist yet, that's okay
    console.warn('set_current_user function not available:', error)
  }
}

// Test connection
export async function testSupabaseConnection(): Promise<boolean> {
  try {
    const { data, error } = await supabase.from('pages').select('count').limit(1)
    return !error
  } catch (error) {
    console.error('Supabase connection test failed:', error)
    return false
  }
}





