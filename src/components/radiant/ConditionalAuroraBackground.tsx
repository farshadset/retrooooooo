'use client'

import { useTheme } from '@/contexts/ThemeContext'
import { AuroraBackground } from '@/components/ui/aurora-background'
import { useEffect, useState } from 'react'

export function ConditionalAuroraBackground() {
  const { currentTheme } = useTheme()
  const [showBackground, setShowBackground] = useState(false)
  
  useEffect(() => {
    // چک کردن که آیا auroraBackground فعال است یا نه
    const isActive = currentTheme.auroraBackground === true
    setShowBackground(isActive)
    
    // Debug: برای بررسی مقدار
    if (process.env.NODE_ENV === 'development') {
      console.log('✨ Aurora Background Check:', {
        auroraBackground: currentTheme.auroraBackground,
        isActive,
        fullTheme: currentTheme
      })
    }
  }, [currentTheme])
  
  // فقط اگر auroraBackground فعال باشد، بک‌گراند را نمایش بده
  if (!showBackground) {
    return null
  }
  
  return (
    <div className="fixed inset-0 z-0 pointer-events-none">
      <AuroraBackground className="w-full h-full" showRadialGradient={true} />
    </div>
  )
}

