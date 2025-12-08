'use client'

import { useEffect, useRef } from 'react'

interface IOSOptimizedGradientBackgroundProps {
  gradientStart: string
  gradientEnd: string
  colors: string[]
  speed?: number
  numberOfCircles?: number
}

/**
 * iOS-optimized Gradient Background
 * Uses pure CSS animations with minimal elements for maximum performance
 * Optimized specifically for iOS Safari:
 * - Maximum 2 circles (reduced from 3-5)
 * - Longer animation durations (smoother, less CPU)
 * - Hardware acceleration with translateZ(0)
 * - Only transform animations (no layout changes)
 * - Reduced blur for better performance
 */
export function IOSOptimizedGradientBackground({ 
  gradientStart, 
  gradientEnd, 
  colors, 
  speed = 1.0,
  numberOfCircles = 2 // Reduced for iOS performance
}: IOSOptimizedGradientBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const styleRef = useRef<HTMLStyleElement | null>(null)
  
  useEffect(() => {
    if (!containerRef.current || typeof document === 'undefined') return
    
    const styleId = 'ios-gradient-optimized'
    let styleElement = document.getElementById(styleId) as HTMLStyleElement
    
    if (!styleElement) {
      styleElement = document.createElement('style')
      styleElement.id = styleId
      document.head.appendChild(styleElement)
    }
    
    styleRef.current = styleElement
    
    // Optimized for iOS: longer duration = smoother, less CPU
    // Minimum 10s for smooth performance
    const baseDuration = Math.max(25 / speed, 10)
    const animationDuration = `${baseDuration}s`
    const delay1 = `${baseDuration * 0.4}s`
    
    const safeColors = colors.length > 0 ? colors : ['60, 175, 163', '237, 86, 59', '102, 219, 255']
    const circleCount = Math.min(numberOfCircles, 2) // Max 2 circles for iOS
    
    // iOS-optimized CSS animations
    // Only using transform for hardware acceleration
    styleElement.textContent = `
      @keyframes ios-gradient-move {
        0%, 100% {
          transform: translateZ(0) translate(0, 0) scale(1);
        }
        33% {
          transform: translateZ(0) translate(150px, -100px) scale(1.05);
        }
        66% {
          transform: translateZ(0) translate(-120px, 120px) scale(0.95);
        }
      }
      
      .ios-gradient-container {
        background: linear-gradient(40deg, ${gradientStart}, ${gradientEnd});
        position: relative;
        overflow: hidden;
        transform: translateZ(0);
        -webkit-transform: translateZ(0);
        -webkit-backface-visibility: hidden;
        backface-visibility: hidden;
      }
      
      .ios-gradient-circle {
        position: absolute;
        border-radius: 50%;
        filter: blur(50px);
        opacity: 0.6;
        animation: ios-gradient-move ${animationDuration} ease-in-out infinite;
        will-change: transform;
        transform: translateZ(0);
        -webkit-transform: translateZ(0);
        -webkit-backface-visibility: hidden;
        backface-visibility: hidden;
        pointer-events: none;
      }
      
      .ios-gradient-circle-1 {
        width: 350px;
        height: 350px;
        background: radial-gradient(circle, rgba(${safeColors[0] || '60, 175, 163'}, 0.7), transparent 70%);
        animation-delay: 0s;
        top: 50%;
        left: 50%;
      }
      
      .ios-gradient-circle-2 {
        width: 300px;
        height: 300px;
        background: radial-gradient(circle, rgba(${safeColors[1] || '237, 86, 59'}, 0.7), transparent 70%);
        animation-delay: ${delay1};
        top: 30%;
        left: 60%;
      }
    `
    
    return () => {
      if (styleRef.current && styleRef.current.parentNode) {
        styleRef.current.parentNode.removeChild(styleRef.current)
      }
    }
  }, [gradientStart, gradientEnd, colors, speed, numberOfCircles])
  
  return (
    <div
      ref={containerRef}
      className="ios-gradient-container w-full h-full"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        isolation: 'isolate',
      }}
    >
      {numberOfCircles >= 1 && (
        <div 
          className="ios-gradient-circle ios-gradient-circle-1" 
          style={{ 
            transform: 'translateZ(0) translate(-50%, -50%)',
            WebkitTransform: 'translateZ(0) translate(-50%, -50%)',
          }} 
        />
      )}
      {numberOfCircles >= 2 && (
        <div 
          className="ios-gradient-circle ios-gradient-circle-2" 
          style={{ 
            transform: 'translateZ(0) translate(-50%, -50%)',
            WebkitTransform: 'translateZ(0) translate(-50%, -50%)',
          }} 
        />
      )}
    </div>
  )
}
