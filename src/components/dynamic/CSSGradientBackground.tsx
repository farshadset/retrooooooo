'use client'

import { useEffect, useRef } from 'react'

interface CSSGradientBackgroundProps {
  gradientStart: string
  gradientEnd: string
  colors: string[]
  speed?: number
  numberOfCircles?: number
}

/**
 * Lightweight CSS-only Gradient Background
 * Optimized for low-end devices and older browsers
 */
export function CSSGradientBackground({ 
  gradientStart, 
  gradientEnd, 
  colors, 
  speed = 1.0,
  numberOfCircles = 3 
}: CSSGradientBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  
  useEffect(() => {
    if (!containerRef.current || typeof document === 'undefined') return
    
    const styleId = 'css-gradient-animation'
    let styleElement = document.getElementById(styleId) as HTMLStyleElement
    
    if (!styleElement) {
      styleElement = document.createElement('style')
      styleElement.id = styleId
      document.head.appendChild(styleElement)
    }
    
    const animationDurationSeconds = 18 / speed
    const animationDuration = `${animationDurationSeconds}s`
    const delay1 = `${animationDurationSeconds / 3}s`
    const delay2 = `${animationDurationSeconds * 2 / 3}s`
    const safeColors = colors.length > 0 ? colors : ['60, 175, 163', '237, 86, 59', '102, 219, 255']
    
    styleElement.textContent = `
      @keyframes css-gradient-move {
        0%, 100% {
          transform: translate(0, 0) scale(1);
        }
        25% {
          transform: translate(200px, -150px) scale(1.1);
        }
        50% {
          transform: translate(-180px, 170px) scale(0.9);
        }
        75% {
          transform: translate(150px, 100px) scale(1.05);
        }
      }
      
      .css-gradient-container {
        background: linear-gradient(40deg, ${gradientStart}, ${gradientEnd});
        position: relative;
        overflow: hidden;
      }
      
      .css-gradient-circle {
        position: absolute;
        border-radius: 50%;
        filter: blur(40px);
        opacity: 0.7;
        animation: css-gradient-move ${animationDuration} ease-in-out infinite;
        will-change: transform;
        transform: translateZ(0);
        -webkit-transform: translateZ(0);
      }
      
      .css-gradient-circle-1 {
        width: 300px;
        height: 300px;
        background: radial-gradient(circle, rgba(${safeColors[0] || '60, 175, 163'}, 0.8), transparent);
        animation-delay: 0s;
      }
      
      .css-gradient-circle-2 {
        width: 250px;
        height: 250px;
        background: radial-gradient(circle, rgba(${safeColors[1] || '237, 86, 59'}, 0.8), transparent);
        animation-delay: ${delay1};
        top: 50%;
        left: 50%;
      }
      
      .css-gradient-circle-3 {
        width: 280px;
        height: 280px;
        background: radial-gradient(circle, rgba(${safeColors[2] || '102, 219, 255'}, 0.8), transparent);
        animation-delay: ${delay2};
        top: 20%;
        left: 70%;
      }
    `
    
    return () => {
      const style = document.getElementById(styleId)
      if (style) {
        style.remove()
      }
    }
  }, [gradientStart, gradientEnd, colors, speed, numberOfCircles])
  
  return (
    <div
      ref={containerRef}
      className="css-gradient-container w-full h-full"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
      }}
    >
      {numberOfCircles >= 1 && (
        <div className="css-gradient-circle css-gradient-circle-1" style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
      )}
      {numberOfCircles >= 2 && (
        <div className="css-gradient-circle css-gradient-circle-2" style={{ transform: 'translate(-50%, -50%)' }} />
      )}
      {numberOfCircles >= 3 && (
        <div className="css-gradient-circle css-gradient-circle-3" style={{ transform: 'translate(-50%, -50%)' }} />
      )}
    </div>
  )
}

