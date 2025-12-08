'use client'

import { useState, useEffect } from 'react'

export interface IOSNavbarConfig {
  isIOS: boolean
  isSafari: boolean
  isMobile: boolean
  safeAreaTop: number
  safeAreaBottom: number
  headerHeight: number
  navbarHeight: number
  viewportHeight: number
  needsFixedPositioning: boolean
}

export function useIOSDetection() {
  const [config, setConfig] = useState<IOSNavbarConfig>({
    isIOS: false,
    isSafari: false,
    isMobile: false,
    safeAreaTop: 0,
    safeAreaBottom: 0,
    headerHeight: 0,
    navbarHeight: 0,
    viewportHeight: 0,
    needsFixedPositioning: false
  })

  useEffect(() => {
    const detectIOS = () => {
      // iOS Detection
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                   (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      
      // Safari Detection
      const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) ||
                      (navigator.userAgent.includes('Safari') && !navigator.userAgent.includes('Chrome'))
      
      // Mobile Detection
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || 
                      window.innerWidth <= 768 || 
                      'ontouchstart' in window

      // Safe Area Detection
      const safeAreaTop = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top') || '0') ||
                         parseInt(getComputedStyle(document.documentElement).getPropertyValue('env(safe-area-inset-top)') || '0') ||
                         0
      
      const safeAreaBottom = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-bottom') || '0') ||
                            parseInt(getComputedStyle(document.documentElement).getPropertyValue('env(safe-area-inset-bottom)') || '0') ||
                            0

      // Header Height Detection
      const header = document.querySelector('header') as HTMLElement
      const headerHeight = header ? header.offsetHeight : 0

      // Navbar Height Detection
      const navbar = document.querySelector('.sticky-nav') as HTMLElement
      const navbarHeight = navbar ? navbar.offsetHeight : 0

      // Viewport Height
      const viewportHeight = window.innerHeight

      // Safari دیگر از fixed positioning استفاده نمی‌کند - از sticky استفاده می‌کند (مشابه Android و Desktop)
      const needsFixedPositioning = false

      const newConfig: IOSNavbarConfig = {
        isIOS,
        isSafari,
        isMobile,
        safeAreaTop,
        safeAreaBottom,
        headerHeight,
        navbarHeight,
        viewportHeight,
        needsFixedPositioning
      }

      setConfig(newConfig)

      // Debug logging (only in development)
      if (process.env.NODE_ENV === 'development') {
        console.log('iOS Detection Config:', newConfig)
      }

      return newConfig
    }

    // Initial detection
    const initialConfig = detectIOS()

    // Update CSS custom properties for iOS
    if (initialConfig.isIOS) {
      document.documentElement.style.setProperty('--ios-safe-area-top', `${initialConfig.safeAreaTop}px`)
      document.documentElement.style.setProperty('--ios-safe-area-bottom', `${initialConfig.safeAreaBottom}px`)
      document.documentElement.style.setProperty('--ios-header-height', `${initialConfig.headerHeight}px`)
      document.documentElement.style.setProperty('--ios-navbar-height', `${initialConfig.navbarHeight}px`)
    }

    // Handle resize events
    const handleResize = () => {
      const updatedConfig = detectIOS()
      
      if (updatedConfig.isIOS) {
        document.documentElement.style.setProperty('--ios-safe-area-top', `${updatedConfig.safeAreaTop}px`)
        document.documentElement.style.setProperty('--ios-safe-area-bottom', `${updatedConfig.safeAreaBottom}px`)
        document.documentElement.style.setProperty('--ios-header-height', `${updatedConfig.headerHeight}px`)
        document.documentElement.style.setProperty('--ios-navbar-height', `${updatedConfig.navbarHeight}px`)
      }
    }

    window.addEventListener('resize', handleResize)
    window.addEventListener('orientationchange', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('orientationchange', handleResize)
    }
  }, [])

  return config
}
