'use client'

import { useTheme } from '@/contexts/ThemeContext'
import DarkVeil from './DarkVeil'
import { useEffect, useState } from 'react'

interface DarkVeilConfig {
  speed: number
  hueShift: number
  noiseIntensity: number
  scanlineFrequency: number
  scanlineIntensity: number
  warpAmount: number
}

export function ConditionalDarkVeilBackground() {
  const { currentTheme } = useTheme()
  const [showBackground, setShowBackground] = useState(false)
  const [config, setConfig] = useState<DarkVeilConfig>({
    speed: 1,
    hueShift: 350,
    noiseIntensity: 0,
    scanlineFrequency: 0.5,
    scanlineIntensity: 0,
    warpAmount: 4.6,
  })

  useEffect(() => {
    const isActive = currentTheme.darkVeilBackground === true
    setShowBackground(isActive)

    if (currentTheme.darkVeilConfig) {
      const newConfig = {
        speed: currentTheme.darkVeilConfig.speed ?? 1,
        hueShift: currentTheme.darkVeilConfig.hueShift ?? 350,
        noiseIntensity: currentTheme.darkVeilConfig.noiseIntensity ?? 0,
        scanlineFrequency: currentTheme.darkVeilConfig.scanlineFrequency ?? 0.5,
        scanlineIntensity: currentTheme.darkVeilConfig.scanlineIntensity ?? 0,
        warpAmount: currentTheme.darkVeilConfig.warpAmount ?? 4.6,
      }
      setConfig(newConfig)

      if (process.env.NODE_ENV === 'development' && isActive) {
        console.log('💨 DarkVeil Background: Active', newConfig)
      }
    } else if (isActive) {
      if (process.env.NODE_ENV === 'development') {
        console.log('💨 DarkVeil Background: Active (using default config)')
      }
    }
  }, [currentTheme])

  if (!showBackground) {
    return null
  }

  return (
    <div className="fixed inset-0 z-0 pointer-events-none w-full h-full">
      <DarkVeil
        speed={config.speed}
        hueShift={config.hueShift}
        noiseIntensity={config.noiseIntensity}
        scanlineFrequency={config.scanlineFrequency}
        scanlineIntensity={config.scanlineIntensity}
        warpAmount={config.warpAmount}
        resolutionScale={1}
      />
    </div>
  )
}

