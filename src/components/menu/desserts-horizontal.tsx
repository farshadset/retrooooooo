'use client'

import React, { useRef, forwardRef, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Star, Sparkles, Flame, Gift, Heart, Cake, Cookie, Candy, Crown, Zap, Target, Ban, Percent, Coffee, Pizza, Utensils, GlassWater, Sandwich, Salad, Sun, IceCream, Fish, Beef, Grape } from 'lucide-react'
import { useTheme } from '@/contexts/ThemeContext'
import { useMenuData } from '@/contexts/MenuDataContext'
import { useSelectedCard } from '@/contexts/SelectedCardContext'
import { useIOSDetection } from '@/hooks/useIOSDetection'
import { DessertsSectionConfig, MenuItem } from '@/types/menu'

interface DessertsHorizontalProps {
  config?: DessertsSectionConfig
  items?: MenuItem[]
}

// Icon mapping for desserts section
const dessertsIconOptions = [
  { key: 'cake', icon: <Cake size={32} />, name: 'کیک' },
  { key: 'cookie', icon: <Cookie size={32} />, name: 'کلوچه' },
  { key: 'candy', icon: <Candy size={32} />, name: 'آبنبات' },
  { key: 'sparkles', icon: <Sparkles size={32} />, name: 'درخشش' },
  { key: 'crown', icon: <Crown size={32} />, name: 'تاج' },
  { key: 'zap', icon: <Zap size={32} />, name: 'برق' },
  { key: 'target', icon: <Target size={32} />, name: 'هدف' },
  { key: 'percent', icon: <Percent size={32} />, name: 'درصد' },
  { key: 'coffee', icon: <Coffee size={32} />, name: 'قهوه' },
  { key: 'pizza', icon: <Pizza size={32} />, name: 'پیتزا' },
  { key: 'burger', icon: <Utensils size={32} />, name: 'برگر' },
  { key: 'cold-drinks', icon: <GlassWater size={32} />, name: 'نوشیدنی سرد' },
  { key: 'sandwich', icon: <Sandwich size={32} />, name: 'ساندویچ' },
  { key: 'salad', icon: <Salad size={32} />, name: 'سالاد' },
  { key: 'breakfast', icon: <Sun size={32} />, name: 'صبحانه' },
  { key: 'special', icon: <Star size={32} />, name: 'ویژه' },
  { key: 'offers', icon: <Gift size={32} />, name: 'پیشنهادات' },
  { key: 'hot', icon: <Flame size={32} />, name: 'داغ' },
  { key: 'favorite', icon: <Heart size={32} />, name: 'محبوب' },
  { key: 'ice-cream', icon: <IceCream size={32} />, name: 'بستنی' },
  { key: 'seafood', icon: <Fish size={32} />, name: 'غذای دریایی' },
  { key: 'meat', icon: <Beef size={32} />, name: 'گوشت' },
  { key: 'juice', icon: <Grape size={32} />, name: 'آبمیوه' },
  { key: 'none', icon: <Ban size={32} />, name: 'بدون آیکن' }
]

// Function to get desserts icon
const getDessertsIcon = (iconKey: string) => {
  const option = dessertsIconOptions.find(opt => opt.key === iconKey)
  return option ? option.icon : <Cake size={32} />
}

