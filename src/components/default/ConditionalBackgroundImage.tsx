'use client'

import { useTheme } from '@/contexts/ThemeContext'
import { useEffect, useState } from 'react'
import { themePresets } from '@/types/theme'

export function ConditionalBackgroundImage() {
  const { currentTheme } = useTheme()
  const [showBackground, setShowBackground] = useState(false)
  const [isDefaultTheme, setIsDefaultTheme] = useState(false)
  
  useEffect(() => {
    // Check if background image URL exists
    const hasImage = !!currentTheme.backgroundImageUrl
    
    // Check if current theme is default theme
    const defaultPreset = themePresets.find(p => p.id === 'default')
    if (!defaultPreset) {
      setShowBackground(false)
      setIsDefaultTheme(false)
      return
    }
    
    const isDefault = (
      currentTheme.colors.background === defaultPreset.config.colors.background &&
      currentTheme.colors.primary === defaultPreset.config.colors.primary &&
      currentTheme.colors.accent === defaultPreset.config.colors.accent &&
      !currentTheme.auroraBackground &&
      !currentTheme.gradientBackground &&
      !currentTheme.spectrumBackground
    )
    
    setIsDefaultTheme(isDefault)
    setShowBackground(isDefault && hasImage)
    
    if (process.env.NODE_ENV === 'development' && isDefault && hasImage) {
      console.log('🖼️ Background Image: Active', currentTheme.backgroundImageUrl)
    }
  }, [currentTheme])
  
  if (!showBackground || !currentTheme.backgroundImageUrl) {
    return null
  }
  
  return (
    <div 
      className="fixed inset-0 z-0 pointer-events-none w-full h-full"
      style={{
        backgroundImage: `url(${currentTheme.backgroundImageUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
        minHeight: '100vh',
        minWidth: '100vw'
      }}
    />
  )
}

