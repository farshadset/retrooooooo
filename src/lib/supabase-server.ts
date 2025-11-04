// Supabase Server-side Client Configuration
// This client uses service_role key and bypasses RLS
// ⚠️ NEVER use this client in client-side code
import { createClient, SupabaseClient } from '@supabase/supabase-js'

// Lazy initialization to avoid build-time errors
let supabaseServerInstance: SupabaseClient | null = null

function getSupabaseServer(): SupabaseClient {
  if (supabaseServerInstance) {
    return supabaseServerInstance
  }

  // Clean environment variables - remove all whitespace, newlines, and control characters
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

  const supabaseUrl = cleanEnvVar(process.env.NEXT_PUBLIC_SUPABASE_URL || '')
  const supabaseServiceRoleKey = cleanEnvVar(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '')

  // Use placeholder values during build time to avoid errors
  const placeholderUrl = 'https://placeholder.supabase.co'
  const placeholderKey = 'placeholder-key'

  // Validate configuration at runtime (server-side only)
  if (typeof window === 'undefined' && process.env.NODE_ENV !== 'production') {
    if (!supabaseUrl) {
      console.error('❌ NEXT_PUBLIC_SUPABASE_URL is missing. Make sure it is set in .env.local')
    }

    if (!supabaseServiceRoleKey) {
      console.error('❌ SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY is missing. Make sure one of them is set in .env.local')
    }
  }

  // Create Supabase client with service_role key
  // This client bypasses RLS and should ONLY be used in server-side API routes
  supabaseServerInstance = createClient(
    supabaseUrl || placeholderUrl, 
    supabaseServiceRoleKey || placeholderKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  )

  // Validate configuration at startup (server-side only)
  if (typeof window === 'undefined') {
    if (supabaseUrl && supabaseServiceRoleKey) {
      console.log('✅ Supabase server configuration loaded successfully')
    } else {
      console.error('⚠️ WARNING: Supabase server configuration is incomplete!')
      console.error('This will cause API routes to fail.')
    }
  }

  return supabaseServerInstance
}

// Export a getter function that initializes on first use
export const supabaseServer = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const instance = getSupabaseServer()
    const value = (instance as any)[prop]
    if (typeof value === 'function') {
      return value.bind(instance)
    }
    return value
  }
})

