'use client'

import { useEffect, useState } from 'react'

/**
 * Hook to detect Safari (especially iOS Safari)
 * Returns true if running on Safari
 */
export function useSafariDetection(): boolean {
  const [isSafari, setIsSafari] = useState(() => {
    // Check immediately on client-side (SSR-safe)
    if (typeof window === 'undefined') return false

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                 (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    
    const isSafariBrowser = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) ||
                           (navigator.userAgent.includes('Safari') && !navigator.userAgent.includes('Chrome'))

    return isIOS || isSafariBrowser
  })

  useEffect(() => {
    if (typeof window === 'undefined') return

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                 (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    
    const isSafariBrowser = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) ||
                           (navigator.userAgent.includes('Safari') && !navigator.userAgent.includes('Chrome'))

    setIsSafari(isIOS || isSafariBrowser)
  }, [])

  return isSafari
}




