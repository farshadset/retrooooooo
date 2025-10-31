import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { ThemeConfig } from '@/types/theme'

const TABLE_NAME = 'settings'
const KEY_NAME = 'theme_data'

export async function GET() {
  try {
    console.log('📥 GET /api/theme: Loading theme from Supabase')
    const { data, error } = await supabaseServer
      .from(TABLE_NAME)
      .select('value, updated_at')
      .eq('key', KEY_NAME)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // No rows found
        return NextResponse.json({
          success: false,
          error: 'No theme data found',
          theme: null
        }, { status: 404 })
      }
      throw error
    }

    // Remove version and lastSaved from theme data
    const { version, lastSaved, ...theme } = data.value

    console.log('✅ GET /api/theme: Theme loaded successfully')
    return NextResponse.json({
      success: true,
      theme: theme as ThemeConfig,
      timestamp: data.updated_at
    })
  } catch (error: any) {
    console.error('❌ Get theme error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to load theme' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('📥 POST /api/theme: Received request')
    const body = await request.json()
    // Support both { theme: ... } and direct theme
    const theme: ThemeConfig = body.theme || body

    if (!theme) {
      console.error('❌ POST /api/theme: Theme data is missing')
      return NextResponse.json(
        { success: false, error: 'Theme data is required' },
        { status: 400 }
      )
    }

    console.log('📦 POST /api/theme: Saving theme data')

    // Prepare data with metadata
    const themeData = {
      ...theme,
      lastSaved: new Date().toISOString(),
      version: '1.0.0'
    }

    // Check if existing
    const { data: existing, error: checkError } = await supabaseServer
      .from(TABLE_NAME)
      .select('id')
      .eq('key', KEY_NAME)
      .single()

    if (checkError && checkError.code !== 'PGRST116') {
      console.error('❌ Error checking existing theme:', checkError)
      throw checkError
    }

    let result

    if (existing) {
      console.log('🔄 Updating existing theme_data in Supabase')
      // Update existing
      const { data: updated, error } = await supabaseServer
        .from(TABLE_NAME)
        .update({
          value: themeData,
          updated_at: new Date().toISOString()
        })
        .eq('key', KEY_NAME)
        .select()
        .single()

      if (error) {
        console.error('❌ Update theme error:', error)
        throw error
      }
      result = updated
      console.log('✅ Successfully updated theme_data in Supabase')
    } else {
      console.log('➕ Inserting new theme_data into Supabase')
      // Insert new
      const { data: inserted, error } = await supabaseServer
        .from(TABLE_NAME)
        .insert({
          key: KEY_NAME,
          value: themeData
        })
        .select()
        .single()

      if (error) {
        console.error('❌ Insert theme error:', error)
        throw error
      }
      result = inserted
      console.log('✅ Successfully inserted theme_data into Supabase')
    }

    // Remove version and lastSaved from response
    const { version, lastSaved, ...savedTheme } = result.value

    return NextResponse.json({
      success: true,
      theme: savedTheme as ThemeConfig,
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('❌ Save theme error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to save theme' },
      { status: 500 }
    )
  }
}

