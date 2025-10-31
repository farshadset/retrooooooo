import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { StorageData } from '@/lib/storage-service'

const TABLE_NAME = 'settings'
const KEY_NAME = 'menu_data'

export async function GET() {
  try {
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
          error: 'No menu data found',
          data: null
        }, { status: 404 })
      }
      throw error
    }

    return NextResponse.json({
      success: true,
      data: data.value as StorageData,
      timestamp: data.updated_at
    })
  } catch (error: any) {
    console.error('Get menu data error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to load menu data' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('📥 POST /api/menu-data: Received request')
    const body = await request.json()
    // Support both { data: ... } and direct data
    const menuData: StorageData = body.data || body

    if (!menuData) {
      console.error('❌ POST /api/menu-data: Menu data is missing')
      return NextResponse.json(
        { success: false, error: 'Menu data is required' },
        { status: 400 }
      )
    }

    console.log(`📦 POST /api/menu-data: Saving menu data with ${menuData.menuItems?.length || 0} items`)

    // Prepare data with metadata
    const dataToSave = {
      ...menuData,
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
      console.error('❌ Error checking existing data:', checkError)
      throw checkError
    }

    let result

    if (existing) {
      console.log('🔄 Updating existing menu_data in Supabase')
      // Update existing
      const { data: updated, error } = await supabaseServer
        .from(TABLE_NAME)
        .update({
          value: dataToSave,
          updated_at: new Date().toISOString()
        })
        .eq('key', KEY_NAME)
        .select()
        .single()

      if (error) {
        console.error('❌ Update error:', error)
        throw error
      }
      result = updated
      console.log('✅ Successfully updated menu_data in Supabase')
    } else {
      console.log('➕ Inserting new menu_data into Supabase')
      // Insert new
      const { data: inserted, error } = await supabaseServer
        .from(TABLE_NAME)
        .insert({
          key: KEY_NAME,
          value: dataToSave
        })
        .select()
        .single()

      if (error) {
        console.error('❌ Insert error:', error)
        throw error
      }
      result = inserted
      console.log('✅ Successfully inserted menu_data into Supabase')
    }

    return NextResponse.json({
      success: true,
      data: result.value as StorageData,
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('❌ Save menu data error:', error)
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to save menu data' },
      { status: 500 }
    )
  }
}


