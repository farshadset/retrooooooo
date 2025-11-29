'use client'

import { useTheme } from '@/contexts/ThemeContext'
import { AuroraBackground } from '@/components/ui/aurora-background'
import { useEffect, useState } from 'react'

export function ConditionalAuroraBackground() {
  const { currentTheme } = useTheme()
  const [showBackground, setShowBackground] = useState(false)
  const [variant, setVariant] = useState<'dark' | 'light'>('dark')
  
  useEffect(() => {
    // چک کردن که آیا auroraBackground فعال است یا نه
    const isActive = currentTheme.auroraBackground === true
    setShowBackground(isActive)
    
    // تشخیص variant بر اساس تم
    // اگر foreground تیره است (کمتر از 50% lightness) یعنی تم روشن است
    const foregroundHsl = currentTheme.colors.foreground.split(' ')
    const lightness = parseFloat(foregroundHsl[foregroundHsl.length - 1]?.replace('%', '') || '0')
    const isLightTheme = lightness < 50 // اگر lightness کمتر از 50% باشد، یعنی متن تیره است و تم روشن است
    
    // تشخیص variant بر اساس lightness پس‌زمینه
    setVariant(isLightTheme ? 'light' : 'dark')
    
    // Debug: فقط در صورت تغییر state
    if (process.env.NODE_ENV === 'development' && isActive) {
      console.log('✨ Aurora Background: Active', `(${isLightTheme ? 'light' : 'dark'})`)
    }
  }, [currentTheme])
  
  // فقط اگر auroraBackground فعال باشد، بک‌گراند را نمایش بده
  if (!showBackground) {
    return null
  }
  
  return (
    <AuroraBackground 
      className="fixed inset-0 z-0 pointer-events-none" 
      showRadialGradient={true}
      variant={variant}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        minHeight: '100vh',
        minWidth: '100vw',
        zIndex: 0,
      }}
    />
  )
}

