'use client'

import { useTheme } from '@/contexts/ThemeContext'
import { useEffect, useState } from 'react'
import { useDeviceCapabilities } from '@/hooks/useDeviceCapabilities'
import { AuroraBackground } from '@/components/ui/aurora-background'
import { CSSAuroraBackground } from './CSSAuroraBackground'

/**
 * Universal Aurora Background
 * Automatically selects the best rendering method based on device capabilities
 */
export function UniversalAuroraBackground() {
  const { currentTheme } = useTheme()
  const capabilities = useDeviceCapabilities()
  const [showBackground, setShowBackground] = useState(false)
  const [variant, setVariant] = useState<'dark' | 'light'>('dark')
  
  useEffect(() => {
    const isActive = currentTheme.auroraBackground === true
    setShowBackground(isActive)
    
    if (!isActive) return
    
    // Detect variant based on theme
    const foregroundHsl = currentTheme.colors.foreground.split(' ')
    const lightness = parseFloat(foregroundHsl[foregroundHsl.length - 1]?.replace('%', '') || '0')
    const isLightTheme = lightness < 50
    setVariant(isLightTheme ? 'light' : 'dark')
  }, [currentTheme])
  
  if (!showBackground) {
    return null
  }

  const containerStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100vw',
    height: capabilities.isMobile ? '-webkit-fill-available' : '100vh',
    minHeight: capabilities.isMobile ? '-webkit-fill-available' : '100vh',
    minWidth: '100vw',
    zIndex: 0,
  }

  // Use optimized CSS version for low-end devices
  if (capabilities.isLowEndDevice || !capabilities.supportsHardwareAcceleration) {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none" style={containerStyle}>
        <CSSAuroraBackground variant={variant} />
      </div>
    )
  }

  // Use full AuroraBackground for capable devices
  return (
    <AuroraBackground 
      className="fixed inset-0 z-0 pointer-events-none" 
      showRadialGradient={true}
      variant={variant}
      style={containerStyle}
    />
  )
}




