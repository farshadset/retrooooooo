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
      const rootStyle = getComputedStyle(document.documentElement)
      const safeAreaTop =
        parseInt(rootStyle.getPropertyValue('--safe-area-inset-top') || '0') ||
        parseInt(rootStyle.getPropertyValue('env(safe-area-inset-top)') || '0') ||
        0

      // Set CSS custom properties
      document.documentElement.style.setProperty('--ios-header-height', `${headerHeight}px`)
      document.documentElement.style.setProperty('--ios-navbar-height', `${navbarHeight}px`)
      document.documentElement.style.setProperty('--ios-safe-area-top', `${safeAreaTop}px`)
      
      // Add class to <html> for CSS targeting - فقط برای iOS
      document.documentElement.classList.add('is-ios')
      
      console.log('iOS Safari: Navbar positioned below header - NEVER above')

      console.log('iOS fixes applied:', {
        headerHeight,
        navbarHeight,
        safeAreaTop,
        navbarPosition: getComputedStyle(navbar).position,
        navbarTop: getComputedStyle(navbar).top
      })
    }

    // iOS scroll behavior: only visual shadow toggle, no layout changes
    const handleScroll = () => {
      if (!isIOS || !isSafari) return
      const navbar = document.querySelector('.sticky-nav') as HTMLElement
      if (!navbar) return
      const scrollY = window.scrollY
      navbar.style.boxShadow = scrollY > 10 ? '0 2px 10px rgba(0,0,0,0.1)' : 'none'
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