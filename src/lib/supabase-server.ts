// Supabase Server-side Client Configuration
// This client uses service_role key and bypasses RLS
// ⚠️ NEVER use this client in client-side code
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || ''

if (!supabaseUrl) {
  console.error('❌ NEXT_PUBLIC_SUPABASE_URL is missing. Make sure it is set in .env.local')
}

if (!supabaseServiceRoleKey) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY is missing. Make sure one of them is set in .env.local')
}

// Create Supabase client with service_role key
// This client bypasses RLS and should ONLY be used in server-side API routes
export const supabaseServer = createClient(
  supabaseUrl || 'https://placeholder.supabase.co', 
  supabaseServiceRoleKey || 'placeholder-key',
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
  if (!supabaseUrl || !supabaseServiceRoleKey) {
    console.error('⚠️ WARNING: Supabase server configuration is incomplete!')
    console.error('This will cause API routes to fail.')
  } else {
    console.log('✅ Supabase server configuration loaded successfully')
  }
}

