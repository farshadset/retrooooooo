'use client'

import { useEffect } from 'react'

export function IOSDebugConsole() {
  useEffect(() => {
    // Only run in development
    if (process.env.NODE_ENV !== 'development') return

    const debugIOS = () => {
      const header = document.querySelector('header') as HTMLElement
      const navbar = document.querySelector('.sticky-nav') as HTMLElement
      const content = document.querySelector('.content-section') as HTMLElement

      const headerHeight = header?.offsetHeight || 0
      const navbarHeight = navbar?.offsetHeight || 0
      const navbarTop = navbar ? getComputedStyle(navbar).top : '0px'
      const navbarPosition = navbar ? getComputedStyle(navbar).position : 'static'
      
      const cssHeaderHeight = getComputedStyle(document.documentElement).getPropertyValue('--ios-header-height')
      const cssNavbarHeight = getComputedStyle(document.documentElement).getPropertyValue('--ios-navbar-height')
      
      // Check parent elements for problematic properties
      const parentElements = []
      let current = navbar?.parentElement
      while (current && current !== document.body) {
        const computedStyle = getComputedStyle(current)
        const hasOverflow = computedStyle.overflow !== 'visible'
        const hasTransform = computedStyle.transform !== 'none'
        const hasFilter = computedStyle.filter !== 'none'
        const hasContain = computedStyle.contain !== 'none'
        
        if (hasOverflow || hasTransform || hasFilter || hasContain) {
          parentElements.push({
            element: current.tagName,
            className: current.className,
            overflow: computedStyle.overflow,
            transform: computedStyle.transform,
            filter: computedStyle.filter,
            contain: computedStyle.contain
          })
        }
        current = current.parentElement
      }

      console.log('🔍 iOS Navbar Debug Info:', {
        'Header Height': headerHeight,
        'Navbar Height': navbarHeight,
        'Navbar Position': navbarPosition,
        'Navbar Top': navbarTop,
        'CSS --header-height': cssHeaderHeight,
        'CSS --navbar-height': cssNavbarHeight,
        'Content Padding Top': content ? getComputedStyle(content).paddingTop : 'N/A',
        'Parent Elements with Issues': parentElements,
        'User Agent': navigator.userAgent,
        'Is iOS': /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
        'Is Safari': /^((?!chrome|android).)*safari/i.test(navigator.userAgent) || (navigator.userAgent.includes('Safari') && !navigator.userAgent.includes('Chrome')),
        'Viewport Height': window.innerHeight,
        'Safe Area Top': getComputedStyle(document.documentElement).getPropertyValue('env(safe-area-inset-top)'),
        'Safe Area Bottom': getComputedStyle(document.documentElement).getPropertyValue('env(safe-area-inset-bottom)')
      })
    }

    // Run debug on load
    setTimeout(debugIOS, 1000)

    // Run debug on resize
    window.addEventListener('resize', debugIOS)
    window.addEventListener('orientationchange', () => {
      setTimeout(debugIOS, 500)
    })

    return () => {
      window.removeEventListener('resize', debugIOS)
      window.removeEventListener('orientationchange', debugIOS)
    }
  }, [])

  return null
}
