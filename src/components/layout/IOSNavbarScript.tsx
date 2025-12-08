'use client'

import { useEffect } from 'react'

export function IOSNavbarScript() {
  useEffect(() => {
    try {
      // Safari Detection (including macOS Safari)
      const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) ||
                      (navigator.userAgent.includes('Safari') && !navigator.userAgent.includes('Chrome'))
      
      // iOS Detection
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                   (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

      // فقط برای Safari (iOS یا macOS)
      if (!isSafari) return

      console.log('Safari detected - applying navbar fixes for correct positioning (matching Android/Desktop behavior)')

    // Function to apply Safari fixes
    const applySafariFixes = () => {
      try {
        const header = document.querySelector('header') as HTMLElement
        const navbar = document.querySelector('.sticky-nav') as HTMLElement

        if (!header || !navbar) return

        const headerHeight = header.offsetHeight
        const navbarHeight = navbar.offsetHeight
        const rootStyle = getComputedStyle(document.documentElement)
        const safeAreaTop =
          parseInt(rootStyle.getPropertyValue('--safe-area-inset-top') || '0') ||
          parseInt(rootStyle.getPropertyValue('env(safe-area-inset-top)') || '0') ||
          0

        // Set CSS custom properties
        document.documentElement.style.setProperty('--ios-header-height', `${headerHeight}px`)
        document.documentElement.style.setProperty('--ios-navbar-height', `${navbarHeight}px`)
        document.documentElement.style.setProperty('--ios-safe-area-top', `${safeAreaTop}px`)
        
        // Add class to <html> for CSS targeting - برای Safari
        document.documentElement.classList.add('is-safari')
        
        // اطمینان از استفاده از sticky positioning (نه fixed)
        navbar.style.position = 'sticky'
        navbar.style.top = '0'
        navbar.style.left = 'auto'
        navbar.style.right = 'auto'
        navbar.style.zIndex = '9999'
        navbar.style.transform = 'translateZ(0)'
        navbar.style.webkitTransform = 'translateZ(0)'
        
        console.log('Safari: Navbar using sticky positioning (matching Android/Desktop)')

        console.log('Safari fixes applied:', {
          headerHeight,
          navbarHeight,
          safeAreaTop,
          navbarPosition: getComputedStyle(navbar).position,
          navbarTop: getComputedStyle(navbar).top
        })
      } catch (error) {
        console.error('Error applying Safari fixes:', error)
      }
    }

    // Safari scroll behavior: 
    // - وقتی در بالای صفحه هستیم: navbar بعد از header قرار می‌گیرد (sticky با top: 0)
    // - وقتی scroll شدیم: navbar همیشه بالای صفحه می‌ماند (sticky با top: 0)
    const handleScroll = () => {
      try {
        if (!isSafari) return
        const navbar = document.querySelector('.sticky-nav') as HTMLElement
        if (!navbar) return
        
        const scrollY = window.scrollY
        const header = document.querySelector('header') as HTMLElement
        
        // Navbar همیشه sticky با top: 0 است
        // وقتی scrollY = 0: navbar بعد از header در flow طبیعی قرار می‌گیرد
        // وقتی scrollY > 0: navbar به top می‌چسبد
        navbar.style.position = 'sticky'
        navbar.style.top = '0'
        
        // فقط shadow را تغییر می‌دهیم برای visual feedback
        navbar.style.boxShadow = scrollY > 10 ? '0 2px 10px rgba(0,0,0,0.1)' : 'none'
      } catch (error) {
        console.error('Error in scroll handler:', error)
      }
    }

    // Apply fixes immediately
    applySafariFixes()

    // Apply fixes on resize
    const handleResize = () => {
      setTimeout(applySafariFixes, 100)
    }

    window.addEventListener('resize', handleResize)
    window.addEventListener('orientationchange', handleResize)
    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('orientationchange', handleResize)
      window.removeEventListener('scroll', handleScroll)
    }
    } catch (error) {
      console.error('Safari Navbar Script error:', error)
      // Ensure page still loads even if script fails
    }
  }, [])

  return null
}