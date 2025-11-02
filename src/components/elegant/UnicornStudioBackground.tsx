'use client'

import { useEffect, useRef } from 'react'
import styles from './UnicornStudioBackground.module.css'

export default function UnicornStudioBackground() {
  const containerRef = useRef<HTMLDivElement>(null)
  const scriptLoadedRef = useRef(false)
  const overlayRef = useRef<HTMLDivElement>(null)
  const hideAttemptsRef = useRef(0)

  useEffect(() => {
    if (typeof window === 'undefined' || !containerRef.current) {
      return
    }

    // Safe remove function that checks if node is actually a child
    const safeRemove = (node: Node | null): boolean => {
      if (!node || !node.parentNode) {
        return false
      }
      try {
        // Check if node is actually a child of its parent
        if (node.parentNode.contains(node)) {
          node.parentNode.removeChild(node)
          return true
        }
      } catch (e) {
        // Ignore errors - node might already be removed
        return false
      }
      return false
    }

    // Aggressive function to completely remove "Made with Unicorn" branding
    const hideUnicornBranding = () => {
      hideAttemptsRef.current++
      
      // Strategy 0: Override console.log to prevent branding messages (only once)
      if (!(window as any).__unicornConsoleOverridden) {
        const originalConsoleLog = console.log
        console.log = (...args: any[]) => {
          const message = args.join(' ')
          if (message.includes('Made with unicorn') || message.includes('unicorn.studio')) {
            return // Don't log branding messages
          }
          originalConsoleLog.apply(console, args)
        }
        ;(window as any).__unicornConsoleOverridden = true
      }
      
      // Strategy 1: Remove all links to unicorn.studio
      const allLinks = document.querySelectorAll('a[href*="unicorn"], a[href*="unicorn.studio"]')
      allLinks.forEach(link => {
        if (link instanceof HTMLAnchorElement) {
          const text = link.textContent?.toLowerCase().trim() || ''
          const href = link.getAttribute('href') || ''
          
          // Hide ALL unicorn.studio links, no exceptions for branding
          if (href.includes('unicorn.studio') || (href.includes('unicorn') && text.includes('made'))) {
            // Check if link is not part of React tree (not in containerRef)
            if (containerRef.current && !containerRef.current.contains(link)) {
              // First try safe remove
              if (!safeRemove(link)) {
                // If removal fails, hide completely
                try {
                  link.style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important; pointer-events: none !important; position: absolute !important; left: -9999px !important; top: -9999px !important; z-index: -9999 !important;'
                } catch (e) {
                  // Ignore styling errors
                }
              }
              
              // Also hide parent if it only contains branding
              const parent = link.parentElement
              if (parent && (!containerRef.current || !containerRef.current.contains(parent))) {
                const parentText = parent.textContent?.toLowerCase().trim() || ''
                if (parentText.includes('made with') && parentText.length < 100) {
                  if (!safeRemove(parent)) {
                    try {
                      parent.style.cssText = 'display: none !important; visibility: hidden !important;'
                    } catch (e) {
                      // Ignore styling errors
                    }
                  }
                }
              }
            }
          }
        }
      })

      // Strategy 2: Find and remove all elements containing "made with unicorn" text
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
        null
      )
      
      const nodesToHide: HTMLElement[] = []
      let node
      
      while (node = walker.nextNode()) {
        if (node.nodeType === Node.TEXT_NODE) {
          const text = node.textContent?.toLowerCase() || ''
          if (text.includes('made with unicorn') || text.includes('made with unicorn.studio')) {
            let parent = node.parentElement
            while (parent && parent !== document.body) {
              if (parent instanceof HTMLElement && !parent.hasAttribute('data-us-project')) {
                nodesToHide.push(parent)
                break
              }
              parent = parent.parentElement
            }
          }
        } else if (node instanceof HTMLElement) {
          const text = node.textContent?.toLowerCase().trim() || ''
          const href = node.getAttribute('href') || ''
          
          if (
            (text.includes('made with unicorn') || text.includes('made with unicorn.studio')) &&
            !node.hasAttribute('data-us-project')
          ) {
            nodesToHide.push(node)
          }
        }
      }
      
      // Remove or hide all found branding elements
      nodesToHide.forEach(el => {
        // Only remove if not part of React tree
        if (!containerRef.current || !containerRef.current.contains(el)) {
          if (!safeRemove(el)) {
            try {
              el.style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important; pointer-events: none !important; position: absolute !important; left: -9999px !important; top: -9999px !important; z-index: -9999 !important;'
            } catch (e) {
              // Ignore styling errors
            }
          }
        }
      })

      // Strategy 3: Hide fixed/absolute elements at bottom of screen
      const allElements = document.querySelectorAll('*')
      allElements.forEach(el => {
        if (el instanceof HTMLElement) {
          const style = window.getComputedStyle(el)
          const text = el.textContent?.toLowerCase().trim() || ''
          const href = el.getAttribute('href') || ''
          const innerHTML = el.innerHTML?.toLowerCase() || ''
          
          // Only process elements outside React tree
          const isInReactTree = containerRef.current && containerRef.current.contains(el)
          if (isInReactTree) {
            return // Skip React-managed elements
          }
          
          // Hide if positioned at bottom and contains branding (more aggressive check)
          if (
            (style.position === 'fixed' || style.position === 'absolute') &&
            style.bottom !== 'auto' &&
            parseFloat(style.bottom) >= 0 &&
            parseFloat(style.bottom) < 200 && // Increased range
            (text.includes('made with') || text.includes('unicorn') || href.includes('unicorn.studio') || innerHTML.includes('made with') || innerHTML.includes('unicorn'))
          ) {
            if (!safeRemove(el)) {
              try {
                el.style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important; pointer-events: none !important; z-index: -9999 !important; position: absolute !important; left: -9999px !important; top: -9999px !important;'
              } catch (e) {
                // Ignore styling errors
              }
            }
          }
          
          // Also check for elements with white background at bottom (the badge style)
          if (
            (style.position === 'fixed' || style.position === 'absolute') &&
            style.bottom !== 'auto' &&
            parseFloat(style.bottom) >= 0 &&
            parseFloat(style.bottom) < 200 &&
            (style.backgroundColor === 'rgb(255, 255, 255)' || style.backgroundColor === 'white' || el.classList.contains('badge') || el.classList.contains('made-with'))
          ) {
            const checkText = text || innerHTML || ''
            if (checkText.includes('made') || checkText.includes('unicorn')) {
              if (!safeRemove(el)) {
                try {
                  el.style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important; pointer-events: none !important; z-index: -9999 !important; position: absolute !important; left: -9999px !important; top: -9999px !important;'
                } catch (e) {
                  // Ignore styling errors
                }
              }
            }
          }
        }
      })

      // Strategy 4: Hide by class/id patterns
      const brandingPatterns = [
        '[class*="made-with"]',
        '[class*="branding"]',
        '[id*="made-with"]',
        '[id*="branding"]',
        '[class*="us-brand"]',
        '[class*="unicorn-brand"]'
      ]
      
      brandingPatterns.forEach(selector => {
        try {
          const elements = document.querySelectorAll(selector)
          elements.forEach(el => {
            if (el instanceof HTMLElement) {
              // Only process elements outside React tree
              if (containerRef.current && containerRef.current.contains(el)) {
                return // Skip React-managed elements
              }
              
              const text = el.textContent?.toLowerCase() || ''
              if (text.includes('made with') || text.includes('unicorn')) {
                if (!safeRemove(el)) {
                  try {
                    el.style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important;'
                  } catch (e) {
                    // Ignore styling errors
                  }
                }
              }
            }
          })
        } catch (e) {
          // Ignore selector errors
        }
      })
    }

    // Initialize Unicorn Studio
    if (!scriptLoadedRef.current) {
      scriptLoadedRef.current = true
      console.log('🔄 Initializing Unicorn Studio...')

      const initUnicornStudio = () => {
        if (!window.UnicornStudio) {
          window.UnicornStudio = { isInitialized: false }
          
          const script = document.createElement('script')
          script.src = 'https://cdn.jsdelivr.net/gh/hiunicornstudio/unicornstudio.js@v1.4.34/dist/unicornStudio.umd.js'
          script.type = 'text/javascript'
          
          script.onload = () => {
            console.log('✅ Unicorn Studio script loaded')
            if (!window.UnicornStudio?.isInitialized) {
              if (window.UnicornStudio && typeof window.UnicornStudio.init === 'function') {
                window.UnicornStudio.init()
                window.UnicornStudio.isInitialized = true
                console.log('✅ Unicorn Studio initialized')
                
                // Hide branding multiple times with delays
                setTimeout(() => hideUnicornBranding(), 500)
                setTimeout(() => hideUnicornBranding(), 1000)
                setTimeout(() => hideUnicornBranding(), 2000)
                setTimeout(() => hideUnicornBranding(), 3000)
                setTimeout(() => hideUnicornBranding(), 5000)
              }
            }
          }

          script.onerror = () => {
            console.error('❌ Failed to load Unicorn Studio script')
            scriptLoadedRef.current = false
          }

          ;(document.head || document.body).appendChild(script)
        } else if (!window.UnicornStudio.isInitialized) {
          if (window.UnicornStudio && typeof window.UnicornStudio.init === 'function') {
            window.UnicornStudio.init()
            window.UnicornStudio.isInitialized = true
            console.log('✅ Unicorn Studio initialized')
            
            setTimeout(() => hideUnicornBranding(), 500)
            setTimeout(() => hideUnicornBranding(), 1000)
            setTimeout(() => hideUnicornBranding(), 2000)
            setTimeout(() => hideUnicornBranding(), 3000)
            setTimeout(() => hideUnicornBranding(), 5000)
          }
        }
      }

      initUnicornStudio()
    }

    // MutationObserver to catch dynamically added branding
    const observer = new MutationObserver(() => {
      hideUnicornBranding()
    })

    // Observe entire document
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'id', 'href', 'style']
    })

    // Aggressive periodic check
    const intervalId = setInterval(() => {
      hideUnicornBranding()
    }, 1000)

    // Cleanup
    return () => {
      observer.disconnect()
      clearInterval(intervalId)
    }
  }, [])

  return (
    <div className={styles.unicornBg}>
      <div
        ref={containerRef}
        data-us-project="yn5x52oRYwPJ8O0Tu6pU"
        className={styles.unicornContainer}
      />
      {/* Strong overlay to cover branding at bottom */}
      <div ref={overlayRef} className={styles.brandingOverlay} />
    </div>
  )
}

// Extend Window interface for TypeScript
declare global {
  interface Window {
    UnicornStudio?: {
      isInitialized: boolean
      init?: () => void
    }
  }
}
