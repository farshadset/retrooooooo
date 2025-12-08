'use client'

// Disable static generation for this page
export const dynamic = 'force-dynamic'

import React, { useState, useMemo, useRef, useEffect } from 'react'
import CategoryNav from '@/components/menu/category-nav'
import { MenuCard } from '@/components/menu/menu-card'
import { AdminLogin } from '@/components/admin/admin-login'

import { TemplateRenderer } from '@/components/menu/template-renderer'

import { DessertsHorizontal } from '@/components/menu/desserts-horizontal'
import { menuData } from '@/data/menu-data'
import { useScrollSync } from '@/hooks/useScrollSync'
import { useTheme } from '@/contexts/ThemeContext'
import { useMenuData } from '@/contexts/MenuDataContext'

import { Category, MenuItem, TemplateType, NavbarStyle, DessertsSectionConfig } from '@/types/menu'
import PulsatingLoader from '@/components/ui/pulsating-loader'


export default function HomePage() {
  const { currentTheme } = useTheme()
  const [fontLoaded, setFontLoaded] = useState(false)
  const [isMounted, setIsMounted] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  
  // Prevent hydration mismatch by only rendering header content after mount
  // Also ensure hydration is complete before allowing interactions
  useEffect(() => {
    // Use requestAnimationFrame to ensure DOM is ready
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsMounted(true)
        // Force a re-render to ensure all event handlers are attached
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('resize'))
        }
      })
    })
  }, [])
  
  // Apply header background color directly to ensure it's visible
  useEffect(() => {
    // Use requestAnimationFrame to ensure CSS variables are set
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (headerRef.current) {
          const header = headerRef.current
          const hasDynamicBackground = currentTheme.auroraBackground === true || 
                                       currentTheme.gradientBackground === true || 
                                       currentTheme.spectrumBackground === true || 
                                       !!currentTheme.backgroundImageUrl
          
          if (currentTheme.header.showBackground) {
            const primaryColor = getComputedStyle(document.documentElement).getPropertyValue('--md-primary').trim()
            if (primaryColor) {
              header.style.setProperty('background-color', hasDynamicBackground 
                ? `hsl(${primaryColor} / 0.9)` 
                : `hsl(${primaryColor})`, 
                'important')
            }
          } else {
            const surfaceColor = getComputedStyle(document.documentElement).getPropertyValue('--md-surface').trim()
            if (surfaceColor) {
              header.style.setProperty('background-color', hasDynamicBackground 
                ? `hsl(${surfaceColor} / 0.9)` 
                : `hsl(${surfaceColor})`, 
                'important')
            }
          }
          
          if (hasDynamicBackground) {
            header.style.setProperty('backdrop-filter', 'blur(12px)', 'important')
          } else {
            header.style.removeProperty('backdrop-filter')
          }
        }
      })
    })
  }, [currentTheme])

  // Load custom font if available
  useEffect(() => {
    if (currentTheme.header.customFontUrl && currentTheme.header.customFontName) {
      setFontLoaded(false)
      
      // Use a unique ID based on font name to avoid conflicts
      const fontId = `custom-header-font-${currentTheme.header.customFontName.replace(/\s+/g, '-')}`
      let existingStyle = document.getElementById(fontId) as HTMLStyleElement
        
        // Determine font format from URL
        const url = currentTheme.header.customFontUrl
        let format = 'truetype'
        if (url.includes('.woff2')) format = 'woff2'
        else if (url.includes('.woff')) format = 'woff'
        else if (url.includes('.otf')) format = 'opentype'
        
      // Escape font name for CSS (in case it has special characters)
      const escapedFontName = currentTheme.header.customFontName.replace(/'/g, "\\'")
      
      const fontFaceRule = `
          @font-face {
          font-family: '${escapedFontName}';
            src: url('${url}') format('${format}');
            font-weight: normal;
            font-style: normal;
            font-display: swap;
          }
        `
      
      if (existingStyle) {
        // Update existing style tag with new URL
        existingStyle.textContent = fontFaceRule
      } else {
        // Create and inject @font-face rule
        const style = document.createElement('style')
        style.id = fontId
        style.textContent = fontFaceRule
        document.head.appendChild(style)
      }
      
      // Force font reload using FontFace API
      const fontFamilyName = currentTheme.header.customFontName
      
      // Remove old font if exists
      try {
        const existingFonts = Array.from(document.fonts.values())
        existingFonts.forEach(font => {
          if (font.family === fontFamilyName) {
            document.fonts.delete(font)
          }
        })
      } catch (e) {
        // Ignore errors
      }
      
      const font = new FontFace(fontFamilyName, `url(${url})`)
      
      font.load().then((loadedFont) => {
        document.fonts.add(loadedFont)
        console.log('✅ Font loaded successfully:', fontFamilyName)
        setFontLoaded(true)
        
        // Force a re-render by updating DOM directly as fallback
        // Use requestAnimationFrame to ensure DOM is ready
        requestAnimationFrame(() => {
          // Wait for next frame to ensure font is fully loaded
          requestAnimationFrame(() => {
            const headerElements = document.querySelectorAll('h1.md-display-small.mobile-headline, h1.md-display-small')
            headerElements.forEach((el) => {
              if (el instanceof HTMLElement && currentTheme.header.customFontName) {
                const fontFamily = `'${currentTheme.header.customFontName}', ${currentTheme.typography.headerTitleFontFamily}`
                // Remove existing font-family style first
                el.style.removeProperty('font-family')
                // Then set new font-family with important flag
                el.style.setProperty('font-family', fontFamily, 'important')
                // Force browser to recognize the font change
                el.style.fontFamily = fontFamily
              }
            })
          })
        })
      }).catch((error) => {
        console.error('❌ Font loading error:', error, fontFamilyName, url)
        setFontLoaded(false)
      })
      
      // Cleanup function
      return () => {
        // Don't remove on cleanup, keep font loaded for performance
      }
    } else {
      setFontLoaded(false)
      // Remove all custom header fonts if no custom font is set
      const existingFonts = document.querySelectorAll('style[id^="custom-header-font-"]')
      // Keep fonts loaded for performance, only remove if explicitly needed
    }
  }, [currentTheme.header.customFontUrl, currentTheme.header.customFontName, currentTheme.typography.headerTitleFontFamily])

  // Ensure header title color and font size persist (apply with !important to override theme classes)
  useEffect(() => {
    requestAnimationFrame(() => {
      const scope = headerRef.current || document
      const headerElements = scope.querySelectorAll('h1.md-display-small.mobile-headline, h1.md-display-small')
      headerElements.forEach((el) => {
        if (el instanceof HTMLElement) {
          // Force text content to current theme title to avoid stale SSR text
          try {
            if (typeof currentTheme.header.title === 'string') {
              el.textContent = currentTheme.header.title
            }
          } catch {}
          // Apply color with highest priority
          if (currentTheme.header.titleColor) {
            el.style.setProperty('color', `hsl(${currentTheme.header.titleColor})`, 'important')
          } else {
            el.style.removeProperty('color')
          }
          // Apply font size with highest priority
          if (currentTheme.header.fontSize) {
            el.style.setProperty('font-size', currentTheme.header.fontSize, 'important')
          } else {
            el.style.removeProperty('font-size')
          }
        }
      })
    })
  }, [currentTheme.header.titleColor, currentTheme.header.fontSize, currentTheme.header.type])

  // Menu data management
  const {
    menuItems,
    categories,
    selectedTemplate,
    navbarStyle,
    dessertsConfig,
    categoryDiscounts,
    hasUnsavedChanges,
    isLoading: isMenuLoading,
    isAdmin,
    setIsAdmin,
    updateMenuItems,
    updateCategories,
    updateNavbarStyle,
    updateTemplate,
    updateDessertsConfig,
    confirmChanges,
    cancelChanges
  } = useMenuData()

  // Ref and state for measuring desserts section height
  const dessertsSectionRef = useRef<HTMLElement>(null)
  const [dessertsSectionHeight, setDessertsSectionHeight] = useState(0)

  // Get category IDs for scroll sync (excluding desserts - they have their own horizontal section)
  const categoryIds = useMemo(() => 
    categories.filter(cat => cat.id !== 'desserts').map(cat => cat.id), 
    [categories]
  )

  // Measure desserts section height when it changes
  useEffect(() => {
    if (dessertsSectionRef.current && dessertsConfig.isVisible) {
      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const height = entry.contentRect.height
          setDessertsSectionHeight(height)
          // Debug logging (only in development)
          if (process.env.NODE_ENV === 'development') {
            console.log('Desserts section height measured:', height)
          }
        }
      })
      
      resizeObserver.observe(dessertsSectionRef.current)
      
      return () => resizeObserver.disconnect()
    } else {
      setDessertsSectionHeight(0)
      // Debug logging (only in development)
      if (process.env.NODE_ENV === 'development') {
        console.log('Desserts section hidden, height set to 0')
      }
    }
  }, [dessertsConfig.isVisible])

  // Reset template to original when user is not admin
  useEffect(() => {
    if (!isAdmin) {
      // Load the original template from localStorage when user is not admin
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('retro-menu-data')
        if (saved) {
          try {
            const parsedData = JSON.parse(saved)
            if (parsedData.selectedTemplate && parsedData.selectedTemplate !== selectedTemplate) {
              updateTemplate(parsedData.selectedTemplate)
            }
          } catch (error) {
            console.error('Error loading saved template:', error)
          }
        }
      }
    }
  }, [isAdmin, selectedTemplate, updateTemplate])

  // Use scroll synchronization hook with improved settings
  const { activeCategory, setActiveCategory, disableScrollSpy } = useScrollSync({
    categories: categoryIds,
    offset: typeof window !== 'undefined' && window.innerWidth >= 768 ? 50 : 120, // کمتر برای دسکتاپ
    threshold: 0.3, // Balanced threshold for responsiveness
    dessertsSectionHeight: dessertsSectionHeight
  })

  // Group items by category for display (excluding desserts - they have their own horizontal section)
  const groupedItems = useMemo(() => {
    const grouped: { category: Category; items: MenuItem[] }[] = []
    
    categories.forEach(category => {
      // Skip desserts category - it has its own horizontal section
      if (category.id === 'desserts') {
        return
      }
      
      const categoryItems = menuItems.filter(item => item.category === category.id)
      if (categoryItems.length > 0) {
        grouped.push({ category, items: categoryItems })
      }
    })
    
    return grouped
  }, [menuItems, categories])



  const handleAdminLogin = (isAdmin: boolean) => {
    setIsAdmin(isAdmin)
    if (isAdmin) {
      // Store original values when admin logs in
      confirmChanges()
    }
  }

  const handleAdminLogout = () => {
    setIsAdmin(false)
  }

  const handleUpdateMenuItem = (id: number, newTitle: string, newDescription: string, newImage: string) => {
    const updatedItems = menuItems.map(item => 
      item.id === id ? { ...item, title: newTitle, description: newDescription, image: newImage } : item
    )
    updateMenuItems(updatedItems)
  }

  const handleEditMenuItem = (updatedItem: MenuItem) => {
    const updatedItems = menuItems.map(item => 
      item.id === updatedItem.id ? updatedItem : item
    )
    updateMenuItems(updatedItems)
  }

  const handleUpdateCategories = (updatedCategories: Category[]) => {
    updateCategories(updatedCategories)
  }

  const handleUpdateItems = (updatedItems: MenuItem[]) => {
    updateMenuItems(updatedItems)
  }

  const handleNavbarStyleChange = (style: NavbarStyle) => {
    updateNavbarStyle(style)
  }

  const handleTemplateChange = (template: TemplateType) => {
    updateTemplate(template)
  }

  const handleDessertsConfigChange = (config: DessertsSectionConfig) => {
    updateDessertsConfig(config)
  }

  const hasDynamicBackground = currentTheme.auroraBackground === true || 
                               currentTheme.gradientBackground === true || 
                               currentTheme.spectrumBackground === true || 
                               !!currentTheme.backgroundImageUrl

  // Ensure all containers are transparent when dynamic backgrounds are active
  useEffect(() => {
    if (!hasDynamicBackground) return
    
    const applyTransparentBackgrounds = () => {
      // Force transparent background on all main containers
      const containers = [
        document.querySelector('.mobile-portrait'),
        document.querySelector('.content-section'),
        document.body,
        document.documentElement,
      ]
      
      containers.forEach(container => {
        if (container instanceof HTMLElement) {
          container.style.setProperty('background', 'transparent', 'important')
          container.style.setProperty('background-color', 'transparent', 'important')
        }
      })
    }
    
    // Apply immediately
    applyTransparentBackgrounds()
    
    // Apply on DOMContentLoaded
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', applyTransparentBackgrounds)
    }
    
    // Apply on load
    window.addEventListener('load', applyTransparentBackgrounds)
    
    // Use MutationObserver to watch for style changes
    const observer = new MutationObserver(() => {
      applyTransparentBackgrounds()
    })
    
    // Observe body and html for style changes
    if (document.body) {
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ['style', 'class'],
        subtree: true,
      })
    }
    
    if (document.documentElement) {
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['style', 'class'],
      })
    }
    
    return () => {
      observer.disconnect()
      document.removeEventListener('DOMContentLoaded', applyTransparentBackgrounds)
      window.removeEventListener('load', applyTransparentBackgrounds)
    }
  }, [hasDynamicBackground])

  // Show loading state while menu data is being loaded from Supabase
  // This prevents flash of wrong/default content
  if (isMenuLoading) {
    return (
      <div 
        className="min-h-screen flex items-center justify-center"
        suppressHydrationWarning
        style={{ background: 'transparent', backgroundColor: 'transparent' }}
      >
        <PulsatingLoader />
      </div>
    )
  }

  return (
    <div 
      ref={(el) => {
        if (el && hasDynamicBackground) {
          el.style.setProperty('background', 'transparent', 'important')
          el.style.setProperty('background-color', 'transparent', 'important')
        }
        // Ensure element is interactive and scrollable
        if (el) {
          el.style.setProperty('overflow-x', 'hidden', 'important')
          el.style.setProperty('overflow-y', 'auto', 'important')
          el.style.setProperty('pointer-events', 'auto', 'important')
          el.style.setProperty('touch-action', 'pan-y', 'important')
        }
      }}
      className="min-h-screen mobile-portrait"
      suppressHydrationWarning
      style={hasDynamicBackground ? { background: 'transparent', backgroundColor: 'transparent' } : undefined}
    >
      {/* Header - Material Design 3 optimized */}
      <header 
        ref={headerRef}
        suppressHydrationWarning
        className={`${currentTheme.header.showBackground ? 'md-primary' : 'md-surface'} safe-area-top ${(currentTheme.auroraBackground || currentTheme.gradientBackground || currentTheme.spectrumBackground || currentTheme.backgroundImageUrl) ? 'relative z-10 halloween-header-transparent' : ''}`}
      >
        <div className="mobile-container py-md-lg">
          <div className="flex justify-between items-center relative">
            {/* Admin Login - Top Left */}
            <div className="md-touch-target flex-shrink-0">
              <AdminLogin
                onLogin={handleAdminLogin}
                isLoggedIn={isAdmin}
                onLogout={handleAdminLogout}
                onUpdateMenuItem={handleUpdateMenuItem}
                onUpdateCategories={handleUpdateCategories}
                onUpdateItems={handleUpdateItems}
                onNavbarStyleChange={handleNavbarStyleChange}
                onTemplateChange={handleTemplateChange}
                onDessertsConfigChange={handleDessertsConfigChange}
              />
            </div>
            
            {/* Main Title/Logo - Center - Material Design 3 Typography */}
            <div className="mobile-header-center">
              {!isMounted ? (
                // Render default during SSR to prevent hydration mismatch
                <h1 
                  className="md-display-small mobile-headline" 
                  suppressHydrationWarning
                  style={{ 
                    fontFamily: currentTheme.typography.headerTitleFontFamily,
                    fontFeatureSettings: '"liga" 1, "calt" 1',
                    color: currentTheme.header.titleColor 
                      ? `hsl(${currentTheme.header.titleColor})`
                      : undefined,
                    textAlign: 'center',
                    width: '100%'
                  } as React.CSSProperties & Record<string, string>}
                >
                  {currentTheme.header.title}
                </h1>
              ) : (
                <>
                  {currentTheme.header.type === 'text' && (
                    <h1 
                      className="md-display-small mobile-headline" 
                      suppressHydrationWarning
                      style={{ 
                        fontFamily: currentTheme.header.customFontName
                          ? `'${currentTheme.header.customFontName}', ${currentTheme.typography.headerTitleFontFamily}`
                            : currentTheme.typography.headerTitleFontFamily,
                        fontFeatureSettings: '"liga" 1, "calt" 1',
                        color: currentTheme.header.titleColor 
                          ? `hsl(${currentTheme.header.titleColor})`
                          : undefined,
                        textAlign: 'center',
                        width: '100%'
                      } as React.CSSProperties & Record<string, string>}
                    >
                      {currentTheme.header.title}
                    </h1>
                  )}
                  {currentTheme.header.type === 'logo' && (
                    <div className="flex justify-center">
                      <img 
                        src={currentTheme.header.logoUrl || '/api/placeholder/200/80/cccccc/666666?text=RETRO'} 
                        alt="لوگو" 
                        className="h-12 sm:h-16 md:h-20 w-auto"
                      />
                    </div>
                  )}
                  {currentTheme.header.type === 'textAndLogo' && (
                    <div 
                      className="space-y-2 sm:space-y-md-md"
                      style={{
                        whiteSpace: 'normal',
                        overflow: 'visible',
                        textOverflow: 'unset',
                        textAlign: 'center',
                        width: '100%'
                      }}
                    >
                      <div className="flex justify-center">
                        <img 
                          src={currentTheme.header.logoUrl || '/api/placeholder/200/80/cccccc/666666?text=RETRO'} 
                          alt="لوگو" 
                          className="h-10 sm:h-16 md:h-20 w-auto"
                        />
                      </div>
                      <h1 
                        className="md-display-small mobile-headline text-sm sm:text-base text-center" 
                        suppressHydrationWarning
                        style={{ 
                          fontFamily: currentTheme.header.customFontName
                            ? `'${currentTheme.header.customFontName}', ${currentTheme.typography.headerTitleFontFamily}`
                              : currentTheme.typography.headerTitleFontFamily,
                          color: currentTheme.header.titleColor 
                            ? `hsl(${currentTheme.header.titleColor})`
                            : undefined,
                          whiteSpace: 'normal',
                          overflow: 'visible',
                          textOverflow: 'unset'
                        } as React.CSSProperties}
                      >
                        {currentTheme.header.title}
                      </h1>
                    </div>
                  )}
                </>
              )}
            </div>
            
            <div className="flex-shrink-0 w-12 sm:w-16 md:w-24"></div>
          </div>
        </div>
      </header>



      {/* Category Navigation */}
      <CategoryNav
        categories={categories.filter(cat => cat.id !== 'desserts')}
        selectedCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        navbarStyle={navbarStyle}
        onDisableScrollSpy={disableScrollSpy}
      />

      {/* Desserts Horizontal Section - بالای بخش نوشیدنی بر پایه اسپرسو */}
      {dessertsConfig.isVisible && (
        <DessertsHorizontal 
          ref={dessertsSectionRef}
          config={dessertsConfig}
          items={menuItems}
        />
      )}





      {/* Menu Content - Material Design 3 optimized for mobile */}
      <main 
        ref={(el) => {
          if (el && hasDynamicBackground) {
            el.style.setProperty('background', 'transparent', 'important')
            el.style.setProperty('background-color', 'transparent', 'important')
          }
          // Ensure main content is interactive and scrollable
          if (el) {
            el.style.setProperty('overflow-x', 'hidden', 'important')
            el.style.setProperty('overflow-y', 'auto', 'important')
            el.style.setProperty('pointer-events', 'auto', 'important')
            el.style.setProperty('touch-action', 'pan-y', 'important')
            el.style.setProperty('position', 'relative', 'important')
            el.style.setProperty('z-index', '10', 'important')
          }
        }}
        className="content-section mobile-scroll-container relative z-10"
        suppressHydrationWarning
        style={hasDynamicBackground ? { background: 'transparent', backgroundColor: 'transparent' } : undefined}
      >
        <div className="mobile-container relative">
          <div className="max-w-5xl mx-auto">
            <div className="flex flex-col space-y-md-2xl">
              {groupedItems.map(({ category, items }) => (
                <div key={category.id} id={`category-${category.id}`} data-category={category.id} className="category-section">
                  {/* Category Header - Material Design 3 Typography */}
                  <div className="mb-8 sm:mb-12 text-center">
                    <h2 className="md-headline-medium mobile-headline font-headline" style={{ color: 'hsl(var(--item-title-color))' }}>
                      {category.name}
                    </h2>
                  </div>
                  
                  {/* Menu Items - Mobile-optimized layouts */}
                  {selectedTemplate === 'square' ? (
                    // Square template - Mobile: 2 columns, Tablet: 3 columns, Desktop: 4 columns
                    <div className="grid grid-cols-2 tablet:grid-cols-3 desktop:grid-cols-4 gap-md-md">
                      {items.map((item, index) => (
                        <div
                          key={item.id}
                          className="animate-md-scale-in flex justify-center"
                          style={{ animationDelay: `${index * 100}ms` }}
                        >
                          <TemplateRenderer
                            template={selectedTemplate}
                            item={item}
                            isAdmin={false}
                            onEditItem={null}
                            categoryDiscounts={categoryDiscounts}
                          />
                        </div>
                      ))}
                    </div>
                  ) : selectedTemplate === 'special' ? (
                    // Special template - Single column with extra spacing for image overflow
                    <div className="flex flex-col space-y-12 sm:space-y-16">
                      {items.map((item, index) => (
                        <div
                          key={item.id}
                          className="animate-md-slide-in"
                          style={{ animationDelay: `${index * 100}ms` }}
                        >
                          <TemplateRenderer
                            template={selectedTemplate}
                            item={item}
                            isAdmin={false}
                            onEditItem={null}
                            categoryDiscounts={categoryDiscounts}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    // Default template - Single column for mobile
                    <div className="flex flex-col space-y-md-xl">
                      {items.map((item, index) => (
                        <div
                          key={item.id}
                          className="animate-md-slide-in mobile-card"
                          style={{ animationDelay: `${index * 100}ms` }}
                        >
                          <TemplateRenderer
                            template={selectedTemplate}
                            item={item}
                            isAdmin={false}
                            onEditItem={null}
                            categoryDiscounts={categoryDiscounts}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Footer - Material Design 3 optimized */}
      <footer className={`md-surface-container safe-area-bottom ${(currentTheme.auroraBackground || currentTheme.gradientBackground || currentTheme.spectrumBackground || currentTheme.backgroundImageUrl) ? 'relative z-10' : ''}`}>
        <div className="mobile-container py-md-lg text-center">
          <p className="md-title-medium mobile-title text-md-on-surface mb-md-sm">کافه RETRO</p>
          <p className="md-body-medium mobile-body text-md-on-surface-variant">
            تجربه‌ای از ترکیب سنت و نوآوری
          </p>
        </div>
      </footer>
    </div>
  )
}
