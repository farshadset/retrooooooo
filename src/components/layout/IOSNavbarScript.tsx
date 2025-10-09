'use client'

import { useEffect } from 'react'

export function IOSNavbarScript() {
  useEffect(() => {
    // iOS Detection
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                 (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) ||
                    (navigator.userAgent.includes('Safari') && !navigator.userAgent.includes('Chrome'))

    if (!isIOS || !isSafari) return

    console.log('iOS Safari detected - applying navbar fixes for correct positioning')

    // Function to apply iOS fixes
    const applyIOSFixes = () => {
      const header = document.querySelector('header') as HTMLElement
      const navbar = document.querySelector('.sticky-nav') as HTMLElement
      const content = document.querySelector('.content-section') as HTMLElement

      if (!header || !navbar) return

      const headerHeight = header.offsetHeight
      const navbarHeight = navbar.offsetHeight
      const safeAreaTop = parseInt(getComputedStyle(document.documentElement).getPropertyValue('env(safe-area-inset-top)') || '0')

      // Set CSS custom properties
      document.documentElement.style.setProperty('--ios-header-height', `${headerHeight}px`)
      document.documentElement.style.setProperty('--ios-navbar-height', `${navbarHeight}px`)
      document.documentElement.style.setProperty('--ios-safe-area-top', `${safeAreaTop}px`)

      // Apply fixed positioning to navbar - فقط برای iOS
      navbar.style.position = 'fixed'
      navbar.classList.add('ios-below-header') // Initially below header
      navbar.style.left = '0'
      navbar.style.right = '0'
      navbar.style.zIndex = '9999'
      navbar.style.transform = 'translateZ(0)'
      navbar.style.backfaceVisibility = 'hidden'
      navbar.style.contain = 'layout style paint'
      navbar.style.transition = 'all 0.3s ease-in-out'

      // Add padding to content to prevent overlap
      if (content) {
        content.style.paddingTop = `calc(${headerHeight}px + ${navbarHeight}px)`
      }

      // Add class to body for CSS targeting - فقط برای iOS
      navbar.classList.add('ios-fixed-nav')
      document.body.classList.add('ios-safari')
      
      console.log('iOS Safari: Navbar positioned below header initially')

      console.log('iOS fixes applied:', {
        headerHeight,
        navbarHeight,
        safeAreaTop,
        navbarPosition: navbar.style.position,
        navbarTop: navbar.style.top
      })
    }

    // Handle scroll for smooth transitions - iOS specific behavior
    const handleScroll = () => {
      // Only apply iOS-specific scroll behavior
      if (!isIOS || !isSafari) return

      const scrollY = window.scrollY
      const header = document.querySelector('header') as HTMLElement
      const navbar = document.querySelector('.sticky-nav') as HTMLElement

      if (!header || !navbar) return

      const headerHeight = header.offsetHeight

      if (scrollY < headerHeight) {
        // وقتی به سربرگ می‌رسد، زیر سربرگ بماند
        navbar.classList.add('ios-below-header')
        navbar.classList.remove('ios-scrolled')
        navbar.style.boxShadow = 'none'
        console.log('iOS: Navbar positioned below header')
      } else {
        // وقتی سربرگ از دید خارج شد، بالای سایت بماند
        navbar.classList.remove('ios-below-header')
        navbar.classList.add('ios-scrolled')
        navbar.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)'
        console.log('iOS: Navbar moved to top of screen')
      }
    }

    // Apply fixes immediately
    applyIOSFixes()

    // Apply fixes on resize
    const handleResize = () => {
      setTimeout(applyIOSFixes, 100)
    }

    window.addEventListener('resize', handleResize)
    window.addEventListener('orientationchange', handleResize)
    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('orientationchange', handleResize)
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  return null
}