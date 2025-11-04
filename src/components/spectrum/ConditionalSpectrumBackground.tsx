'use client'

import { useTheme } from '@/contexts/ThemeContext'
import ColorBends from './ColorBends'
import { useEffect, useState } from 'react'

interface SpectrumConfig {
  colors: string[]
  rotation: number
  autoRotate: number
  speed: number
  scale: number
  frequency: number
  warpStrength: number
  mouseInfluence: number
  parallax: number
  noise: number
}

export function ConditionalSpectrumBackground() {
  const { currentTheme } = useTheme()
  const [showBackground, setShowBackground] = useState(false)
  const [config, setConfig] = useState<SpectrumConfig>({
    colors: ['#ff6b9d', '#c084fc', '#60a5fa', '#34d399'],
    rotation: 0,
    autoRotate: 0,
    speed: 0.15,
    scale: 1.2,
    frequency: 0.8,
    warpStrength: 0.6,
    mouseInfluence: 0.8,
    parallax: 0.4,
    noise: 0.05,
  })

  useEffect(() => {
    const isActive = currentTheme.spectrumBackground === true
    setShowBackground(isActive)

    if (currentTheme.spectrumConfig) {
      const newConfig = {
        colors: currentTheme.spectrumConfig.colors ?? ['#ff6b9d', '#c084fc', '#60a5fa', '#34d399'],
        rotation: currentTheme.spectrumConfig.rotation ?? 0,
        autoRotate: currentTheme.spectrumConfig.autoRotate ?? 0,
        speed: currentTheme.spectrumConfig.speed ?? 0.15,
        scale: currentTheme.spectrumConfig.scale ?? 1.2,
        frequency: currentTheme.spectrumConfig.frequency ?? 0.8,
        warpStrength: currentTheme.spectrumConfig.warpStrength ?? 0.6,
        mouseInfluence: currentTheme.spectrumConfig.mouseInfluence ?? 0.8,
        parallax: currentTheme.spectrumConfig.parallax ?? 0.4,
        noise: currentTheme.spectrumConfig.noise ?? 0.05,
      }
      setConfig(newConfig)

      if (process.env.NODE_ENV === 'development' && isActive) {
        console.log('🌈 Spectrum Background: Active', newConfig)
      }
    } else if (isActive) {
      // Reset to default values if no config is provided
      setConfig({
        colors: ['#ff6b9d', '#c084fc', '#60a5fa', '#34d399'],
        rotation: 0,
        autoRotate: 0,
        speed: 0.15,
        scale: 1.2,
        frequency: 0.8,
        warpStrength: 0.6,
        mouseInfluence: 0.8,
        parallax: 0.4,
        noise: 0.05,
      })
      if (process.env.NODE_ENV === 'development') {
        console.log('🌈 Spectrum Background: Active (using default config)')
      }
    }
  }, [currentTheme])

  if (!showBackground) {
    return null
  }

  return (
    <div className="fixed inset-0 z-0 pointer-events-none w-full h-full flex items-center justify-center">
      <div className="w-full h-full">
        <ColorBends
          colors={config.colors}
          rotation={config.rotation}
          autoRotate={config.autoRotate}
          speed={config.speed}
          scale={config.scale}
          frequency={config.frequency}
          warpStrength={config.warpStrength}
          mouseInfluence={config.mouseInfluence}
          parallax={config.parallax}
          noise={config.noise}
          transparent
        />
      </div>
    </div>
  )
}

