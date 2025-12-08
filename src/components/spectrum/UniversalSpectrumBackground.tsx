'use client'

import { useTheme } from '@/contexts/ThemeContext'
import { useEffect, useState, lazy, Suspense } from 'react'
import { ColorBendsErrorBoundary } from './ColorBendsErrorBoundary'
import { useDeviceCapabilities } from '@/hooks/useDeviceCapabilities'
import { SafariSpectrumFallback } from './SafariSpectrumFallback'
import { CSSSpectrumBackground } from './CSSSpectrumBackground'
import { IOSOptimizedSpectrumBackground } from './IOSOptimizedSpectrumBackground'

// Only lazy load ColorBends for devices that support WebGL
// Type definition for ColorBends props (matching the actual component interface)
interface ColorBendsProps {
  className?: string
  style?: React.CSSProperties
  rotation?: number
  speed?: number
  colors?: string[]
  transparent?: boolean
  autoRotate?: number
  scale?: number
  frequency?: number
  warpStrength?: number
  mouseInfluence?: number
  parallax?: number
  noise?: number
}

// Type-safe lazy loading of ColorBends
// We'll create the lazy component conditionally at runtime
const getColorBendsComponent = (): React.LazyExoticComponent<React.ComponentType<ColorBendsProps>> | null => {
  if (typeof window === 'undefined') {
    return null
  }
  
  // چک Safari iOS قبل از WebGL - هرگز WebGL را در Safari iOS لود نکن
  try {
    const userAgent = navigator.userAgent
    const isIOS = /iPad|iPhone|iPod/.test(userAgent) || 
                 (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    const isSafari = /^((?!chrome|android).)*safari/i.test(userAgent) ||
                    (userAgent.includes('Safari') && !userAgent.includes('Chrome'))
    
    if (isSafari && isIOS) {
      // Safari iOS: هرگز WebGL را لود نکن
      return null
    }
  } catch (e) {
    // اگر چک userAgent fail کرد، ادامه بده (احتیاط)
  }
  
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    if (gl) {
      // WebGL is supported - lazy load the component
      // Type assertion needed because lazy returns LazyExoticComponent<any>
      return lazy(() => import('./ColorBends').then(module => ({ default: module.default }))) as React.LazyExoticComponent<React.ComponentType<ColorBendsProps>>
    }
  } catch (e) {
    // Error checking WebGL
  }
  
  return null
}

// Store the lazy component
const ColorBendsLazy = getColorBendsComponent()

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

/**
 * Universal Spectrum Background
 * Automatically selects the best rendering method based on device capabilities:
 * - WebGL for modern powerful devices
 * - CSS animations for mid-range devices
 * - Static gradients for low-end devices
 */
export function UniversalSpectrumBackground() {
  const { currentTheme } = useTheme()
  const capabilities = useDeviceCapabilities()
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

    if (!isActive) return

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
    } else {
      // Reset to default values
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
    }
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

  const innerStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    minHeight: '100%',
    minWidth: '100vw',
  }

  // Render based on device capabilities
  switch (capabilities.recommendedBackgroundType) {
    case 'webgl':
      // Safari iOS هرگز نباید به WebGL برسد، اما برای اطمینان چک می‌کنیم
      if (capabilities.isSafari && capabilities.isIOS) {
        // Use iOS-optimized version for better performance
        return (
          <div className="fixed inset-0 z-0 pointer-events-none" style={containerStyle}>
            <div className="w-full h-full" style={innerStyle}>
              <IOSOptimizedSpectrumBackground colors={config.colors} speed={config.speed} />
            </div>
          </div>
        )
      }
      // WebGL for modern powerful devices
      if (ColorBendsLazy && capabilities.supportsWebGL) {
        // Render WebGL version - use the lazy component directly
        const WebGLColorBends = ColorBendsLazy
        return (
          <div className="fixed inset-0 z-0 pointer-events-none" style={containerStyle}>
            <div className="w-full h-full" style={innerStyle}>
              <ColorBendsErrorBoundary
                fallback={<CSSSpectrumBackground colors={config.colors} speed={config.speed} />}
              >
                <Suspense fallback={<CSSSpectrumBackground colors={config.colors} speed={config.speed} />}>
                  <WebGLColorBends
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
                    transparent={true}
                  />
                </Suspense>
              </ColorBendsErrorBoundary>
            </div>
          </div>
        )
      }
      // Fallback to CSS if WebGL not available
      return (
        <div className="fixed inset-0 z-0 pointer-events-none" style={containerStyle}>
          <div className="w-full h-full" style={innerStyle}>
            <CSSSpectrumBackground colors={config.colors} speed={config.speed} />
          </div>
        </div>
      )

    case 'css':
      // CSS animations for mid-range devices
      if (capabilities.isSafari && capabilities.isIOS) {
        // Use iOS-optimized version for better performance
        return (
          <div className="fixed inset-0 z-0 pointer-events-none" style={containerStyle}>
            <div className="w-full h-full" style={innerStyle}>
              <IOSOptimizedSpectrumBackground colors={config.colors} speed={config.speed} />
            </div>
          </div>
        )
      }
      if (capabilities.isSafari) {
        return (
          <div className="fixed inset-0 z-0 pointer-events-none" style={containerStyle}>
            <div className="w-full h-full" style={innerStyle}>
              <SafariSpectrumFallback colors={config.colors} speed={config.speed} />
            </div>
          </div>
        )
      }
      return (
        <div className="fixed inset-0 z-0 pointer-events-none" style={containerStyle}>
          <div className="w-full h-full" style={innerStyle}>
            <CSSSpectrumBackground colors={config.colors} speed={config.speed} />
          </div>
        </div>
      )

    case 'static':
    default:
      // For iOS Safari, use optimized version instead of static
      if (capabilities.isSafari && capabilities.isIOS) {
        return (
          <div className="fixed inset-0 z-0 pointer-events-none" style={containerStyle}>
            <div className="w-full h-full" style={innerStyle}>
              <IOSOptimizedSpectrumBackground colors={config.colors} speed={config.speed} />
            </div>
          </div>
        )
      }
      // Static gradient for other low-end devices
      return (
        <div className="fixed inset-0 z-0 pointer-events-none" style={containerStyle}>
          <div 
            className="w-full h-full"
            style={{
              ...innerStyle,
              background: `linear-gradient(135deg, ${config.colors[0] || '#ff6b9d'}, ${config.colors[1] || '#c084fc'}, ${config.colors[2] || '#60a5fa'})`,
            }}
          />
        </div>
      )
  }
}

