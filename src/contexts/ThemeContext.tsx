'use client'

import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react'
import { ThemeConfig, defaultTheme, ThemePreset, themePresets } from '@/types/theme'

interface ThemeContextType {
  currentTheme: ThemeConfig
  setTheme: (theme: ThemeConfig) => void
  applyPreset: (presetId: string) => void
  resetToDefault: () => void
  revertChanges: () => void
  saveTheme: () => Promise<void>
  hasUnsavedChanges: boolean
  presets: ThemePreset[]
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

interface ThemeProviderProps {
  children: ReactNode
}

// Helper function to get initial theme from localStorage (synchronously)
// This runs on client-side only, so we can safely access localStorage
function getInitialTheme(): ThemeConfig {
  if (typeof window === 'undefined') {
    return defaultTheme
  }
  
  try {
    const saved = localStorage.getItem('retro-theme')
    if (saved) {
      const parsedTheme = JSON.parse(saved)
      // Validate that parsed theme has required structure
      if (parsedTheme && parsedTheme.colors) {
        return parsedTheme
      }
    }
  } catch (error) {
    console.error('Failed to parse saved theme on init:', error)
  }
  
  return defaultTheme
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  // Initialize state with localStorage value (synchronously) to prevent flash
  const [currentTheme, setCurrentTheme] = useState<ThemeConfig>(getInitialTheme)
  const [savedTheme, setSavedTheme] = useState<ThemeConfig>(getInitialTheme)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  
  // Use ref to track current theme for comparison in async sync
  const currentThemeRef = useRef<ThemeConfig>(currentTheme)
  
  // Update ref whenever theme changes
  useEffect(() => {
    currentThemeRef.current = currentTheme
  }, [currentTheme])

  // Sync theme from Supabase in background (theme already loaded from localStorage in useState init)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Sync from Supabase in background (async, updates if different)
      const syncFromSupabase = async () => {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
        if (!supabaseUrl) return
        
        try {
          const { supabaseThemeService } = await import('@/lib/supabase-theme-service')
          const result = await supabaseThemeService.loadTheme()
          
          if (result.success && result.theme) {
            // Only update if theme is different from current (use ref for latest value)
            const currentThemeStr = JSON.stringify(currentThemeRef.current)
            const newThemeStr = JSON.stringify(result.theme)
            
            if (currentThemeStr !== newThemeStr) {
              console.log('✅ Theme synced from Supabase (updated)')
              setCurrentTheme(result.theme)
              setSavedTheme(result.theme)
              // Sync to localStorage for next time
              localStorage.setItem('retro-theme', JSON.stringify(result.theme))
            } else {
              console.log('✅ Theme already synced with Supabase')
            }
          }
        } catch (error) {
          console.warn('⚠️ Failed to sync theme from Supabase:', error)
        }
      }
      
      // Run sync in background (non-blocking, delayed to avoid blocking initial render)
      setTimeout(() => {
        syncFromSupabase()
      }, 100)
    }
  }, []) // Only run once on mount

  // Apply theme to CSS variables whenever theme changes
  useEffect(() => {
    if (typeof document !== 'undefined' && document.documentElement) {
      const root = document.documentElement
      
      if (!root || !root.style) {
        return
      }
      
      // Apply color variables
      Object.entries(currentTheme.colors).forEach(([key, value]) => {
        const cssVar = key.replace(/([A-Z])/g, '-$1').toLowerCase()
        try {
          root.style.setProperty(`--${cssVar}`, value)
        } catch (e) {
          // Ignore style errors
        }
      })

      // Apply theme colors to Material Design CSS variables
      try {
        root.style.setProperty('--md-background', currentTheme.colors.background)
        root.style.setProperty('--md-primary', currentTheme.colors.primary)
        root.style.setProperty('--md-on-primary', currentTheme.colors.primaryForeground)
        root.style.setProperty('--md-secondary', currentTheme.colors.accent)
        root.style.setProperty('--md-on-secondary', currentTheme.colors.accentForeground)
        root.style.setProperty('--md-surface', currentTheme.colors.card)
        root.style.setProperty('--md-on-surface', currentTheme.colors.cardForeground)
        root.style.setProperty('--md-outline', currentTheme.colors.border)
      } catch (e) {
        // Ignore style errors
      }

      // Derive auto-foreground based on background lightness for high contrast titles/texts
      try {
        const bgParts = currentTheme.colors.background.split(' ')
        const lightnessRaw = bgParts[2] || '50%'
        const lightnessValue = parseFloat(String(lightnessRaw).replace('%', ''))
        
        // Determine if background is dark
        // For gradient background, use dynamic color like spectrum (based on background lightness)
        const isGradientBackground = currentTheme.gradientBackground === true
        const isSpectrumBackground = currentTheme.spectrumBackground === true
        const isDarkBackground = lightnessValue < 50
        
        // For spectrum background: always white
        // For gradient background: use dynamic colors based on lightness
        const autoForeground = isSpectrumBackground
          ? '0 0% 100%'
          : (isGradientBackground 
            ? (isDarkBackground ? '0 0% 100%' : '0 0% 9%')
            : (isDarkBackground ? '0 0% 100%' : '0 0% 9%'))
        try {
          root.style.setProperty('--auto-foreground', autoForeground)

          // Auto muted-foreground: when background is dark, use near-white (#f1f1f1)
          // For spectrum background: always white
          // For gradient background: use dynamic colors
          const autoMutedForeground = isSpectrumBackground
            ? '0 0% 100%'
            : (isGradientBackground
              ? (isDarkBackground ? '0 0% 95%' : currentTheme.colors.mutedForeground)
              : (isDarkBackground ? '0 0% 95%' : currentTheme.colors.mutedForeground))
          root.style.setProperty('--auto-muted-foreground', autoMutedForeground)

          // Auto title color: pure white when dark background, dark when light background
          // For spectrum background: always white
          // For gradient background: use dynamic colors
          const autoTitleColor = isSpectrumBackground
            ? '0 0% 100%'
            : (isGradientBackground
              ? (isDarkBackground ? '0 0% 100%' : '0 0% 9%')
              : (isDarkBackground ? '0 0% 100%' : '0 0% 9%'))
          root.style.setProperty('--auto-title-color', autoTitleColor)

          // Auto description color: dimmed white when dark background, muted when light background
          // For spectrum background: always white
          const autoDescriptionColor = isSpectrumBackground
            ? '0 0% 100%'
            : (isDarkBackground ? '0 0% 85%' : currentTheme.colors.mutedForeground)
          root.style.setProperty('--auto-description-color', autoDescriptionColor)

          // Auto text color: white when dark background, dark when light background
          // For spectrum background: always white
          // For gradient background: use dynamic colors
          const autoTextColor = isSpectrumBackground
            ? '0 0% 100%'
            : (isGradientBackground
              ? (isDarkBackground ? '0 0% 100%' : '0 0% 9%')
              : (isDarkBackground ? '0 0% 100%' : '0 0% 9%'))
          root.style.setProperty('--auto-text-color', autoTextColor)

          // Auto price color: white when dark background, dark when light background
          // For spectrum background: always white
          const autoPriceColor = isSpectrumBackground
            ? '0 0% 100%'
            : (isDarkBackground ? '0 0% 100%' : '0 0% 9%')
          root.style.setProperty('--auto-price-color', autoPriceColor)

          // Apply menu item font colors (use theme colors if set, otherwise fallback to auto colors)
          const itemTitleColor = currentTheme.colors.itemTitleColor || autoTitleColor
          const itemDescriptionColor = currentTheme.colors.itemDescriptionColor || autoDescriptionColor
          const itemSupplementaryTextColor = currentTheme.colors.itemSupplementaryTextColor || autoTextColor
          
          root.style.setProperty('--item-title-color', itemTitleColor)
          root.style.setProperty('--item-description-color', itemDescriptionColor)
          root.style.setProperty('--item-supplementary-text-color', itemSupplementaryTextColor)

          // Also update standard foreground colors when background is dark
          if (isDarkBackground) {
            root.style.setProperty('--foreground', '0 0% 100%')
            root.style.setProperty('--muted-foreground', '0 0% 95%')
            root.style.setProperty('--card-foreground', '0 0% 100%')
          } else {
            // Reset to theme colors for light backgrounds
            root.style.setProperty('--foreground', currentTheme.colors.foreground)
            root.style.setProperty('--muted-foreground', currentTheme.colors.mutedForeground)
            root.style.setProperty('--card-foreground', currentTheme.colors.cardForeground)
          }
        } catch (e) {
          // Ignore style errors
        }
      } catch {
        try {
          root.style.setProperty('--auto-foreground', '0 0% 9%')
          root.style.setProperty('--auto-muted-foreground', '0 0% 40%')
          root.style.setProperty('--auto-title-color', '0 0% 9%')
          root.style.setProperty('--auto-description-color', '0 0% 40%')
          root.style.setProperty('--auto-text-color', '0 0% 9%')
          root.style.setProperty('--auto-price-color', '0 0% 9%')
          root.style.setProperty('--foreground', currentTheme.colors.foreground)
          root.style.setProperty('--muted-foreground', currentTheme.colors.mutedForeground)
          root.style.setProperty('--card-foreground', currentTheme.colors.cardForeground)
        } catch (e) {
          // Ignore fallback style errors
        }
      }

      // Apply typography variables
      try {
        root.style.setProperty('--font-family', currentTheme.typography.fontFamily)
        root.style.setProperty('--font-headline', currentTheme.typography.headlineFontFamily)
        
        Object.entries(currentTheme.typography.fontSize).forEach(([key, value]) => {
          try {
            root.style.setProperty(`--font-size-${key}`, value)
          } catch (e) {
            // Ignore individual font size errors
          }
        })

        Object.entries(currentTheme.typography.fontWeight).forEach(([key, value]) => {
          try {
            root.style.setProperty(`--font-weight-${key}`, value)
          } catch (e) {
            // Ignore individual font weight errors
          }
        })

        Object.entries(currentTheme.typography.lineHeight).forEach(([key, value]) => {
          try {
            root.style.setProperty(`--line-height-${key}`, value)
          } catch (e) {
            // Ignore individual line height errors
          }
        })

        // Apply layout variables
        Object.entries(currentTheme.layout.borderRadius).forEach(([key, value]) => {
          try {
            root.style.setProperty(`--border-radius-${key}`, value)
          } catch (e) {
            // Ignore individual border radius errors
          }
        })

        Object.entries(currentTheme.layout.shadow).forEach(([key, value]) => {
          try {
            root.style.setProperty(`--shadow-${key}`, value)
          } catch (e) {
            // Ignore individual shadow errors
          }
        })

        Object.entries(currentTheme.layout.opacity).forEach(([key, value]) => {
          try {
            root.style.setProperty(`--opacity-${key}`, value)
          } catch (e) {
            // Ignore individual opacity errors
          }
        })

        Object.entries(currentTheme.layout.spacing).forEach(([key, value]) => {
          try {
            root.style.setProperty(`--spacing-${key}`, value)
          } catch (e) {
            // Ignore individual spacing errors
          }
        })

        // Apply effects variables
        Object.entries(currentTheme.effects).forEach(([key, value]) => {
          try {
            const cssVar = key.replace(/([A-Z])/g, '-$1').toLowerCase()
            root.style.setProperty(`--${cssVar}`, value)
          } catch (e) {
            // Ignore individual effects errors
          }
        })
      } catch (e) {
        // Ignore typography/layout/effects errors
      }
    }
  }, [currentTheme])

  // Check for unsaved changes
  useEffect(() => {
    const hasChanges = JSON.stringify(currentTheme) !== JSON.stringify(savedTheme)
    setHasUnsavedChanges(hasChanges)
  }, [currentTheme, savedTheme])

  const setTheme = (theme: ThemeConfig) => {
    setCurrentTheme(theme)
  }

  const applyPreset = (presetId: string) => {
    const preset = themePresets.find(p => p.id === presetId)
    if (preset) {
      // حفظ تنظیمات header کاربر (فونت، رنگ، نوع) هنگام اعمال preset
      const preservedHeader = {
        type: currentTheme.header.type,
        title: currentTheme.header.title,
        logoUrl: currentTheme.header.logoUrl,
        showBackground: currentTheme.header.showBackground,
        backgroundHeight: currentTheme.header.backgroundHeight,
        titleColor: currentTheme.header.titleColor,
        customFontName: currentTheme.header.customFontName,
        customFontUrl: currentTheme.header.customFontUrl,
      }
      
      // حفظ رنگ‌های فونت منو (نام آیتم، توضیحات، توضیحات اضافی)
      const preservedMenuColors = {
        itemTitleColor: currentTheme.colors.itemTitleColor,
        itemDescriptionColor: currentTheme.colors.itemDescriptionColor,
        itemSupplementaryTextColor: currentTheme.colors.itemSupplementaryTextColor,
      }
      
      // اطمینان از اینکه تمام فیلدها شامل auroraBackground و gradientBackground کپی می‌شوند
      const newTheme = {
        ...preset.config,
        header: preservedHeader, // حفظ تنظیمات header
        colors: {
          ...preset.config.colors,
          ...preservedMenuColors, // حفظ رنگ‌های فونت منو
        },
        auroraBackground: preset.config.auroraBackground ?? false,
        gradientBackground: preset.config.gradientBackground ?? false
      }
      console.log('🎨 Applying preset:', presetId, {
        auroraBackground: newTheme.auroraBackground,
        gradientBackground: newTheme.gradientBackground,
        preservedHeader: preservedHeader,
        preservedMenuColors: preservedMenuColors
      })
      setCurrentTheme(newTheme)
    }
  }

  const resetToDefault = () => {
    setCurrentTheme(defaultTheme)
  }

  const revertChanges = () => {
    setCurrentTheme(savedTheme)
  }

  const saveTheme = async () => {
    if (typeof window !== 'undefined') {
      // Try to save to Supabase first (primary storage)
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      if (supabaseUrl) {
        try {
          console.log('💾 ThemeContext.saveTheme: Calling supabaseThemeService.saveTheme...')
          const { supabaseThemeService } = await import('@/lib/supabase-theme-service')
          // Try to get admin user ID from localStorage (if available)
          const adminUserId = localStorage.getItem('admin_user_id') || undefined
          const result = await supabaseThemeService.saveTheme(currentTheme, adminUserId)
          
          if (result.success) {
            console.log('✅ Theme saved to Supabase successfully')
            // Only sync to localStorage after successful Supabase save
            localStorage.setItem('retro-theme', JSON.stringify(currentTheme))
            setSavedTheme(currentTheme)
            setHasUnsavedChanges(false)
            return
          } else {
            console.error('❌ Supabase save failed:', result.error)
            // If Supabase save fails, still save to localStorage as backup
            localStorage.setItem('retro-theme', JSON.stringify(currentTheme))
            setSavedTheme(currentTheme)
            setHasUnsavedChanges(false)
            console.warn('⚠️ Saved to localStorage as backup. Please check Supabase connection.')
            // Show user-friendly error
            alert(`خطا در ذخیره تم در Supabase: ${result.error}\n\nتغییرات در localStorage ذخیره شد.`)
          }
        } catch (error: any) {
          console.error('❌ Failed to save theme to Supabase:', error)
          // If Supabase save fails, still save to localStorage as backup
          localStorage.setItem('retro-theme', JSON.stringify(currentTheme))
          setSavedTheme(currentTheme)
          setHasUnsavedChanges(false)
          console.warn('⚠️ Saved to localStorage as backup. Please check Supabase connection.')
          alert(`خطا در ذخیره تم: ${error?.message || 'خطای ناشناخته'}\n\nتغییرات در localStorage ذخیره شد.`)
        }
      } else {
        // No Supabase configured - use localStorage only
        localStorage.setItem('retro-theme', JSON.stringify(currentTheme))
        setSavedTheme(currentTheme)
        setHasUnsavedChanges(false)
        console.log('✅ Theme saved to localStorage (Supabase not configured)')
      }
    }
  }

  const value: ThemeContextType = {
    currentTheme,
    setTheme,
    applyPreset,
    resetToDefault,
    revertChanges,
    saveTheme,
    hasUnsavedChanges,
    presets: themePresets,
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
