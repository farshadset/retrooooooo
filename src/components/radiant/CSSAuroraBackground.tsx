'use client'

import { useEffect, useRef } from 'react'

interface CSSAuroraBackgroundProps {
  variant?: 'dark' | 'light'
}

/**
 * Lightweight CSS-only Aurora Background
 * Optimized for low-end devices and older browsers
 */
export function CSSAuroraBackground({ variant = 'dark' }: CSSAuroraBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const isLight = variant === 'light'
  
  useEffect(() => {
    if (!containerRef.current || typeof document === 'undefined') return
    
    const styleId = 'css-aurora-animation'
    let styleElement = document.getElementById(styleId) as HTMLStyleElement
    
    if (!styleElement) {
      styleElement = document.createElement('style')
      styleElement.id = styleId
      document.head.appendChild(styleElement)
    }
    
    styleElement.textContent = `
      @keyframes css-aurora-move {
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
      
      .css-aurora-container {
        background: ${isLight 
          ? 'linear-gradient(135deg, hsl(45, 20%, 92%), hsl(45, 20%, 94%))' 
          : 'linear-gradient(135deg, hsl(240, 20%, 8%), hsl(240, 20%, 10%))'
        };
        position: relative;
        overflow: hidden;
      }
      
      .css-aurora-effect {
        background: ${isLight
          ? 'linear-gradient(100deg, rgba(59, 130, 246, 0.3) 10%, rgba(99, 102, 241, 0.2) 15%, rgba(147, 51, 234, 0.2) 20%, rgba(59, 130, 246, 0.3) 25%)'
          : 'linear-gradient(100deg, rgba(37, 99, 235, 0.4) 12%, rgba(79, 70, 229, 0.3) 18%, rgba(147, 51, 234, 0.3) 22%, rgba(37, 99, 235, 0.4) 28%)'
        };
        background-size: 250% 180%;
        animation: css-aurora-move 20s ease infinite;
        will-change: background-position;
        transform: translateZ(0);
        -webkit-transform: translateZ(0);
        filter: blur(6px);
      }
    `
    
    return () => {
      const style = document.getElementById(styleId)
      if (style) {
        style.remove()
      }
    }
  }, [isLight])
  
  return (
    <div
      ref={containerRef}
      className="css-aurora-container w-full h-full"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
      }}
    >
      <div className="css-aurora-effect absolute inset-0" />
    </div>
  )
}




