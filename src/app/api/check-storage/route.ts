import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

const TABLE_NAME = 'settings'
const BUCKET_NAME = 'menu-images'

export async function GET() {
  try {
    const results: any = {
      timestamp: new Date().toISOString(),
      checks: {}
    }

    // Check 1: Theme Data
    try {
      const { data: themeData, error: themeError } = await supabaseServer
        .from(TABLE_NAME)
        .select('value, updated_at')
        .eq('key', 'theme_data')
        .single()

      results.checks.theme_data = {
        exists: !themeError && !!themeData,
        updated_at: themeData?.updated_at || null,
        has_value: !!themeData?.value,
        error: themeError?.message || null,
        structure: themeData?.value ? {
          has_colors: !!themeData.value.colors,
          has_header: !!themeData.value.header,
          has_customFont: !!(themeData.value.header?.customFontName || themeData.value.header?.customFontUrl),
          has_titleColor: !!themeData.value.header?.titleColor,
          has_headerType: !!themeData.value.header?.type,
          has_backgroundImage: !!themeData.value.backgroundImageUrl,
          has_spectrumBackground: !!themeData.value.spectrumBackground,
          has_gradientBackground: !!themeData.value.gradientBackground,
          has_auroraBackground: !!themeData.value.auroraBackground,
        } : null
      }
    } catch (error: any) {
      results.checks.theme_data = {
        exists: false,
        error: error.message
      }
    }

    // Check 2: Menu Data
    try {
      const { data: menuData, error: menuError } = await supabaseServer
        .from(TABLE_NAME)
        .select('value, updated_at')
        .eq('key', 'menu_data')
        .single()

      results.checks.menu_data = {
        exists: !menuError && !!menuData,
        updated_at: menuData?.updated_at || null,
        has_value: !!menuData?.value,
        error: menuError?.message || null,
        structure: menuData?.value ? {
          has_menuItems: !!menuData.value.menuItems,
          menuItems_count: menuData.value.menuItems?.length || 0,
          has_categories: !!menuData.value.categories,
          categories_count: menuData.value.categories?.length || 0,
          has_navbarStyle: !!menuData.value.navbarStyle,
          has_template: !!menuData.value.selectedTemplate,
        } : null
      }
    } catch (error: any) {
      results.checks.menu_data = {
        exists: false,
        error: error.message
      }
    }

    // Check 3: Storage Bucket - Fonts
    try {
      const { data: fonts, error: fontsError } = await supabaseServer.storage
        .from(BUCKET_NAME)
        .list('fonts/', {
          limit: 100,
          sortBy: { column: 'created_at', order: 'desc' }
        })

      results.checks.storage_fonts = {
        accessible: !fontsError,
        count: fonts?.length || 0,
        error: fontsError?.message || null,
        files: fonts?.slice(0, 10).map(f => ({
          name: f.name,
          size: f.metadata?.size || 0,
          created_at: f.created_at
        })) || []
      }
    } catch (error: any) {
      results.checks.storage_fonts = {
        accessible: false,
        error: error.message
      }
    }

    // Check 4: Storage Bucket - Images
    try {
      const { data: allFiles, error: filesError } = await supabaseServer.storage
        .from(BUCKET_NAME)
        .list('', {
          limit: 100,
          sortBy: { column: 'created_at', order: 'desc' }
        })

      const images = allFiles?.filter(f => !f.name.startsWith('fonts/')) || []

      results.checks.storage_images = {
        accessible: !filesError,
        count: images.length,
        error: filesError?.message || null,
        files: images.slice(0, 10).map(f => ({
          name: f.name,
          size: f.metadata?.size || 0,
          created_at: f.created_at
        }))
      }
    } catch (error: any) {
      results.checks.storage_images = {
        accessible: false,
        error: error.message
      }
    }

    // Summary
    results.summary = {
      theme_data_ok: results.checks.theme_data?.exists && results.checks.theme_data?.has_value,
      menu_data_ok: results.checks.menu_data?.exists && results.checks.menu_data?.has_value,
      storage_accessible: results.checks.storage_fonts?.accessible && results.checks.storage_images?.accessible,
      all_ok: results.checks.theme_data?.exists && 
              results.checks.menu_data?.exists && 
              results.checks.storage_fonts?.accessible && 
              results.checks.storage_images?.accessible
    }

    return NextResponse.json(results, { status: 200 })
  } catch (error: any) {
    console.error('❌ Storage check error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error?.message || 'Failed to check storage',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}

