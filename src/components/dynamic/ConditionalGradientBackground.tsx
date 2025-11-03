'use client'

import { useTheme } from '@/contexts/ThemeContext'
import { BackgroundGradientAnimation } from '@/components/ui/background-gradient-animation'
import { useEffect, useState } from 'react'

export function ConditionalGradientBackground() {
  const { currentTheme } = useTheme()
  const [showBackground, setShowBackground] = useState(false)
  
  useEffect(() => {
    // چک کردن که آیا gradientBackground فعال است یا نه
    const isActive = currentTheme.gradientBackground === true
    setShowBackground(isActive)
    
    // Debug: فقط در صورت تغییر state
    if (process.env.NODE_ENV === 'development' && isActive) {
      console.log('🌈 Gradient Background: Active')
    }
  }, [currentTheme.gradientBackground])
  
  // فقط اگر gradientBackground فعال باشد، بک‌گراند را نمایش بده
  if (!showBackground) {
    return null
  }

  return (
    <BackgroundGradientAnimation
      containerClassName="fixed inset-0 z-0 pointer-events-none"
      className="pointer-events-none"
      interactive={false}
    />
  )
}

