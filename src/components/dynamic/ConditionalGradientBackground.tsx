'use client'

import { useTheme } from '@/contexts/ThemeContext'
import { BackgroundGradientAnimation } from '@/components/ui/background-gradient-animation'
import { useEffect, useState } from 'react'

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

export function ConditionalGradientBackground() {
  const { currentTheme } = useTheme()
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
        interactive: currentTheme.gradientConfig.interactive ?? false,
        speed: currentTheme.gradientConfig.speed ?? 1.0,
        maxDistance: currentTheme.gradientConfig.maxDistance ?? 400,
        numberOfCircles: Math.min(currentTheme.gradientConfig.numberOfCircles ?? 3, 5),
      }
      setConfig(newConfig)

    if (process.env.NODE_ENV === 'development' && isActive) {
        console.log('🌈 Gradient Background: Active', newConfig)
    }
    } else if (isActive) {
      // Reset to default values if no config is provided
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
        interactive: false,
        speed: 1.0,
        maxDistance: 400,
        numberOfCircles: 3,
      })
      if (process.env.NODE_ENV === 'development') {
        console.log('🌈 Gradient Background: Active (using default config)')
      }
    }
  }, [currentTheme])
  
  // فقط اگر gradientBackground فعال باشد، بک‌گراند را نمایش بده
  if (!showBackground) {
    return null
  }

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

