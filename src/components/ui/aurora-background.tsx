"use client"

import { cn } from "@/lib/utils"
import React, { ReactNode } from "react"

interface AuroraBackgroundProps extends React.HTMLProps<HTMLDivElement> {
  children?: ReactNode
  showRadialGradient?: boolean
  variant?: 'dark' | 'light'
}

export const AuroraBackground = ({
  className,
  children,
  showRadialGradient = true,
  variant = 'dark',
  ...props
}: AuroraBackgroundProps) => {
  const isLight = variant === 'light'
  
  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center transition-bg",
        isLight 
          ? "bg-[hsl(45,20%,92%)] dark:bg-[hsl(45,20%,94%)] text-slate-950" 
          : "bg-[hsl(240,20%,8%)] text-white",
        className
      )}
      style={{
        width: '100vw',
        height: '100vh',
        minHeight: '100%',
        minWidth: '100%',
        ...props.style,
      }}
      {...props}
    >
      <div className="absolute inset-0 overflow-hidden">
        <div
          className={cn(
            `
            [--white-gradient:repeating-linear-gradient(100deg,var(--white)_0%,var(--white)_7%,var(--transparent)_10%,var(--transparent)_12%,var(--white)_16%)]
            [--dark-gradient:repeating-linear-gradient(100deg,var(--black)_0%,var(--black)_7%,var(--transparent)_10%,var(--transparent)_12%,var(--black)_16%)]
            [--aurora:repeating-linear-gradient(100deg,var(--blue-500)_10%,var(--indigo-300)_15%,var(--blue-300)_20%,var(--violet-200)_25%,var(--blue-400)_30%)]
            [--aurora-dark:repeating-linear-gradient(100deg,var(--blue-600)_12%,var(--indigo-400)_18%,var(--blue-500)_22%,var(--violet-300)_28%,var(--blue-500)_35%)]
            ${isLight 
              ? '[background-image:var(--white-gradient),var(--aurora)]' 
              : '[background-image:var(--dark-gradient),var(--aurora-dark)]'
            }
            [background-size:250%,_180%]
            [background-position:50%_50%,50%_50%]
            [filter:blur(6px)]
            after:content-[""] after:absolute after:inset-0 
            ${isLight 
              ? 'after:[background-image:var(--white-gradient),var(--aurora)]' 
              : 'after:[background-image:var(--dark-gradient),var(--aurora-dark)]'
            }
            after:[background-size:180%,_90%] 
            after:animate-aurora after:mix-blend-screen
            pointer-events-none
            absolute -inset-[10px] ${isLight ? 'opacity-50' : 'opacity-70'} 
            will-change-[background-position]
            [contain:layout_style_paint]
            [transform:translateZ(0)]
            [isolation:isolate]`,
            showRadialGradient &&
              `[mask-image:radial-gradient(ellipse_at_100%_0%,black_10%,var(--transparent)_70%)]`
          )}
          style={{
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            isolation: 'isolate',
            willChange: 'background-position',
            WebkitTransform: 'translateZ(0)'
          }}
        ></div>
      </div>
      {children}
    </div>
  )
}

