'use client'

import { useEffect, useRef } from 'react'

interface SafariSpectrumFallbackProps {
  colors: string[]
  speed?: number
}

/**
 * CSS-based animated gradient fallback for Spectrum Background in Safari
 * Provides similar visual effect to WebGL version but using CSS animations
 */
export function SafariSpectrumFallback({ colors, speed = 0.15 }: SafariSpectrumFallbackProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  
  useEffect(() => {
    if (!containerRef.current) return
    
    // Create CSS keyframes dynamically for smooth color transitions
    const styleId = 'safari-spectrum-animation'
    let styleElement = document.getElementById(styleId) as HTMLStyleElement
    
    if (!styleElement) {
      styleElement = document.createElement('style')
      styleElement.id = styleId
      document.head.appendChild(styleElement)
    }
    
    // Generate keyframes for smooth gradient animation
    const animationDurationSeconds = Math.max(15 / speed, 5) // Adjust based on speed prop, minimum 5s
    const animationDuration = `${animationDurationSeconds}s`
    const rotateDuration = `${animationDurationSeconds * 2}s`
    
    styleElement.textContent = `
      @keyframes safari-spectrum-gradient {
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
      
      @keyframes safari-spectrum-rotate {
        0% {
          transform: rotate(0deg) scale(1);
        }
        25% {
          transform: rotate(90deg) scale(1.1);
        }
        50% {
          transform: rotate(180deg) scale(1);
        }
        75% {
          transform: rotate(270deg) scale(1.1);
        }
        100% {
          transform: rotate(360deg) scale(1);
        }
      }
      
      .safari-spectrum-container {
        background: linear-gradient(
          135deg,
          ${colors[0] || '#ff6b9d'},
          ${colors[1] || '#c084fc'},
          ${colors[2] || '#60a5fa'},
          ${colors[3] || colors[0] || '#34d399'}
        );
        background-size: 400% 400%;
        animation: safari-spectrum-gradient ${animationDuration} ease infinite;
        will-change: background-position;
        transform: translateZ(0);
        -webkit-transform: translateZ(0);
      }
      
      .safari-spectrum-overlay {
        background: radial-gradient(
          circle at 30% 50%,
          ${colors[1] || '#c084fc'}40,
          transparent 50%
        ),
        radial-gradient(
          circle at 70% 80%,
          ${colors[2] || '#60a5fa'}40,
          transparent 50%
        ),
        radial-gradient(
          circle at 50% 20%,
          ${colors[0] || '#ff6b9d'}30,
          transparent 50%
        );
        animation: safari-spectrum-rotate ${rotateDuration} linear infinite;
        mix-blend-mode: overlay;
        will-change: transform;
        transform: translateZ(0);
        -webkit-transform: translateZ(0);
      }
    `
    
    return () => {
      // Cleanup on unmount
      const style = document.getElementById(styleId)
      if (style) {
        style.remove()
      }
    }
  }, [colors, speed])
  
  // Early return if colors are not available
  if (!colors || colors.length === 0) {
    return null
  }
  
  return (
    <div
      ref={containerRef}
      className="safari-spectrum-container w-full h-full"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      <div className="safari-spectrum-overlay absolute inset-0" />
      {/* Additional layers for depth */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${colors[0] || '#ff6b9d'}20, transparent 70%)`,
          mixBlendMode: 'screen',
          animation: 'safari-spectrum-rotate 20s linear infinite reverse',
        }}
      />
    </div>
  )
}

