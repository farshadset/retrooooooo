'use client'

import { useTheme } from '@/contexts/ThemeContext'
import UnicornStudioBackground from './UnicornStudioBackground'
import { useEffect, useState } from 'react'

export function ConditionalUnicornStudioBackground() {
  const { currentTheme } = useTheme()
  const [showBackground, setShowBackground] = useState(false)
  
  useEffect(() => {
    // چک کردن که آیا unicornStudioBackground فعال است یا نه
    const isActive = currentTheme.unicornStudioBackground === true
    setShowBackground(isActive)
    
    // Debug: برای بررسی مقدار
    if (process.env.NODE_ENV === 'development') {
      console.log('✨ Unicorn Studio Background Check:', {
        unicornStudioBackground: currentTheme.unicornStudioBackground,
        isActive,
        fullTheme: currentTheme
      })
    }
  }, [currentTheme])
  
  // فقط اگر unicornStudioBackground فعال باشد، بک‌گراند را نمایش بده
  if (!showBackground) {
    return null
  }
  
  return <UnicornStudioBackground />
}

