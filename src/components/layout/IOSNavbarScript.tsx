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

      // Apply fixed positioning to navbar - ALWAYS below header on iOS
      navbar.style.position = 'fixed'
      navbar.style.top = `${headerHeight}px` // ALWAYS below header
      navbar.style.left = '0'
      navbar.style.right = '0'
      navbar.style.zIndex = '9999'
      navbar.style.transform = 'translateZ(0)'
      navbar.style.backfaceVisibility = 'hidden'
      navbar.style.contain = 'layout style paint'
      navbar.style.transition = 'all 0.3s ease-in-out'

      // Add padding to content to prevent overlap
      if (content) {
        content.style.paddingTop = `calc(${headerHeight}px + ${navbarHeight}px + 20px)`
      }

      // Add class to body for CSS targeting - فقط برای iOS
      navbar.classList.add('ios-fixed-nav')
      document.body.classList.add('ios-safari')
      
      console.log('iOS Safari: Navbar positioned below header - NEVER above')

      console.log('iOS fixes applied:', {
        headerHeight,
        navbarHeight,
        safeAreaTop,
        navbarPosition: navbar.style.position,
        navbarTop: navbar.style.top
      })
    }

    // iOS-specific scroll behavior - Navigation ALWAYS stays below header
    const handleScroll = () => {
      // Only apply iOS-specific scroll behavior
      if (!isIOS || !isSafari) return

      const scrollY = window.scrollY
      const header = document.querySelector('header') as HTMLElement
      const navbar = document.querySelector('.sticky-nav') as HTMLElement

      if (!header || !navbar) return

      const headerHeight = header.offsetHeight

      // Navigation ALWAYS stays below header - no movement above header
      navbar.style.top = `${headerHeight}px` // ALWAYS below header
      
      // Add shadow when scrolling for better visual feedback
      if (scrollY > 10) {
        navbar.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)'
      } else {
        navbar.style.boxShadow = 'none'
      }
      
      console.log('iOS: Navbar ALWAYS below header, never above')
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