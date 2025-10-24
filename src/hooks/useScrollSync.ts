'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

interface UseScrollSyncProps {
  categories: string[]
  offset?: number
  threshold?: number
  dessertsSectionHeight?: number
}

export function useScrollSync({ 
  categories, 
  offset = 120, // بهتر برای موبایل
  threshold = 0.3, // کاهش threshold برای حساسیت بیشتر
  dessertsSectionHeight = 0
}: UseScrollSyncProps) {
  const [activeCategory, setActiveCategory] = useState<string>(categories[0] || '')
  const observerRef = useRef<IntersectionObserver | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const lastActiveCategoryRef = useRef<string>(categories[0] || '')
  const isUpdatingRef = useRef<boolean>(false)
  const isNavigatingRef = useRef<boolean>(false)
  const sectionElementsRef = useRef<Map<string, HTMLElement>>(new Map())

  const updateActiveCategory = useCallback((categoryId: string) => {
    // Prevent rapid state updates that cause flickering
    if (isUpdatingRef.current || lastActiveCategoryRef.current === categoryId) {
      return
    }

    console.log('Updating active category:', categoryId)
    isUpdatingRef.current = true
    lastActiveCategoryRef.current = categoryId
    setActiveCategory(categoryId)

    // Reset the flag after a longer delay for desktop to prevent flickering
    const isDesktop = window.innerWidth >= 768
    const delay = isDesktop ? 200 : 50 // delay بیشتر برای دسکتاپ
    setTimeout(() => {
      isUpdatingRef.current = false
    }, delay)
  }, [])

  // Disable scroll spy function
  const disableScrollSpy = useCallback(() => {
    console.log('Disabling scroll spy for navigation')
    isNavigatingRef.current = true
  }, [])

  // IntersectionObserver callback برای تشخیص دقیق‌تر بخش‌های فعال
  const handleIntersection = useCallback((entries: IntersectionObserverEntry[]) => {
    // اگر در حال navigation هستیم، scroll spy را غیرفعال نگه دار
    if (isNavigatingRef.current) {
      return
    }
    
    // Clear previous debounce
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current)
    }
    
    debounceTimeoutRef.current = setTimeout(() => {
      const viewportHeight = window.innerHeight
      const viewportTop = window.scrollY
      const viewportCenter = viewportTop + (viewportHeight / 2)
      
      // Define 220px center area
      const centerAreaTop = viewportCenter - 110 // 110px above center
      const centerAreaBottom = viewportCenter + 110 // 110px below center
      
      let closestDistance = Infinity
      let closestCategory = ''
      // Fallback: nearest item across all sections when none in center window
      let nearestAnyDistance = Infinity
      let nearestAnyCategory = ''
      
      // Check ALL sections for their menu items
      categories.forEach(categoryId => {
        const sectionElement = sectionElementsRef.current.get(categoryId)
        if (sectionElement) {
          // Find all menu items in this section
          const menuItems = sectionElement.querySelectorAll('[data-item-id]')
          
          menuItems.forEach(itemElement => {
            const itemRect = itemElement.getBoundingClientRect()
            const itemTop = itemRect.top + window.scrollY
            const itemBottom = itemTop + itemRect.height
            const itemCenter = itemTop + (itemRect.height / 2)
            
            // Check if item is in the 220px center area
            if (itemCenter >= centerAreaTop && itemCenter <= centerAreaBottom) {
              // Calculate distance from viewport center
              const distance = Math.abs(itemCenter - viewportCenter)
              
              if (distance < closestDistance) {
                closestDistance = distance
                closestCategory = categoryId
              }
            }

            // Track nearest item regardless of center window to avoid gaps
            const anyDistance = Math.abs(itemCenter - viewportCenter)
            if (anyDistance < nearestAnyDistance) {
              nearestAnyDistance = anyDistance
              nearestAnyCategory = categoryId
            }
          })
        }
      })
      
      const finalCategory = closestCategory || nearestAnyCategory
      if (finalCategory && finalCategory !== lastActiveCategoryRef.current) {
        updateActiveCategory(finalCategory)
      }
    }, 100) // 100ms debounce for smooth transitions
  }, [categories, updateActiveCategory])

  // تنظیم IntersectionObserver
  useEffect(() => {
    if (categories.length === 0) return

    // پاک کردن observer قبلی
    if (observerRef.current) {
      observerRef.current.disconnect()
    }

    // ایجاد observer جدید - بهینه‌سازی برای تشخیص مرکز viewport
    const isMobile = window.innerWidth <= 768 || 'ontouchstart' in window
    const effectiveOffset = isMobile ? offset : Math.max(30, offset * 0.4)
    
    observerRef.current = new IntersectionObserver(handleIntersection, {
      root: null, // viewport
      rootMargin: `-${effectiveOffset}px 0px -${effectiveOffset}px 0px`, // offset یکسان برای بالا و پایین
      threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0] // threshold های بیشتر برای دقت بالاتر
    })

    // اضافه کردن تمام بخش‌ها به observer - بهینه‌سازی Map sync
    const newElementsMap = new Map<string, HTMLElement>()
    categories.forEach(categoryId => {
      const element = document.getElementById(`category-${categoryId}`)
      if (element) {
        element.setAttribute('data-category', categoryId)
        newElementsMap.set(categoryId, element)
        observerRef.current?.observe(element)
      }
    })
    
    // Update Map reference for better performance
    sectionElementsRef.current = newElementsMap

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect()
      }
    }
  }, [categories, offset, handleIntersection])

  // Fallback scroll listener با debounce برای performance بهتر
  const handleScroll = useCallback(() => {
    // اگر در حال navigation هستیم، scroll spy را غیرفعال نگه دار
    if (isNavigatingRef.current) {
      return
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    // استفاده از requestAnimationFrame برای smooth performance
    const rafId = requestAnimationFrame(() => {
      timeoutRef.current = setTimeout(() => {
        const viewportHeight = window.innerHeight
        const viewportTop = window.scrollY
        const viewportCenter = viewportTop + (viewportHeight / 2)
        
        // Define 220px center area
        const centerAreaTop = viewportCenter - 110 // 110px above center
        const centerAreaBottom = viewportCenter + 110 // 110px below center
        
        console.log('Scroll Detection (Fallback):', {
          scrollY: window.scrollY,
          viewportCenter,
          centerAreaTop,
          centerAreaBottom,
          categories: categories.length
        })

        let closestDistance = Infinity
        let closestCategory = ''
        // Fallback holder for nearest item when none inside the center window
        let nearestAnyDistance = Infinity
        let nearestAnyCategory = ''
        
        // Check ALL sections for their menu items
        categories.forEach(categoryId => {
          const sectionElement = sectionElementsRef.current.get(categoryId)
          if (sectionElement) {
            // Find all menu items in this section
            const menuItems = sectionElement.querySelectorAll('[data-item-id]')
            
            console.log(`Category ${categoryId}:`, {
              menuItemsCount: menuItems.length
            })
            
            menuItems.forEach(itemElement => {
              const itemRect = itemElement.getBoundingClientRect()
              const itemTop = itemRect.top + window.scrollY
              const itemBottom = itemTop + itemRect.height
              const itemCenter = itemTop + (itemRect.height / 2)
              
              // Check if item is in the 220px center area
              if (itemCenter >= centerAreaTop && itemCenter <= centerAreaBottom) {
                // Calculate distance from viewport center
                const distance = Math.abs(itemCenter - viewportCenter)
                
                console.log(`Item in center area:`, {
                  categoryId,
                  itemCenter,
                  viewportCenter,
                  distance,
                  inCenterArea: true
                })
                
                if (distance < closestDistance) {
                  closestDistance = distance
                  closestCategory = categoryId
                }
              }

              // Track nearest item regardless of the center window
              const anyDistance = Math.abs(itemCenter - viewportCenter)
              if (anyDistance < nearestAnyDistance) {
                nearestAnyDistance = anyDistance
                nearestAnyCategory = categoryId
              }
            })
          }
        })
        
        const finalCategory = closestCategory || nearestAnyCategory
        console.log('Selection result:', {
          closestCategory,
          closestDistance,
          nearestAnyCategory,
          nearestAnyDistance,
          finalCategory
        })
        
        // Only update if we found a different category
        if (finalCategory && finalCategory !== lastActiveCategoryRef.current) {
          updateActiveCategory(finalCategory)
        }
      }, 16) // کاهش timeout به 16ms برای 60fps
    })

    return () => cancelAnimationFrame(rafId)
  }, [categories, updateActiveCategory])

  // Manual scroll detection to re-enable scroll spy
  useEffect(() => {
    const enableOnManualScroll = () => {
      if (isNavigatingRef.current) {
        console.log('Manual scroll detected, re-enabling scroll spy')
        isNavigatingRef.current = false
      }
    }
    
    window.addEventListener('wheel', enableOnManualScroll, { passive: true })
    window.addEventListener('touchmove', enableOnManualScroll, { passive: true })
    
    return () => {
      window.removeEventListener('wheel', enableOnManualScroll)
      window.removeEventListener('touchmove', enableOnManualScroll)
    }
  }, [])

  // Fallback scroll listener - همیشه فعال در موبایل برای دقت بیشتر
  useEffect(() => {
    const isMobile = window.innerWidth <= 768 || 'ontouchstart' in window
    
    // در موبایل همیشه scroll listener فعال باشد برای دقت بیشتر
    // در دسکتاپ فقط اگر IntersectionObserver پشتیبانی نمی‌شود
    if (!window.IntersectionObserver || isMobile) {
      window.addEventListener('scroll', handleScroll, { passive: true })
      
      // Initial check
      handleScroll()

      return () => {
        window.removeEventListener('scroll', handleScroll)
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current)
        }
      }
    }
  }, [handleScroll])

  // Cleanup
  useEffect(() => {
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect()
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current)
      }
    }
  }, [])

  return { activeCategory, setActiveCategory, disableScrollSpy }
}
