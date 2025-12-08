'use client'

import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react'
import { ThemeConfig, defaultTheme, ThemePreset, themePresets } from '@/types/theme'
import { safeGetItem } from '@/lib/safari-safe-storage'

interface ThemeContextType {
  currentTheme: ThemeConfig
  setTheme: (theme: ThemeConfig) => void
  applyPreset: (presetId: string) => void
  resetToDefault: () => void
  revertChanges: () => void
  saveTheme: () => Promise<void>
  hasUnsavedChanges: boolean
  presets: ThemePreset[]
  selectedPresetId: string | null
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

interface ThemeProviderProps {
  children: ReactNode
}

// Helper function to get initial theme - always returns defaultTheme immediately
// Actual theme will be loaded asynchronously to avoid blocking Safari
function getInitialTheme(): ThemeConfig {
  // Always return defaultTheme immediately - async load will update it
  return defaultTheme
}

// Helper function to get initial preset ID - always returns default immediately
function getInitialPresetId(): string | null {
  return 'default'
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  // Initialize state with default theme immediately
  // We'll sync with serverTheme from ThemeInitializer script immediately
  const [currentTheme, setCurrentTheme] = useState<ThemeConfig>(() => {
    // Try to get theme from window object set by ThemeInitializer script
    if (typeof window !== 'undefined') {
      const windowTheme = (window as any).__INITIAL_THEME__
      if (windowTheme && windowTheme.colors) {
        return windowTheme
      }
    }
    return getInitialTheme()
  })
  const [savedTheme, setSavedTheme] = useState<ThemeConfig>(currentTheme)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(getInitialPresetId)
  
  // Track if initial load is complete
  const initialLoadRef = useRef(false)
  const hydrationCompleteRef = useRef(false)
  
  // Use ref to track current theme for comparison in async sync
  const currentThemeRef = useRef<ThemeConfig>(currentTheme)
  const savedThemeRef = useRef<ThemeConfig>(savedTheme)
  
  // Update ref whenever theme changes
  useEffect(() => {
    currentThemeRef.current = currentTheme
  }, [currentTheme])
  useEffect(() => {
    savedThemeRef.current = savedTheme
  }, [savedTheme])
  
  // Apply theme immediately on mount (before other effects) - only run once
  const hasInitializedRef = useRef(false)
  useEffect(() => {
    if (hasInitializedRef.current) return
    hasInitializedRef.current = true
    
    if (typeof document !== 'undefined' && document.documentElement && document.body) {
      const root = document.documentElement
      const body = document.body
      const html = document.documentElement
      
      // Apply critical CSS variables immediately
      if (currentTheme.colors) {
        try {
          root.style.setProperty('--md-background', currentTheme.colors.background || '', 'important')
          root.style.setProperty('--md-primary', currentTheme.colors.primary || '', 'important')
          root.style.setProperty('--md-surface', currentTheme.colors.card || '', 'important')
          root.style.setProperty('--md-on-primary', currentTheme.colors.primaryForeground || '', 'important')
          root.style.setProperty('--md-on-surface', currentTheme.colors.cardForeground || '', 'important')
          
          // Manage body/html background - use requestAnimationFrame to avoid hydration mismatch
          const hasDynamicBackground = currentTheme.auroraBackground === true || 
                                      currentTheme.gradientBackground === true || 
                                      currentTheme.spectrumBackground === true || 
                                      !!currentTheme.backgroundImageUrl
          
          requestAnimationFrame(() => {
            if (hasDynamicBackground) {
              body.style.setProperty('background', 'transparent', 'important')
              body.style.setProperty('background-color', 'transparent', 'important')
              html.style.setProperty('background', 'transparent', 'important')
              html.style.setProperty('background-color', 'transparent', 'important')
            }
          })
        } catch (e) {
          // Ignore errors
        }
      }
    }
  }, [currentTheme]) // Run when theme changes (but only once due to ref check)

  // Sync theme from ThemeInitializer script immediately (critical for hydration)
  useEffect(() => {
    if (typeof window === 'undefined' || hydrationCompleteRef.current) return
    
    // Check if ThemeInitializer has set the theme
    const checkInitialTheme = () => {
      const windowTheme = (window as any).__INITIAL_THEME__
      if (windowTheme && windowTheme.colors) {
        setCurrentTheme(windowTheme)
        setSavedTheme(windowTheme)
        hydrationCompleteRef.current = true
        return true
      }
      return false
    }
    
    // Try immediately
    if (checkInitialTheme()) {
      return
    }
    
    // If not available, wait a bit (ThemeInitializer might still be running)
    const timeout = setTimeout(() => {
      if (!checkInitialTheme()) {
        // Fallback: load from localStorage
        const loadThemeAsync = async () => {
          try {
            const { safeGetJson } = await import('@/lib/safari-safe-storage')
            const savedTheme = await safeGetJson<ThemeConfig>('retro-theme', defaultTheme, 50)
            
            if (savedTheme && savedTheme.colors) {
              setCurrentTheme(savedTheme)
              setSavedTheme(savedTheme)
            }
            hydrationCompleteRef.current = true
          } catch (error) {
            hydrationCompleteRef.current = true
          }
        }
        
        if (typeof requestIdleCallback !== 'undefined') {
          requestIdleCallback(loadThemeAsync, { timeout: 50 })
        } else {
          setTimeout(loadThemeAsync, 0)
        }
      }
    }, 100)
    
    return () => clearTimeout(timeout)
  }, [])
  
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
            const newThemeStr = JSON.stringify(result.theme)
            const currentThemeStr = JSON.stringify(currentThemeRef.current)
            
            // بررسی timestamp برای تشخیص اینکه کدام جدیدتر است
            const serverTheme = result.theme as any
            const localTheme = currentThemeRef.current as any
            const serverLastSaved = serverTheme?.lastSaved ? new Date(serverTheme.lastSaved).getTime() : 0
            const localLastSaved = localTheme?.lastSaved ? new Date(localTheme.lastSaved).getTime() : 0
            
            // اگر سرور جدیدتر است یا localStorage خالی است، از سرور استفاده کن
            if (serverLastSaved >= localLastSaved || !localLastSaved) {
              if (currentThemeStr !== newThemeStr) {
                console.log('✅ Theme synced from Supabase (server is newer or local is empty)')
                console.log(`   Server lastSaved: ${serverTheme?.lastSaved}, Local lastSaved: ${localTheme?.lastSaved}`)
                setCurrentTheme(result.theme)
                setSavedTheme(result.theme)
                localStorage.setItem('retro-theme', JSON.stringify(result.theme))
              } else {
                console.log('✅ Theme already synced with Supabase')
              }
            } else {
              // localStorage جدیدتر است - احتمالاً تغییرات ذخیره نشده وجود دارد
              console.log('ℹ️ Local theme is newer than server. Keeping local edits.')
              console.log(`   Server lastSaved: ${serverTheme?.lastSaved}, Local lastSaved: ${localTheme?.lastSaved}`)
              setSavedTheme(result.theme) // mark unsaved vs server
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

  // Persist current (possibly unsaved) edits to localStorage so refresh does not lose them
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('retro-theme', JSON.stringify(currentTheme))
      } catch {
        // Ignore storage errors
      }
    }
  }, [currentTheme])

  // Apply theme to CSS variables whenever theme changes
  // Use useLayoutEffect for synchronous updates to prevent flash
  useEffect(() => {
    if (typeof document !== 'undefined' && document.documentElement) {
      const root = document.documentElement
      const getCssVar = (name: string) => getComputedStyle(root).getPropertyValue(name).trim()
      const hslToRgb = (hsl: string): string => {
        try {
          const parts = hsl.split(' ')
          if (parts.length < 3) return ''
          const h = parseFloat(parts[0])
          const s = parseFloat(parts[1].replace('%', '')) / 100
          const l = parseFloat(parts[2].replace('%', '')) / 100
          const c = (1 - Math.abs(2 * l - 1)) * s
          const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
          const m = l - c / 2
          let r = 0, g = 0, b = 0
          if (h >= 0 && h < 60) { r = c; g = x; b = 0 }
          else if (h >= 60 && h < 120) { r = x; g = c; b = 0 }
          else if (h >= 120 && h < 180) { r = 0; g = c; b = x }
          else if (h >= 180 && h < 240) { r = 0; g = x; b = c }
          else if (h >= 240 && h < 300) { r = x; g = 0; b = c }
          else { r = c; g = 0; b = x }
          const R = Math.round((r + m) * 255)
          const G = Math.round((g + m) * 255)
          const B = Math.round((b + m) * 255)
          return `rgb(${R}, ${G}, ${B})`
        } catch {
          return ''
        }
      }
      const hslToHex = (hsl: string): string => {
        try {
          const match = hsl.match(/(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%/)
          if (!match) {
            return '#F97316' // Fallback to default orange
          }
          const h = parseFloat(match[1])
          const s = parseFloat(match[2]) / 100
          const l = parseFloat(match[3]) / 100
          const a = s * Math.min(l, 1 - l)
          const f = (n: number) => {
            const k = (n + h / 30) % 12
            const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
            return Math.round(255 * color)
              .toString(16)
              .padStart(2, '0')
          }
          return `#${f(0)}${f(8)}${f(4)}`.toUpperCase()
        } catch {
          return '#F97316' // Fallback to default orange
        }
      }
      const verifyThemeConsistency = (label: string) => {
        if (process.env.NODE_ENV !== 'development') return
        try {
          const cssBg = getCssVar('--md-background')
          const themeBg = currentTheme.colors.background
          const bodyComputed = getComputedStyle(document.body).backgroundColor
          const themeBgRgb = hslToRgb(themeBg)
          const matchesCssVar = cssBg === themeBg
          const matchesBody = themeBgRgb ? bodyComputed.includes(themeBgRgb.replace(/ /g, '')) || bodyComputed === themeBgRgb : false
          // eslint-disable-next-line no-console
          console.log(`🧪 Theme consistency (${label})`, {
            themeBg,
            cssVarMdBackground: cssBg,
            matchesCssVar,
            bodyBg: bodyComputed,
            expectedRgb: themeBgRgb,
            matchesBody
          })
        } catch {}
      }
      
      if (!root || !root.style) {
        return
      }
      
      // Apply color variables with important flag
      Object.entries(currentTheme.colors).forEach(([key, value]) => {
        const cssVar = key.replace(/([A-Z])/g, '-$1').toLowerCase()
        try {
          root.style.setProperty(`--${cssVar}`, value, 'important')
        } catch (e) {
          // Ignore style errors
        }
      })

      // Apply theme colors to Material Design CSS variables
      // Use 'important' flag to ensure these variables are not overridden
      try {
        root.style.setProperty('--md-background', currentTheme.colors.background || '', 'important')
        root.style.setProperty('--md-primary', currentTheme.colors.primary || '', 'important')
        root.style.setProperty('--md-on-primary', currentTheme.colors.primaryForeground || '', 'important')
        root.style.setProperty('--md-secondary', currentTheme.colors.accent || '', 'important')
        root.style.setProperty('--md-on-secondary', currentTheme.colors.accentForeground || '', 'important')
        root.style.setProperty('--md-surface', currentTheme.colors.card || '', 'important')
        root.style.setProperty('--md-on-surface', currentTheme.colors.cardForeground || '', 'important')
        root.style.setProperty('--md-outline', currentTheme.colors.border || '', 'important')
        
        // Force immediate reflow to ensure styles are applied
        void root.offsetHeight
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
      
      // Manage body and html background based on dynamic backgrounds
      // Use requestAnimationFrame to avoid hydration mismatch
      // Dynamic backgrounds are now optimized for Safari
      try {
        requestAnimationFrame(() => {
          const body = document.body
          const html = document.documentElement
          const hasDynamicBackground = currentTheme.auroraBackground === true || 
                                      currentTheme.gradientBackground === true || 
                                      currentTheme.spectrumBackground === true || 
                                      !!currentTheme.backgroundImageUrl
          
          if (hasDynamicBackground) {
            if (body) {
              body.style.setProperty('background', 'transparent', 'important')
              body.style.setProperty('background-color', 'transparent', 'important')
            }
            if (html) {
              html.style.setProperty('background', 'transparent', 'important')
              html.style.setProperty('background-color', 'transparent', 'important')
            }
          } else {
            // Restore default background if no dynamic background
            const bg = currentTheme.colors.background
            const rgb = bg ? hslToRgb(bg) : ''
            if (rgb) {
              if (body) {
                body.style.setProperty('background', rgb, 'important')
                body.style.setProperty('background-color', rgb, 'important')
              }
              if (html) {
                html.style.setProperty('background', rgb, 'important')
                html.style.setProperty('background-color', rgb, 'important')
              }
            } else {
              if (body) {
                body.style.removeProperty('background')
                body.style.removeProperty('background-color')
              }
              if (html) {
                html.style.removeProperty('background')
                html.style.removeProperty('background-color')
              }
            }
          }
          setTimeout(() => verifyThemeConsistency('after-apply'), 0)
        })
      } catch (e) {
        // Ignore background errors
      }
      
      // Update theme-color meta tag to always match primary color
      // (رنگ اصلی سایت در پاپ آپ ادمین / بخش رنگ‌ها تعریف می‌شود)
      try {
        // Convert primary color HSL to HEX for theme-color meta tag
        const themeColorHex = hslToHex(currentTheme.colors.primary || '0 68% 42%')
        
        // Update theme-color meta tag
        let themeColorMeta = document.querySelector('meta[name="theme-color"]')
        if (!themeColorMeta) {
          themeColorMeta = document.createElement('meta')
          themeColorMeta.setAttribute('name', 'theme-color')
          document.head.appendChild(themeColorMeta)
        }
        themeColorMeta.setAttribute('content', themeColorHex)
      } catch (e) {
        // Ignore theme-color update errors
      }
    }
  }, [currentTheme])

  // Check for unsaved changes
  useEffect(() => {
    const hasChanges = JSON.stringify(currentTheme) !== JSON.stringify(savedTheme)
    setHasUnsavedChanges(hasChanges)
  }, [currentTheme, savedTheme])

  const setTheme = (theme: ThemeConfig) => {
    // Dynamic backgrounds are now optimized for Safari (CSS-based)
    // No need to disable them - they will use optimized versions
    setCurrentTheme(theme)
  }

  const applyPreset = (presetId: string) => {
    const preset = themePresets.find(p => p.id === presetId)
    if (preset) {
      // ذخیره ID پریست انتخاب شده
      setSelectedPresetId(presetId)
      if (typeof window !== 'undefined') {
        localStorage.setItem('retro-selected-preset', presetId)
      }
      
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
      
      // حفظ تصویر بک‌گراند برای تم تصویر
      const preservedBackgroundImage = (presetId === 'image' || presetId === 'default') 
        ? currentTheme.backgroundImageUrl 
        : undefined
      
      // اطمینان از اینکه تمام فیلدها شامل auroraBackground و gradientBackground کپی می‌شوند
      const newTheme = {
        ...preset.config,
        header: preservedHeader, // حفظ تنظیمات header
        colors: {
          ...preset.config.colors,
          ...preservedMenuColors, // حفظ رنگ‌های فونت منو
        },
        auroraBackground: preset.config.auroraBackground ?? false,
        gradientBackground: preset.config.gradientBackground ?? false,
        spectrumBackground: preset.config.spectrumBackground ?? false,
        backgroundImageUrl: preservedBackgroundImage, // حفظ تصویر بک‌گراند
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
    // Dynamic backgrounds are now optimized for Safari - no need to disable
    if (typeof window !== 'undefined') {
      // Try to save to Supabase first (primary storage)
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      if (supabaseUrl) {
        try {
          console.log('💾 ThemeContext.saveTheme: Starting save process...')
          console.log('📦 Theme data to save:', {
            background: currentTheme.colors.background,
            primary: currentTheme.colors.primary,
            auroraBackground: currentTheme.auroraBackground,
            gradientBackground: currentTheme.gradientBackground,
            spectrumBackground: currentTheme.spectrumBackground
          })
          
          const { supabaseThemeService } = await import('@/lib/supabase-theme-service')
          // Try to get admin user ID from localStorage (if available)
          const adminUserId = localStorage.getItem('admin_user_id') || undefined
          
          console.log('💾 ThemeContext.saveTheme: Calling supabaseThemeService.saveTheme...')
          const result = await supabaseThemeService.saveTheme(currentTheme, adminUserId)
          
          if (result.success) {
            console.log('✅ Theme saved to Supabase successfully')
            console.log('📅 Save timestamp:', result.timestamp)
            
            // Only sync to localStorage after successful Supabase save
            localStorage.setItem('retro-theme', JSON.stringify(currentTheme))
            setSavedTheme(currentTheme)
            setHasUnsavedChanges(false)
            
            // Verify the save by loading from Supabase
              try {
              const verify = await supabaseThemeService.loadTheme()
                if (verify.success && verify.theme) {
                  const matches = JSON.stringify(verify.theme.colors) === JSON.stringify(currentTheme.colors)
                console.log('🧪 Storage verification (after-save)', {
                    savedBackground: currentTheme.colors.background,
                    loadedBackground: verify.theme.colors.background,
                  colorsMatch: matches,
                  savedAurora: currentTheme.auroraBackground,
                  loadedAurora: verify.theme.auroraBackground,
                  savedGradient: currentTheme.gradientBackground,
                  loadedGradient: verify.theme.gradientBackground
                })
                
                if (!matches) {
                  console.warn('⚠️ Theme verification failed - colors do not match!')
                }
              } else {
                console.warn('⚠️ Could not verify theme save - load failed')
                }
            } catch (verifyError) {
              console.warn('⚠️ Theme verification error:', verifyError)
            }
            
            return
          } else {
            console.error('❌ Supabase save failed:', result.error)
            console.error('❌ Error details:', {
              error: result.error,
              timestamp: result.timestamp
            })
            
            // DO NOT save to localStorage if Supabase save fails
            // This ensures user knows there's a problem
            console.error('❌ NOT saving to localStorage - Supabase save failed')
            
            // Show user-friendly error
            alert(`خطا در ذخیره تم در دیتابیس: ${result.error}\n\nلطفا دوباره تلاش کنید یا با پشتیبانی تماس بگیرید.`)
            
            // Don't mark as saved
            return
          }
        } catch (error: any) {
          console.error('❌ Failed to save theme to Supabase:', error)
          console.error('❌ Error stack:', error?.stack)
          console.error('❌ Error details:', {
            message: error?.message,
            name: error?.name,
            cause: error?.cause
          })
          
          // DO NOT save to localStorage if Supabase save fails
          console.error('❌ NOT saving to localStorage - Supabase save exception')
          
          // Show user-friendly error
          alert(`خطا در ذخیره تم: ${error?.message || 'خطای ناشناخته'}\n\nلطفا دوباره تلاش کنید یا با پشتیبانی تماس بگیرید.`)
          
          // Don't mark as saved
          return
        }
      } else {
        // No Supabase configured - use localStorage only
        console.warn('⚠️ Supabase not configured - using localStorage only')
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
    selectedPresetId,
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
