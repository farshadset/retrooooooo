'use client'

import { useEffect, useRef } from 'react'

interface CSSSpectrumBackgroundProps {
  colors: string[]
  speed?: number
}

/**
 * CSS-based animated gradient background
 * Works on all devices with CSS animation support
 * Optimized for performance with hardware acceleration
 */
export function CSSSpectrumBackground({ colors, speed = 0.15 }: CSSSpectrumBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  
  useEffect(() => {
    if (!containerRef.current || typeof document === 'undefined') return
    
    const styleId = 'css-spectrum-animation'
    let styleElement = document.getElementById(styleId) as HTMLStyleElement
    
    if (!styleElement) {
      styleElement = document.createElement('style')
      styleElement.id = styleId
      document.head.appendChild(styleElement)
    }
    
    const animationDurationSeconds = Math.max(15 / speed, 5)
    const animationDuration = `${animationDurationSeconds}s`
    const pulseDuration = `${animationDurationSeconds * 2}s`
    const safeColors = colors.length > 0 ? colors : ['#ff6b9d', '#c084fc', '#60a5fa', '#34d399']
    
    styleElement.textContent = `
      @keyframes css-spectrum-gradient {
        0% {
          background-position: 0% 50%;
        }
        25% {
          background-position: 100% 50%;
        }
        50% {
          background-position: 100% 100%;
        }
        75% {
          background-position: 0% 100%;
        }
        100% {
          background-position: 0% 50%;
        }
      }
      
      @keyframes css-spectrum-pulse {
        0%, 100% {
          opacity: 0.8;
          transform: scale(1);
        }
        50% {
          opacity: 1;
          transform: scale(1.05);
        }
      }
      
      .css-spectrum-container {
        background: linear-gradient(
          135deg,
          ${safeColors[0] || '#ff6b9d'},
          ${safeColors[1] || '#c084fc'},
          ${safeColors[2] || '#60a5fa'},
          ${safeColors[3] || safeColors[0] || '#34d399'}
        );
        background-size: 400% 400%;
        animation: css-spectrum-gradient ${animationDuration} ease infinite;
        will-change: background-position;
        transform: translateZ(0);
        -webkit-transform: translateZ(0);
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
      }
      
      .css-spectrum-overlay {
        background: 
          radial-gradient(circle at 30% 50%, ${safeColors[1] || '#c084fc'}40, transparent 50%),
          radial-gradient(circle at 70% 80%, ${safeColors[2] || '#60a5fa'}40, transparent 50%),
          radial-gradient(circle at 50% 20%, ${safeColors[0] || '#ff6b9d'}30, transparent 50%);
        animation: css-spectrum-pulse ${pulseDuration} ease-in-out infinite;
        mix-blend-mode: overlay;
        will-change: opacity, transform;
        transform: translateZ(0);
        -webkit-transform: translateZ(0);
      }
    `
    
    return () => {
      const style = document.getElementById(styleId)
      if (style) {
        style.remove()
      }
    }
  }, [colors, speed])
  
  if (!colors || colors.length === 0) {
    return null
  }
  
  return (
    <div
      ref={containerRef}
      className="css-spectrum-container w-full h-full"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      <div className="css-spectrum-overlay absolute inset-0" />
    </div>
  )
}

