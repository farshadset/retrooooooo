'use client'

import { useEffect, useRef } from 'react'
import { useIOSDetection } from '@/hooks/useIOSDetection'

interface IOSNavbarFixProps {
  children: React.ReactNode
}

export function IOSNavbarFix({ children }: IOSNavbarFixProps) {
  const iosConfig = useIOSDetection()
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!iosConfig.isIOS || !containerRef.current) return

    const container = containerRef.current
    const navbar = container.querySelector('.sticky-nav') as HTMLElement
    const header = container.querySelector('header') as HTMLElement

    if (!navbar || !header) return

    // Calculate proper positioning for iOS
    const headerHeight = header.offsetHeight
    const navbarHeight = navbar.offsetHeight
    const safeAreaTop = iosConfig.safeAreaTop

    // Set CSS custom properties
    document.documentElement.style.setProperty('--ios-header-height', `${headerHeight}px`)
    document.documentElement.style.setProperty('--ios-navbar-height', `${navbarHeight}px`)
    document.documentElement.style.setProperty('--ios-safe-area-top', `${safeAreaTop}px`)

    // Apply iOS-specific fixes
    if (iosConfig.needsFixedPositioning) {
      // Force fixed positioning for iOS Safari
      navbar.style.position = 'fixed'
      navbar.style.top = `${headerHeight}px`
      navbar.style.left = '0'
      navbar.style.right = '0'
      navbar.style.zIndex = '9999'
      navbar.style.transform = 'translateZ(0)'
      navbar.style.backfaceVisibility = 'hidden'
      navbar.style.contain = 'layout style paint'

      // Add padding to content to prevent overlap
      const contentSection = container.querySelector('.content-section') as HTMLElement
      if (contentSection) {
        contentSection.style.paddingTop = `${headerHeight + navbarHeight + 20}px`
      }

      // Add smooth transition
      navbar.style.transition = 'all 0.3s ease-in-out'
    }

    // Debug logging
    console.log('iOS Navbar Fix Applied:', {
      isIOS: iosConfig.isIOS,
      needsFixedPositioning: iosConfig.needsFixedPositioning,
      headerHeight,
      navbarHeight,
      safeAreaTop,
      navbarPosition: navbar.style.position,
      navbarTop: navbar.style.top
    })

    // Handle scroll events for iOS
    const handleScroll = () => {
      if (!iosConfig.needsFixedPositioning) return

      const scrollY = window.scrollY
      const headerBottom = headerHeight

      if (scrollY >= headerBottom) {
        navbar.style.top = '0px'
        navbar.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)'
      } else {
        navbar.style.top = `${headerHeight}px`
        navbar.style.boxShadow = 'none'
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [iosConfig])

  return (
    <div 
      ref={containerRef}
      className={`${iosConfig.isIOS ? 'ios-container' : ''}`}
    >
      {children}
    </div>
  )
}