export const DessertsHorizontal = forwardRef<HTMLElement, DessertsHorizontalProps>(({ 
  config = { isVisible: true, title: 'کیک و دسر', description: 'آیتم‌های خوشمزه برای انتخاب شما', order: 1 },
  items = []
}, ref) => {
  const { currentTheme } = useTheme()
  const { menuItems, dessertsDiscountConfig } = useMenuData()
  const { selectedCardId, setSelectedCardId } = useSelectedCard()
  const iosConfig = useIOSDetection()
  
  // Use refs for drag state to avoid re-renders (causes choppy scrolling)
  const isDraggingRef = useRef(false)
  const startXRef = useRef(0)
  const startYRef = useRef(0)
  const scrollLeftRef = useRef(0)
  const isHorizontalDragRef = useRef(false)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const rafIdRef = useRef<number | null>(null)

  // Get all desserts items from props or fallback to context
  const dessertsItems = items.filter((item: MenuItem) => item.category === 'desserts').length > 0 
    ? items.filter((item: MenuItem) => item.category === 'desserts')
    : menuItems.filter((item: MenuItem) => item.category === 'desserts')







  // Drag and drop functionality with direction detection - using refs to avoid re-renders
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollContainerRef.current) return
    
    isDraggingRef.current = true
    startXRef.current = e.pageX
    startYRef.current = e.pageY
    scrollLeftRef.current = scrollContainerRef.current.scrollLeft
    isHorizontalDragRef.current = false
    scrollContainerRef.current.style.cursor = 'grabbing'
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current || !scrollContainerRef.current) return
    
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
      scrollContainerRef.current.scrollLeft = scrollLeftRef.current - walk
    }
    // If vertical drag, allow default page scroll behavior
  }

  const handleMouseUp = () => {
    isDraggingRef.current = false
    isHorizontalDragRef.current = false
    if (scrollContainerRef.current) {
      scrollContainerRef.current.style.cursor = 'grab'
    }
  }

  const handleMouseLeave = () => {
    isDraggingRef.current = false
    isHorizontalDragRef.current = false
    if (scrollContainerRef.current) {
      scrollContainerRef.current.style.cursor = 'grab'
    }
  }

  // Touch events for mobile with direction detection - using refs
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!scrollContainerRef.current) return
    
    isDraggingRef.current = true
    startXRef.current = e.touches[0].pageX
    startYRef.current = e.touches[0].pageY
    scrollLeftRef.current = scrollContainerRef.current.scrollLeft
    isHorizontalDragRef.current = false
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDraggingRef.current || !scrollContainerRef.current) return
    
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
      // Cancel any pending animation frame
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current)
      }
      
      // Direct scroll update - 1:1 ratio for natural feel
      const walk = e.touches[0].pageX - startXRef.current
      
      // For iOS, use requestAnimationFrame for smoother scrolling
      if (iosConfig.isIOS) {
        rafIdRef.current = requestAnimationFrame(() => {
          if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollLeft = scrollLeftRef.current - walk
          }
        })
      } else {
        // For other platforms, direct update is fine
        scrollContainerRef.current.scrollLeft = scrollLeftRef.current - walk
      }
    }
    // If vertical drag, allow default page scroll behavior
  }

  const handleTouchEnd = () => {
    isDraggingRef.current = false
    isHorizontalDragRef.current = false
    // Cancel any pending animation frame
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current)
      rafIdRef.current = null
    }
  }

  // Handle card selection
  const handleCardClick = (itemId: number) => {
    // If this card is already selected, deselect it
    if (selectedCardId === itemId.toString()) {
      setSelectedCardId(null)
    } else {
      // Otherwise, select this card (this will automatically deselect the previous one)
      setSelectedCardId(itemId.toString())
    }
  }

  // Scroll buttons
  const scrollLeftHandler = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -300, behavior: 'smooth' })
    }
  }

  const scrollRightHandler = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 300, behavior: 'smooth' })
    }
  }

  // Handle wheel events for horizontal scrolling with direction detection
  // Use native event listener with { passive: false } to allow preventDefault
  useEffect(() => {
    const container = scrollContainerRef.current
    if (!container) return

    const handleWheel = (e: WheelEvent) => {
      // Only handle wheel events when the event target is within the container
      const target = e.target as Node
      if (!container.contains(target)) return
      
      // Detect scroll direction: check if horizontal scroll (deltaX) is greater than vertical (deltaY)
      // Also check if shift key is pressed (common way to scroll horizontally)
      const isHorizontalScroll = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey
      
      // Only handle horizontal scrolling - allow vertical scrolling to pass through
      if (isHorizontalScroll) {
        // Check if container can scroll horizontally
        const canScrollHorizontally = container.scrollWidth > container.clientWidth
        if (canScrollHorizontally) {
          e.preventDefault()
          e.stopPropagation()
          // Use deltaX if available (native horizontal scroll), otherwise use deltaY with shift
          const scrollAmount = e.deltaX !== 0 ? e.deltaX * 2 : e.deltaY * 2
          container.scrollLeft += scrollAmount
        }
      }
      // If vertical scroll, don't prevent default - allow page to scroll naturally
    }

    // Add event listener with { passive: false } to allow preventDefault
    container.addEventListener('wheel', handleWheel, { passive: false })

    return () => {
      container.removeEventListener('wheel', handleWheel)
    }
  }, [])

  return (
    <section ref={ref} className="desserts-horizontal-section py-6 relative z-10">
      <div className="container mx-auto px-3 sm:px-4">
        <div className="max-w-7xl mx-auto">
          {/* Section Header - Mobile responsive */}
          <div className="mb-4 sm:mb-6 relative z-10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex-1">
                <div className="mb-2">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 relative z-10">
                        <div className="flex items-center gap-6 sm:gap-3 mb-2">
                        {config.icon && config.icon !== 'none' && (
                          <div className="relative z-10 flex items-center justify-center" style={{ color: 'hsl(var(--md-primary))' }}>
                            <div className="w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full">
                              {getDessertsIcon(config.icon)}
                            </div>
                          </div>
                        )}
                        <h2 className="text-3xl sm:text-2xl md:text-3xl lg:text-3xl font-sans font-semibold relative z-10 leading-none" style={{ color: 'hsl(var(--item-title-color))' }}>
                          {config.title}
                        </h2>
                      </div>
                      <p className="text-sm sm:text-base mt-4 sm:mt-2 relative z-10" style={{ color: 'hsl(var(--item-description-color))' }}>
                        {dessertsItems.length} {config.description}
                      </p>
                    </div>

                  </div>
                </div>
              </div>
              

            </div>
          </div>

          {/* Horizontal Items Container */}
          <div className="relative group">
            {/* Scroll Left Button - Mobile responsive */}
            <button
              onClick={scrollLeftHandler}
              className="absolute left-0 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-10 sm:h-10 bg-transparent backdrop-blur-xl rounded-full flex items-center justify-center text-foreground opacity-0 group-hover:opacity-100"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Scroll Right Button - Mobile responsive */}
            <button
              onClick={scrollRightHandler}
              className="absolute right-0 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-10 sm:h-10 bg-transparent backdrop-blur-xl rounded-full flex items-center justify-center text-foreground opacity-0 group-hover:opacity-100"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Items Container - Mobile responsive */}
            <div
              ref={scrollContainerRef}
              className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-hide pb-2 cursor-grab select-none touch-pan-y"
              style={{ 
                scrollbarWidth: 'none', 
                msOverflowStyle: 'none',
                WebkitOverflowScrolling: 'touch',
                willChange: 'scroll-position',
                transform: 'translateZ(0)',
                backfaceVisibility: 'hidden',
                touchAction: 'pan-x pan-y' // Allow both horizontal and vertical panning
              }}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseLeave}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              {/* All Items with Square Template Design - Mobile responsive */}
              {dessertsItems.map((item) => (
                <div key={item.id} className="flex-shrink-0">
                  <div 
                    className={`w-48 sm:w-54 md:w-60 horizontal-menu-card text-card-foreground rounded-lg group overflow-hidden relative z-10 cursor-pointer ${
                      selectedCardId === item.id.toString() ? 'menu-card-selected' : ''
                    }`}
                    onClick={() => handleCardClick(item.id)}
                  >
                    

                    
                    {/* Image Section - Square aspect ratio - Mobile responsive */}
                    <div className="relative aspect-square overflow-hidden z-10">
                      {item.image ? (
                        <img 
                          src={item.image} 
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-muted flex items-center justify-center">
                          <span className="text-muted-foreground font-medium text-sm sm:text-base">تصویر</span>
                        </div>
                      )}
                    </div>

                    {/* Content Section - Mobile responsive */}
                    <div className="p-3 sm:p-4 md:p-5 flex flex-col relative z-20">
                      {/* Title - Mobile responsive */}
                      <h3 className="menu-item-title text-lg sm:text-xl md:text-2xl font-bold mb-2 sm:mb-3 leading-tight font-headline" style={{ color: 'hsl(var(--item-title-color))' }}>
                        {item.title}
                      </h3>
                      
                      {/* Description - Mobile responsive */}
                      <p className="text-sm sm:text-base leading-relaxed font-body mb-3 sm:mb-4 line-clamp-2" style={{ color: 'hsl(var(--item-description-color))' }}>
                        {item.description}
                      </p>
                      
                      {/* Price - Centered - Mobile responsive */}
                      <div className="mt-auto flex flex-col items-center justify-center space-y-1 sm:space-y-2">
                        {(dessertsDiscountConfig?.isActive || item.hasIndividualDiscount) ? (
                          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-2 max-w-full">
                            {/* Discounted Price - Green Box - Mobile responsive */}
                            <span className="text-sm sm:text-base font-bold text-green-600 bg-green-100 border border-green-300 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full min-h-[28px] sm:min-h-[32px] flex items-center whitespace-nowrap">
                              {(() => {
                                // Check if item has individual discount
                                if (item.hasIndividualDiscount && item.discountedPrice) {
                                  return Math.round(item.discountedPrice).toLocaleString('en-US')
                                }
                                
                                // Use global discount if no individual discount
                                if (dessertsDiscountConfig?.isActive) {
                                  const originalPrice = Number(item.price) || 0
                                  const discountPercentage = Number(dessertsDiscountConfig?.percentage) || 0
                                  
                                  // Validate inputs
                                  if (originalPrice <= 0 || discountPercentage <= 0 || discountPercentage >= 100) {
                                    return originalPrice.toLocaleString('en-US')
                                  }
                                  
                                  // Calculate discounted price: originalPrice - (discountPercentage * originalPrice / 100)
                                  const discountedPrice = originalPrice - (discountPercentage * originalPrice / 100)
                                  
                                  // Final validation
                                  if (isNaN(discountedPrice) || discountedPrice <= 0) {
                                    return originalPrice.toLocaleString('en-US')
                                  }
                                  
                                  return Math.round(discountedPrice).toLocaleString('en-US')
                                }
                                
                                // Fallback to original price
                                return item.price.toLocaleString('en-US')
                              })()} تومان
                            </span>
                            
                            {/* Original Price with Discount Percentage inside - Mobile style like vertical menu */}
                            <div className="text-sm sm:text-base text-red-600 bg-red-100 border border-red-300 px-1 sm:px-1.5 py-0.5 sm:py-1 rounded-full flex items-center gap-0.5 sm:gap-1 overflow-hidden min-h-[28px] sm:min-h-[32px] whitespace-nowrap">
                              {/* Price part with strike-through */}
                              <span className="line-through">
                                {item.price.toLocaleString('en-US')}
                              </span>
                              {/* Discount Percentage Badge inside price box */}
                              {(() => {
                                // Check if item has individual discount
                                if (item.hasIndividualDiscount && item.discountedPrice) {
                                  const originalPrice = Number(item.price) || 0
                                  const discountedPrice = Number(item.discountedPrice) || 0
                                  if (originalPrice > 0 && discountedPrice > 0) {
                                    const discountPercentage = Math.round(((originalPrice - discountedPrice) / originalPrice) * 100)
                                    if (discountPercentage > 0) {
                                      return (
                                        <div className="flex items-center">
                                          <div className="w-0.5 sm:w-1 h-3 sm:h-4 bg-red-100"></div>
                                          <span className="text-[10px] sm:text-xs font-bold text-white px-0.5 sm:px-1 py-0.5 sm:py-1 rounded-full" style={{ backgroundColor: '#D32F2F', color: '#FFFFFF' }}>
                                            {discountPercentage}%
                                          </span>
                                        </div>
                                      )
                                    }
                                  }
                                }
                                
                                // Use global discount if no individual discount
                                if (dessertsDiscountConfig?.isActive) {
                                  const discountPercentage = Number(dessertsDiscountConfig?.percentage) || 0
                                  if (discountPercentage > 0) {
                                    return (
                                      <div className="flex items-center">
                                        <div className="w-0.5 sm:w-1 h-3 sm:h-4 bg-red-100"></div>
                                        <span className="text-[10px] sm:text-xs font-bold text-white px-0.5 sm:px-1 py-0.5 sm:py-1 rounded-full" style={{ backgroundColor: '#D32F2F', color: '#FFFFFF' }}>
                                          {discountPercentage}%
                                        </span>
                                      </div>
                                    )
                                  }
                                }
                                
                                return null
                              })()}
                            </div>
                          </div>
                        ) : (
                          <span className="text-sm sm:text-base font-bold text-green-600 bg-green-100 border border-green-300 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full min-h-[28px] sm:min-h-[32px] flex items-center">
                            {item.price.toLocaleString('en-US')} تومان
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
})

// Add display name for debugging
DessertsHorizontal.displayName = 'DessertsHorizontal'
