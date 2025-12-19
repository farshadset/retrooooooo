'use client'

import React, { useCallback, useRef, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Category, NavbarStyle } from '@/types/menu'
import { cn } from '@/lib/utils'
import { useIOSDetection } from '@/hooks/useIOSDetection'
import { useTheme } from '@/contexts/ThemeContext'
import { 
  Coffee,
  Pizza,
  Utensils,
  Cake,
  GlassWater,
  Sandwich,
  Salad,
  Sun,
  Star,
  Gift,
  Flame,
  Heart,
  IceCream,
  Fish,
  Beef,
  Grape
} from 'lucide-react'

// Icon mapping for categories - size based on navbar style
const getCategoryIcons = (iconSize: number): Record<string, React.ReactNode> => ({
  'coffee': <Coffee size={iconSize} />,
  'tea': <Coffee size={iconSize} />,
  'pizza': <Pizza size={iconSize} />,
  'burger': <Utensils size={iconSize} />,
  'dessert': <Cake size={iconSize} />,
  'cold-drinks': <GlassWater size={iconSize} />,
  'sandwich': <Sandwich size={iconSize} />,
  'salad': <Salad size={iconSize} />,
  'breakfast': <Sun size={iconSize} />,
  'special': <Star size={iconSize} />,
  'offers': <Gift size={iconSize} />,
  'hot': <Flame size={iconSize} />,
  'favorite': <Heart size={iconSize} />,
  'ice-cream': <IceCream size={iconSize} />,
  'seafood': <Fish size={iconSize} />,
  'meat': <Beef size={iconSize} />,
  'juice': <Grape size={iconSize} />
})

interface CategoryNavProps {
  categories: Category[]
  selectedCategory: string
  onCategoryChange: (categoryId: string) => void
  navbarStyle?: NavbarStyle
  onDisableScrollSpy?: () => void
}

