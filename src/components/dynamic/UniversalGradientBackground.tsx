'use client'

import { useTheme } from '@/contexts/ThemeContext'
import { useEffect, useState } from 'react'
import { useDeviceCapabilities } from '@/hooks/useDeviceCapabilities'
import { BackgroundGradientAnimation } from '@/components/ui/background-gradient-animation'
import { CSSGradientBackground } from './CSSGradientBackground'
import { IOSOptimizedGradientBackground } from './IOSOptimizedGradientBackground'

interface GradientConfig {
  gradientBackgroundStart: string
  gradientBackgroundEnd: string
  firstColor: string
  secondColor: string
  thirdColor: string
  fourthColor: string
  fifthColor: string
  pointerColor: string
  size: string
  blendingValue: string
  interactive: boolean
  speed: number
  maxDistance: number
  numberOfCircles: number
}

/**
 * Universal Gradient Background
 * Automatically selects the best rendering method based on device capabilities
 */
export function UniversalGradientBackground() {
  const { currentTheme } = useTheme()
  const capabilities = useDeviceCapabilities()
  const [showBackground, setShowBackground] = useState(false)
  const [config, setConfig] = useState<GradientConfig>({
    gradientBackgroundStart: "rgb(220, 194, 132)",
    gradientBackgroundEnd: "rgb(226, 163, 111)",
    firstColor: "60, 175, 163",
    secondColor: "237, 86, 59",
    thirdColor: "102, 219, 255",
    fourthColor: "200, 50, 50",
    fifthColor: "180, 180, 50",
    pointerColor: "140, 100, 255",
    size: "80%",
    blendingValue: "soft-light",
    interactive: false,
    speed: 1.0,
    maxDistance: 400,
    numberOfCircles: 3,
  })
  
  useEffect(() => {
    const isActive = currentTheme.gradientBackground === true
    setShowBackground(isActive)
    
    if (!isActive) return
    
    // Disable interactive mode on mobile and low-end devices
    const shouldBeInteractive = !capabilities.isMobile && !capabilities.isLowEndDevice
    
    if (currentTheme.gradientConfig) {
      const newConfig = {
        gradientBackgroundStart: currentTheme.gradientConfig.gradientBackgroundStart ?? "rgb(220, 194, 132)",
        gradientBackgroundEnd: currentTheme.gradientConfig.gradientBackgroundEnd ?? "rgb(226, 163, 111)",
        firstColor: currentTheme.gradientConfig.firstColor ?? "60, 175, 163",
        secondColor: currentTheme.gradientConfig.secondColor ?? "237, 86, 59",
        thirdColor: currentTheme.gradientConfig.thirdColor ?? "102, 219, 255",
        fourthColor: currentTheme.gradientConfig.fourthColor ?? "200, 50, 50",
        fifthColor: currentTheme.gradientConfig.fifthColor ?? "180, 180, 50",
        pointerColor: currentTheme.gradientConfig.pointerColor ?? "140, 100, 255",
        size: currentTheme.gradientConfig.size ?? "80%",
        blendingValue: currentTheme.gradientConfig.blendingValue ?? "soft-light",
        interactive: shouldBeInteractive && (currentTheme.gradientConfig.interactive ?? false),
        speed: currentTheme.gradientConfig.speed ?? 1.0,
        maxDistance: currentTheme.gradientConfig.maxDistance ?? 400,
        numberOfCircles: Math.min(currentTheme.gradientConfig.numberOfCircles ?? 3, capabilities.isLowEndDevice ? 3 : 5),
      }
      setConfig(newConfig)
    } else {
      setConfig({
        gradientBackgroundStart: "rgb(220, 194, 132)",
        gradientBackgroundEnd: "rgb(226, 163, 111)",
        firstColor: "60, 175, 163",
        secondColor: "237, 86, 59",
        thirdColor: "102, 219, 255",
        fourthColor: "200, 50, 50",
        fifthColor: "180, 180, 50",
        pointerColor: "140, 100, 255",
        size: "80%",
        blendingValue: "soft-light",
        interactive: shouldBeInteractive,
        speed: 1.0,
        maxDistance: 400,
        numberOfCircles: capabilities.isLowEndDevice ? 3 : 3,
      })
    }
  }, [currentTheme, capabilities])
  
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

  // Safari iOS همیشه از iOS-optimized version استفاده می‌کند برای جلوگیری از کرش
  if (capabilities.isSafari && capabilities.isIOS) {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none" style={containerStyle}>
        <IOSOptimizedGradientBackground 
          gradientStart={config.gradientBackgroundStart}
          gradientEnd={config.gradientBackgroundEnd}
          colors={[
            config.firstColor,
            config.secondColor,
            config.thirdColor,
          ]}
          speed={config.speed}
          numberOfCircles={Math.min(config.numberOfCircles, 2)} // Max 2 for iOS
        />
      </div>
    )
  }

  // Use lightweight CSS version for low-end devices
  if (capabilities.isLowEndDevice || !capabilities.supportsHardwareAcceleration) {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none" style={containerStyle}>
        <CSSGradientBackground 
          gradientStart={config.gradientBackgroundStart}
          gradientEnd={config.gradientBackgroundEnd}
          colors={[
            config.firstColor,
            config.secondColor,
            config.thirdColor,
          ]}
          speed={config.speed}
          numberOfCircles={Math.min(config.numberOfCircles, 3)}
        />
      </div>
    )
  }

  // Use full BackgroundGradientAnimation for capable devices
  return (
    <BackgroundGradientAnimation
      containerClassName="fixed inset-0 z-0 pointer-events-none"
      className="pointer-events-none"
      gradientBackgroundStart={config.gradientBackgroundStart}
      gradientBackgroundEnd={config.gradientBackgroundEnd}
      firstColor={config.firstColor}
      secondColor={config.secondColor}
      thirdColor={config.thirdColor}
      fourthColor={config.fourthColor}
      fifthColor={config.fifthColor}
      pointerColor={config.pointerColor}
      size={config.size}
      blendingValue={config.blendingValue}
      speed={config.speed}
      maxDistance={config.maxDistance}
      numberOfCircles={config.numberOfCircles}
      interactive={config.interactive}
    />
  )
}

