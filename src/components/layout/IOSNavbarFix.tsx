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
    // فقط برای Safari (iOS یا macOS) - استفاده از sticky به جای fixed
    if (!iosConfig.isSafari || !containerRef.current) return

    const container = containerRef.current
    const navbar = container.querySelector('.sticky-nav') as HTMLElement
    const header = container.querySelector('header') as HTMLElement

    if (!navbar || !header) return

    // Calculate proper positioning
    const headerHeight = header.offsetHeight
    const navbarHeight = navbar.offsetHeight
    const safeAreaTop = iosConfig.safeAreaTop

    // Set CSS custom properties
    document.documentElement.style.setProperty('--ios-header-height', `${headerHeight}px`)
    document.documentElement.style.setProperty('--ios-navbar-height', `${navbarHeight}px`)
    document.documentElement.style.setProperty('--ios-safe-area-top', `${safeAreaTop}px`)

    // Safari: استفاده از sticky positioning (مشابه Android و Desktop)
    // وقتی در بالای صفحه هستیم: navbar بعد از header در flow طبیعی قرار می‌گیرد
    // وقتی scroll شدیم: navbar به top می‌چسبد
    navbar.style.position = 'sticky'
    navbar.style.top = '0'
    navbar.style.left = 'auto'
    navbar.style.right = 'auto'
    navbar.style.zIndex = '9999'
    navbar.style.transform = 'translateZ(0)'
    navbar.style.webkitTransform = 'translateZ(0)'
    navbar.style.backfaceVisibility = 'hidden'
    navbar.style.transition = 'box-shadow 0.3s ease-in-out'

    // حذف padding اضافی از content - چون دیگر fixed نیست
    const contentSection = container.querySelector('.content-section') as HTMLElement
    if (contentSection) {
      contentSection.style.paddingTop = ''
    }

    // Debug logging
    console.log('Safari Navbar Fix Applied (sticky positioning):', {
      isSafari: iosConfig.isSafari,
      headerHeight,
      navbarHeight,
      safeAreaTop,
      navbarPosition: navbar.style.position,
      navbarTop: navbar.style.top
    })

    // Handle scroll events for Safari - فقط visual feedback (shadow)
    const handleScroll = () => {
      const scrollY = window.scrollY
      // Navbar همیشه sticky با top: 0 است
      // فقط shadow را تغییر می‌دهیم
      navbar.style.boxShadow = scrollY > 10 ? '0 2px 10px rgba(0,0,0,0.1)' : 'none'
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