export default function CategoryNav({ categories, selectedCategory, onCategoryChange, navbarStyle = 'icon-with-text', onDisableScrollSpy }: CategoryNavProps) {
  const { currentTheme } = useTheme()
  const navRef = useRef<HTMLDivElement>(null)
  const navElementRef = useRef<HTMLElement>(null)
  const [isScrolled, setIsScrolled] = useState(false)
  
  // Use refs for drag state to avoid re-renders (causes choppy scrolling)
  const isDraggingRef = useRef(false)
  const startXRef = useRef(0)
  const startYRef = useRef(0)
  const scrollLeftRef = useRef(0)
  const isHorizontalDragRef = useRef(false)
  
  // Touch interaction states for mobile
  const [touchedButton, setTouchedButton] = useState<string | null>(null)
  const [touchStartTime, setTouchStartTime] = useState(0)
  
  // For gradient background, use dynamic text color like spectrum (based on primary color lightness)
  // Calculate primary color lightness (same logic as spectrum)
  const primaryParts = currentTheme.colors.primary.split(' ')
  const primaryLightnessRaw = primaryParts[2] || '50%'
  const primaryLightnessValue = parseFloat(String(primaryLightnessRaw).replace('%', ''))
  const isPrimaryLight = primaryLightnessValue > 50
  
  // Calculate background lightness for non-active items
  const bgParts = currentTheme.colors.background.split(' ')
  const lightnessRaw = bgParts[2] || '50%'
  const lightnessValue = parseFloat(String(lightnessRaw).replace('%', ''))
  const isDarkBackground = lightnessValue < 50
  
  // Use default text colors based on background lightness
  const textColorClass = isDarkBackground ? 'text-white' : 'text-[#080702]'
  const textColorActiveClass = isPrimaryLight ? 'text-[#080702]' : 'text-white'
  
  // iOS detection and configuration
  const iosConfig = useIOSDetection()

  // Scroll spy functionality is now handled by useScrollSync hook in the parent component
  // This component only handles click navigation and visual feedback

  // Center active nav item functionality
  const scrollActiveItemIntoView = useCallback((activeCategoryId: string) => {
    if (!navRef.current) return

    const activeButton = navRef.current.querySelector(`[data-category="${activeCategoryId}"]`) as HTMLElement
    if (!activeButton) return

    const navContainer = navRef.current
    const containerRect = navContainer.getBoundingClientRect()
    const buttonRect = activeButton.getBoundingClientRect()
    
    // Calculate the center position
    const containerCenter = containerRect.left + containerRect.width / 2
    const buttonCenter = buttonRect.left + buttonRect.width / 2
    
    // Calculate scroll distance to center the button
    const scrollDistance = buttonCenter - containerCenter
    
    // Dynamic tolerance based on screen width for better mobile experience
    const tolerance = Math.max(30, window.innerWidth * 0.1) // 10% of screen width, min 30px
    if (Math.abs(scrollDistance) > tolerance) {
      // Smooth scroll to center the active item
      navContainer.scrollBy({
        left: scrollDistance,
        behavior: 'smooth'
      })

      // Debug logging (only in development)
      if (process.env.NODE_ENV === 'development') {
        console.log('Centering active nav item:', {
          activeCategoryId,
          scrollDistance,
          containerCenter,
          buttonCenter,
          tolerance
        })
      }
    }
  }, [])

  // Effect to center active item when selectedCategory changes
  useEffect(() => {
    if (selectedCategory) {
      // Small delay to ensure the DOM is updated
      const timeoutId = setTimeout(() => {
        scrollActiveItemIntoView(selectedCategory)
      }, 150) // افزایش delay برای موبایل

      return () => clearTimeout(timeoutId)
    }
  }, [selectedCategory, scrollActiveItemIntoView])

  // Additional effect for initial load to center the first active item
  useEffect(() => {
    if (selectedCategory && navRef.current) {
      // Wait for the component to be fully rendered
      const timeoutId = setTimeout(() => {
        scrollActiveItemIntoView(selectedCategory)
      }, 300)

      return () => clearTimeout(timeoutId)
    }
  }, [selectedCategory, scrollActiveItemIntoView])

  // Desktop scroll detection for sticky navbar behavior
  useEffect(() => {
    // Only apply to desktop (≥768px)
    const isDesktop = () => window.innerWidth >= 768
    
    if (!isDesktop() || !navElementRef.current) return

    const handleScroll = () => {
      if (!isDesktop()) return
      
      const scrollY = window.scrollY || window.pageYOffset
      const header = document.querySelector('header') as HTMLElement
      
      if (!header || !navElementRef.current) return

      // Calculate header height
      const headerHeight = header.offsetHeight
      const threshold = headerHeight - 10 // Small threshold to prevent flickering
      
      // If scrolled past header, make navbar fixed at top
      if (scrollY > threshold) {
        if (!isScrolled) {
          setIsScrolled(true)
        }
        // Apply fixed positioning to stick to viewport top
        navElementRef.current.style.position = 'fixed'
        navElementRef.current.style.top = '0'
        navElementRef.current.style.left = '0'
        navElementRef.current.style.right = '0'
        navElementRef.current.style.width = '100%'
        navElementRef.current.style.zIndex = '9999'
      } else {
        // At top, return to normal flow position (after header)
        if (isScrolled) {
          setIsScrolled(false)
        }
        // Use relative positioning to keep it in normal flow (after header)
        navElementRef.current.style.position = 'relative'
        navElementRef.current.style.top = ''
        navElementRef.current.style.left = ''
        navElementRef.current.style.right = ''
        navElementRef.current.style.width = ''
        navElementRef.current.style.zIndex = ''
      }
    }

    // Initial check
    handleScroll()

    // Listen to scroll events
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [isScrolled])

  // Mobile-optimized scroll function with combined approach
  const performSmoothScroll = useCallback((targetPosition: number, categoryId: string) => {
    // Check if it's mobile device
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || 
                    window.innerWidth <= 768 || 
                    'ontouchstart' in window
    
    console.log('Mobile Detection:', { 
      isMobile, 
      userAgent: navigator.userAgent, 
      innerWidth: window.innerWidth,
      categoryId,
      targetPosition
    })
    
    if (isMobile) {
      // Combined approach: CSS fallback + JavaScript precision
      const categorySection = document.getElementById(`category-${categoryId}`)
      if (categorySection) {
        // First try CSS scroll-padding (simple approach)
        const hasScrollPadding = getComputedStyle(document.documentElement).scrollPaddingTop !== 'auto'
        
        if (hasScrollPadding && !iosConfig.isIOS) {
          // Use CSS scroll-padding for simple cases
          console.log('Using CSS scroll-padding approach')
          categorySection.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'start',
            inline: 'nearest'
          })
        } else {
          // Use JavaScript for precise control (iOS or complex cases)
          console.log('Using JavaScript precise approach')
          const navbarHeight = navRef.current?.offsetHeight || 0
          const safeAreaTop = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top') || '0')
          const totalOffset = navbarHeight + safeAreaTop + 20 // 20px extra margin
          
          const sectionTop = categorySection.offsetTop
          const finalScrollPosition = Math.max(0, sectionTop - totalOffset)
          
          console.log('Mobile Scroll Calculation:', {
            sectionTop,
            navbarHeight,
            safeAreaTop,
            totalOffset,
            finalScrollPosition
          })
          
          // Use smooth scroll with proper position
          window.scrollTo({
            top: finalScrollPosition,
            behavior: 'smooth'
          })
        }
        
        // Fallback for devices that don't support smooth scrolling
        if (!hasScrollPadding || iosConfig.isIOS) {
          setTimeout(() => {
            const currentScrollY = window.scrollY
            const expectedPosition = categorySection.offsetTop - (navRef.current?.offsetHeight || 0) - 20
            if (Math.abs(currentScrollY - expectedPosition) > 50) {
              console.log('Using manual animation fallback')
              // Manual animation fallback
              const startPosition = window.pageYOffset
              const distance = expectedPosition - startPosition
              const duration = 600
              let start: number | null = null
              
              const easeInOutQuad = (t: number, b: number, c: number, d: number): number => {
                t /= d / 2
                if (t < 1) return c / 2 * t * t + b
                t--
                return -c / 2 * (t * (t - 2) - 1) + b
              }
              
              const animation = (currentTime: number) => {
                if (start === null) start = currentTime
                const timeElapsed = currentTime - start
                const run = easeInOutQuad(timeElapsed, startPosition, distance, duration)
                window.scrollTo(0, run)
                if (timeElapsed < duration) requestAnimationFrame(animation)
              }
              
              requestAnimationFrame(animation)
            }
          }, 100)
        }
      }
    } else {
      // For desktop, use scrollIntoView approach
      const categorySection = document.getElementById(`category-${categoryId}`)
      if (categorySection) {
        console.log('Desktop performSmoothScroll:', {
          categoryId,
          sectionTop: categorySection.offsetTop,
          targetPosition,
          currentScrollY: window.scrollY
        })
        
        // تنظیم scroll-padding موقت برای دسکتاپ
        const originalScrollPadding = document.documentElement.style.scrollPaddingTop
        document.documentElement.style.scrollPaddingTop = '50px'
        
        // استفاده از scrollIntoView برای scroll دقیق
        categorySection.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'start',
          inline: 'nearest'
        })
        
        // بازگرداندن تنظیمات اصلی
        setTimeout(() => {
          document.documentElement.style.scrollPaddingTop = originalScrollPadding
        }, 1000)
      } else {
        // Fallback to original method if section not found
        window.scrollTo({
          top: Math.max(0, targetPosition),
          behavior: 'smooth'
        })
      }
    }
  }, [])

  // Simplified click handler for category navigation
  const handleCategoryClick = useCallback((categoryId: string) => {
    // Disable scroll spy before navigation
    onDisableScrollSpy?.()
    
    const categorySection = document.getElementById(`category-${categoryId}`)
    if (categorySection) {
      // تشخیص دسکتاپ برای offset مناسب
      const isDesktop = window.innerWidth >= 768
      
      if (isDesktop) {
        // دسکتاپ: استفاده از scrollIntoView با تنظیمات دقیق
        console.log('Desktop Category Click:', {
          categoryId,
          categoryTop: categorySection.offsetTop,
          currentScrollY: window.scrollY
        })
        
        // تنظیم scroll-padding موقت برای دسکتاپ
        const originalScrollPadding = document.documentElement.style.scrollPaddingTop
        document.documentElement.style.scrollPaddingTop = '50px'
        
        // استفاده از scrollIntoView برای scroll دقیق
        categorySection.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'start',
          inline: 'nearest'
        })
        
        // بازگرداندن تنظیمات اصلی
        setTimeout(() => {
          document.documentElement.style.scrollPaddingTop = originalScrollPadding
        }, 1000)
        
        // در دسکتاپ، تغییر فوری category برای جلوگیری از flickering
        onCategoryChange(categoryId)
      } else {
        // موبایل: استفاده از روش قبلی
        const navHeight = navRef.current?.offsetHeight || 0
        const extraOffset = 20
        const scrollPosition = categorySection.offsetTop - navHeight - extraOffset
        
        console.log('Mobile Category Click:', {
          categoryId,
          categoryTop: categorySection.offsetTop,
          navHeight,
          extraOffset,
          calculatedScrollPosition: scrollPosition
        })
        
        performSmoothScroll(scrollPosition, categoryId)
        onCategoryChange(categoryId)
      }
    } else {
      // Fallback: فقط تغییر category
      onCategoryChange(categoryId)
    }
  }, [onCategoryChange, performSmoothScroll, onDisableScrollSpy])

  // Mouse drag-to-scroll functionality with direction detection
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!navRef.current) return
    
    isDraggingRef.current = true
    startXRef.current = e.pageX
    startYRef.current = e.pageY
    scrollLeftRef.current = navRef.current.scrollLeft
    isHorizontalDragRef.current = false
    navRef.current.style.cursor = 'grabbing'
  }, [])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDraggingRef.current || !navRef.current) return
    
    const deltaX = Math.abs(e.pageX - startXRef.current)
    const deltaY = Math.abs(e.pageY - startYRef.current)
    
    // Determine drag direction on first significant movement
    if (!isHorizontalDragRef.current && deltaX < 5 && deltaY < 5) {
      return // Wait for more movement to determine direction
    }
    
    // If horizontal movement is greater, treat as horizontal drag
    if (!isHorizontalDragRef.current && deltaX > deltaY) {
      isHorizontalDragRef.current = true
    }
    
    // Only prevent default and scroll if it's a horizontal drag
    if (isHorizontalDragRef.current) {
      e.preventDefault()
      e.stopPropagation()
      
      // Direct scroll update - 1:1 ratio for natural feel
      const walk = e.pageX - startXRef.current
      navRef.current.scrollLeft = scrollLeftRef.current - walk
    }
    // If vertical drag, allow default page scroll behavior
  }, [])

  const handleMouseUp = useCallback(() => {
    isDraggingRef.current = false
    isHorizontalDragRef.current = false
    if (navRef.current) {
      navRef.current.style.cursor = 'grab'
    }
  }, [])

  // Handle wheel events for horizontal scrolling with direction detection
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (!navRef.current) return
    
    // Detect scroll direction: check if horizontal scroll (deltaX) is greater than vertical (deltaY)
    // Also check if shift key is pressed (common way to scroll horizontally)
    const isHorizontalScroll = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey
    
    // Only handle horizontal scrolling - allow vertical scrolling to pass through
    if (isHorizontalScroll) {
      // Check if container can scroll horizontally
      const canScrollHorizontally = navRef.current.scrollWidth > navRef.current.clientWidth
      if (canScrollHorizontally) {
        e.preventDefault()
        e.stopPropagation()
        // Use deltaX if available (native horizontal scroll), otherwise use deltaY with shift
        const scrollAmount = e.deltaX !== 0 ? e.deltaX * 2 : e.deltaY * 2
        navRef.current.scrollLeft += scrollAmount
      }
    }
    // If vertical scroll, don't prevent default - allow page to scroll naturally
  }, [])

  const handleMouseLeave = useCallback(() => {
    isDraggingRef.current = false
    isHorizontalDragRef.current = false
    if (navRef.current) {
      navRef.current.style.cursor = 'grab'
    }
  }, [])

  // Touch event handlers for container drag scrolling with direction detection
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!navRef.current) return
    
    // Check if touch started on a button - if so, let button handle it
    const target = e.target as HTMLElement
    if (target.closest('button')) {
      return
    }
    
    isDraggingRef.current = true
    startXRef.current = e.touches[0].pageX
    startYRef.current = e.touches[0].pageY
    scrollLeftRef.current = navRef.current.scrollLeft
    isHorizontalDragRef.current = false
  }, [])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDraggingRef.current || !navRef.current) return
    
    const deltaX = Math.abs(e.touches[0].pageX - startXRef.current)
    const deltaY = Math.abs(e.touches[0].pageY - startYRef.current)
    
    // Determine drag direction on first significant movement
    if (!isHorizontalDragRef.current && deltaX < 5 && deltaY < 5) {
      return // Wait for more movement to determine direction
    }
    
    // If horizontal movement is greater, treat as horizontal drag
    if (!isHorizontalDragRef.current && deltaX > deltaY) {
      isHorizontalDragRef.current = true
    }
    
    // Only scroll if it's a horizontal drag
    if (isHorizontalDragRef.current) {
      // Direct scroll update - 1:1 ratio for natural feel
      const walk = e.touches[0].pageX - startXRef.current
      navRef.current.scrollLeft = scrollLeftRef.current - walk
    }
    // If vertical drag, allow default page scroll behavior
  }, [])

  const handleTouchEnd = useCallback(() => {
    isDraggingRef.current = false
    isHorizontalDragRef.current = false
  }, [])

  // Touch event handlers for button interaction
  const handleButtonTouchStart = useCallback((categoryId: string) => {
    setTouchedButton(categoryId)
    setTouchStartTime(Date.now())
  }, [])

  const handleButtonTouchEnd = useCallback((categoryId: string) => {
    const touchDuration = Date.now() - touchStartTime
    
    // Only trigger click if touch was brief (not a scroll)
    if (touchDuration < 200) {
      // Add visual feedback
      setTimeout(() => {
        setTouchedButton(null)
        handleCategoryClick(categoryId)
      }, 100)
    } else {
      setTouchedButton(null)
    }
  }, [touchStartTime, handleCategoryClick])

  const handleButtonTouchCancel = useCallback(() => {
    setTouchedButton(null)
  }, [])

  // Get category icon with appropriate size based on navbar style
  const getCategoryIcon = (iconKey: string) => {
    const iconSize = getIconSize()
    const icons = getCategoryIcons(iconSize)
    return icons[iconKey] || <Coffee size={iconSize} />
  }

  // Get icon size based on navbar style - Mobile optimized
  const getIconSize = () => {
    switch (navbarStyle) {
      case 'icon-only':
        return 20 // Smaller for mobile, larger for desktop
      case 'icon-with-text':
        return 18 // Medium size for combined view
      case 'text-only':
      default:
        return 16 // Default size (not used in text-only)
    }
  }

  // Render category content based on navbar style - Mobile optimized
  const renderCategoryContent = (category: Category) => {
    const isActive = selectedCategory === category.id
    
    switch (navbarStyle) {
      case 'text-only':
        return (
          <span className={`text-xs sm:text-sm md:text-base font-sans font-medium ${isActive ? textColorActiveClass : textColorClass}`}>
            {category.name}
          </span>
        )
      
      case 'icon-only':
        return (
          <div className="flex items-center justify-center">
            {getCategoryIcon(category.icon)}
          </div>
        )
      
      case 'icon-with-text':
      default:
        return (
          <div className="flex flex-col items-center space-y-1 sm:space-y-1.5 md:space-y-2">
            <div className="flex items-center justify-center">
              {getCategoryIcon(category.icon)}
            </div>
            <span className={`text-xs sm:text-sm md:text-sm font-sans font-medium text-center leading-tight ${isActive ? textColorActiveClass : textColorClass}`}>
              {category.name}
            </span>
          </div>
        )
    }
  }

  // Get dynamic sizing based on navbar style - Mobile optimized
  const getButtonClasses = () => {
    switch (navbarStyle) {
      case 'text-only':
        return "min-w-[70px] sm:min-w-[90px] md:min-w-[110px] px-2 sm:px-3 md:px-4 py-2 sm:py-2.5 md:py-3 h-auto"
      
      case 'icon-only':
        return "w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 p-1.5 sm:p-2"
      
      case 'icon-with-text':
      default:
        return "min-w-[75px] sm:min-w-[95px] md:min-w-[115px] px-2 sm:px-3 md:px-4 py-2 sm:py-3 md:py-4 h-auto"
    }
  }

  return (
    <nav 
      ref={navElementRef}
      className="sticky-nav sticky-nav-backdrop z-40 bg-background/90 backdrop-blur-md shadow-sm"
      style={{ transition: 'box-shadow 0.3s ease-in-out' }}
    >
      <div className="mobile-container">
        <div 
          ref={navRef}
          className="flex gap-2 sm:gap-3 md:gap-4 py-2 sm:py-3 md:py-4 overflow-x-auto no-scrollbar cursor-grab select-none"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          onWheel={handleWheel}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{ 
            scrollbarWidth: 'none', 
            msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch',
            willChange: 'scroll-position',
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden',
            touchAction: 'pan-x pan-y' // Allow both horizontal and vertical panning
          }}
        >
          {categories.map((category) => {
            const isActive = selectedCategory === category.id
            const isTouched = touchedButton === category.id
            return (
              <Button
                key={category.id}
                data-category={category.id}
                variant="ghost"
                size="sm"
                onClick={() => handleCategoryClick(category.id)}
                onTouchStart={() => handleButtonTouchStart(category.id)}
                onTouchEnd={() => handleButtonTouchEnd(category.id)}
                onTouchCancel={handleButtonTouchCancel}
                className={cn(
                  "flex-shrink-0",
                  getButtonClasses(),
                  "rounded-lg sm:rounded-xl border-2 transition-all duration-300 ease-in-out",
                  "bg-transparent backdrop-blur-md border-transparent",
                  // Default text color (non-active items)
                  !isActive && (isDarkBackground ? "text-white font-medium font-body" : "text-[#080702] font-medium font-body"),
                  // Active state text color - must come after default
                  isActive && (isPrimaryLight ? "text-[#080702] font-semibold" : "text-white font-semibold"),
                  "hover:bg-secondary/70 hover:border-secondary/50 hover:scale-105",
                  "active:scale-95",
                  // Touch feedback styles
                  isTouched && [
                    "bg-secondary/70 border-secondary/50 scale-105",
                    "shadow-[0_0_12px_2px_hsl(var(--primary)/0.2)]"
                  ],
                  // Active state styles - better contrast
                  isActive && [
                    isPrimaryLight ? "bg-primary text-[#080702]" : "bg-primary text-white",
                    "border-primary/20 shadow-[0_0_12px_2px_hsl(var(--primary)/0.4)]",
                    isPrimaryLight 
                      ? "hover:bg-primary hover:text-[#080702] hover:border-primary/20 hover:scale-100"
                      : "hover:bg-primary hover:text-white hover:border-primary/20 hover:scale-100",
                    "font-semibold" // اضافه کردن font weight برای contrast بهتر
                  ]
                )}
              >
                {renderCategoryContent(category)}
              </Button>
            )
          })}
        </div>
      </div>
    </nav>
  )
}