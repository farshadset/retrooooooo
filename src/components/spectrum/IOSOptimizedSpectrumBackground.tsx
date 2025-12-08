'use client'

import { useEffect, useRef } from 'react'

interface IOSOptimizedSpectrumBackgroundProps {
  colors: string[]
  speed?: number
}

/**
 * iOS-optimized Spectrum Background
 * Uses pure CSS animations with hardware acceleration
 * Optimized specifically for iOS Safari performance
 * - Minimal animations (only transform and opacity)
 * - Longer durations for smoother performance
 * - Hardware acceleration with translateZ(0)
 * - Reduced complexity for better battery life
 */
export function IOSOptimizedSpectrumBackground({ 
  colors, 
  speed = 0.15 
}: IOSOptimizedSpectrumBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const styleRef = useRef<HTMLStyleElement | null>(null)
  
  useEffect(() => {
    if (!containerRef.current || typeof document === 'undefined') return
    
    const styleId = 'ios-spectrum-optimized'
    let styleElement = document.getElementById(styleId) as HTMLStyleElement
    
    if (!styleElement) {
      styleElement = document.createElement('style')
      styleElement.id = styleId
      document.head.appendChild(styleElement)
    }
    
    styleRef.current = styleElement
    
    // Optimized animation duration for iOS (longer = smoother, less CPU)
    // Minimum 8s for smooth performance on iOS
    const baseDuration = Math.max(20 / speed, 8)
    const animationDuration = `${baseDuration}s`
    const pulseDuration = `${baseDuration * 1.5}s`
    
    const safeColors = colors.length > 0 ? colors : ['#ff6b9d', '#c084fc', '#60a5fa', '#34d399']
    
    // iOS-optimized CSS with hardware acceleration
    // Only using transform and opacity for best performance
    styleElement.textContent = `
      @keyframes ios-spectrum-gradient {
        0% {
          background-position: 0% 50%;
        }
        50% {
          background-position: 100% 50%;
        }
        100% {
          background-position: 0% 50%;
        }
      }
      
      @keyframes ios-spectrum-pulse {
        0%, 100% {
          opacity: 0.6;
          transform: translateZ(0) scale(1);
        }
        50% {
          opacity: 0.9;
          transform: translateZ(0) scale(1.02);
        }
      }
      
      .ios-spectrum-container {
        background: linear-gradient(
          135deg,
          ${safeColors[0] || '#ff6b9d'},
          ${safeColors[1] || '#c084fc'},
          ${safeColors[2] || '#60a5fa'},
          ${safeColors[3] || safeColors[0] || '#34d399'}
        );
        background-size: 300% 300%;
        animation: ios-spectrum-gradient ${animationDuration} ease-in-out infinite;
        will-change: background-position;
        transform: translateZ(0);
        -webkit-transform: translateZ(0);
        -webkit-backface-visibility: hidden;
        backface-visibility: hidden;
        -webkit-perspective: 1000px;
        perspective: 1000px;
      }
      
      .ios-spectrum-overlay {
        background: radial-gradient(
          circle at 50% 50%,
          ${safeColors[1] || '#c084fc'}30,
          transparent 60%
        );
        animation: ios-spectrum-pulse ${pulseDuration} ease-in-out infinite;
        will-change: opacity, transform;
        transform: translateZ(0);
        -webkit-transform: translateZ(0);
        -webkit-backface-visibility: hidden;
        backface-visibility: hidden;
      }
    `
    
    return () => {
      if (styleRef.current && styleRef.current.parentNode) {
        styleRef.current.parentNode.removeChild(styleRef.current)
      }
    }
  }, [colors, speed])
  
  if (!colors || colors.length === 0) {
    return null
  }
  
  return (
    <div
      ref={containerRef}
      className="ios-spectrum-container w-full h-full"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        isolation: 'isolate', // Create new stacking context for better performance
      }}
    >
      <div className="ios-spectrum-overlay absolute inset-0" />
    </div>
  )
}
