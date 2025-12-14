'use client'

import { useEffect } from 'react'

/**
 * Safari Interaction Fix
 * 
 * Ensures that the page is always interactive and scrollable in Safari
 * by removing any blocking overlays or styles
 */
export function SafariInteractionFix() {
  useEffect(() => {
    if (typeof window === 'undefined') return

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                 (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) ||
                    (navigator.userAgent.includes('Safari') && !navigator.userAgent.includes('Chrome'))

    if (!isIOS && !isSafari) return

    // Ensure body and html are scrollable
    const ensureScrollable = () => {
      try {
        // Body
        if (document.body) {
          document.body.style.overflowX = 'hidden'
          document.body.style.overflowY = 'auto'
          document.body.style.pointerEvents = 'auto'
          document.body.style.touchAction = 'pan-y'
          document.body.style.position = 'relative'
        }

        // HTML
        if (document.documentElement) {
          document.documentElement.style.overflowX = 'hidden'
          document.documentElement.style.overflowY = 'auto'
          document.documentElement.style.pointerEvents = 'auto'
        }

        // Main content
        const main = document.querySelector('main')
        if (main) {
          main.style.overflowX = 'hidden'
          main.style.overflowY = 'auto'
          main.style.pointerEvents = 'auto'
          main.style.touchAction = 'pan-y'
          main.style.position = 'relative'
          main.style.zIndex = '10'
        }

        // Root container
        const root = document.querySelector('.min-h-screen.mobile-portrait')
        if (root) {
          (root as HTMLElement).style.overflowX = 'hidden'
          ;(root as HTMLElement).style.overflowY = 'auto'
          ;(root as HTMLElement).style.pointerEvents = 'auto'
          ;(root as HTMLElement).style.touchAction = 'pan-y'
        }
      } catch (error) {
        console.warn('Safari interaction fix error:', error)
      }
    }

    // Apply immediately
    ensureScrollable()

    // Apply on DOMContentLoaded
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', ensureScrollable, { once: true })
    }

    // Apply on load
    window.addEventListener('load', ensureScrollable, { once: true })

    // Apply periodically to catch any dynamic changes
    const interval = setInterval(ensureScrollable, 1000)
    
    // Clear after 5 seconds (should be enough)
    setTimeout(() => {
      clearInterval(interval)
    }, 5000)

    return () => {
      clearInterval(interval)
      document.removeEventListener('DOMContentLoaded', ensureScrollable)
      window.removeEventListener('load', ensureScrollable)
    }
  }, [])

  return null
}




