'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState, startTransition } from 'react'
import { createPortal } from 'react-dom'

interface PopupColorPickerProps {
  label: string
  value: string // HSL string formatted like: "h s% l%"
  onChange: (value: string) => void
}

// Global state to track which color picker is open
let activePickerId: string | null = null
const pickerInstances = new Map<string, () => void>()

// Utilities to convert between HSL and HSV
function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function parseHsl(hsl: string): { h: number; s: number; l: number } {
  const match = hsl.match(/(\d+(?:\.\d+)?)\s*[ ,]\s*(\d+(?:\.\d+)?)%\s*[ ,]\s*(\d+(?:\.\d+)?)%/)
  if (match) {
    return { h: parseFloat(match[1]), s: parseFloat(match[2]), l: parseFloat(match[3]) }
  }
  const parts = hsl.split(/[\s,]+/).map(p => p.replace('%', ''))
  const [h, s, l] = [parseFloat(parts[0] || '0'), parseFloat(parts[1] || '50'), parseFloat(parts[2] || '50')]
  return { h, s, l }
}

function hslToHsv(h: number, s: number, l: number): { h: number; s: number; v: number } {
  const s1 = s / 100
  const l1 = l / 100
  const v = l1 + s1 * Math.min(l1, 1 - l1)
  const sv = v === 0 ? 0 : 2 * (1 - l1 / (v || 1))
  return { h, s: sv * 100, v: v * 100 }
}

function hsvToHsl(h: number, s: number, v: number): { h: number; s: number; l: number } {
  const s1 = s / 100
  const v1 = v / 100
  const l = v1 * (1 - s1 / 2)
  const sl = l === 0 || l === 1 ? 0 : (v1 - l) / Math.min(l, 1 - l)
  return { h, s: sl * 100, l: l * 100 }
}

// Convert HSL to HEX
function hslToHex(h: number, s: number, l: number): string {
  l /= 100
  const a = (s * Math.min(l, 1 - l)) / 100
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase()
}

// Convert HEX to HSL
function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  // Remove # if present
  hex = hex.replace('#', '')
  
  // Handle 3-digit hex
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((char) => char + char)
      .join('')
  }
  
  // Validate hex length
  if (hex.length !== 6) return null
  
  const r = parseInt(hex.substr(0, 2), 16) / 255
  const g = parseInt(hex.substr(2, 2), 16) / 255
  const b = parseInt(hex.substr(4, 2), 16) / 255
  
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2
  
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6
        break
      case g:
        h = ((b - r) / d + 2) / 6
        break
      case b:
        h = ((r - g) / d + 4) / 6
        break
    }
  }
  
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  }
}

// High-performance color picker with 120fps smooth updates
export function PopupColorPicker({ label, value, onChange }: PopupColorPickerProps) {
  const { h, s, l } = useMemo(() => parseHsl(value), [value])
  const hsv = useMemo(() => hslToHsv(h, s, l), [h, s, l])

  // Generate unique ID for this picker instance
  const pickerId = useMemo(() => `picker-${Math.random().toString(36).substr(2, 9)}`, [])
  
  const [isOpen, setIsOpen] = useState(false)
  const [hue, setHue] = useState(hsv.h)
  const [satV, setSatV] = useState({ s: hsv.s, v: hsv.v })
  const [isDragging, setIsDragging] = useState(false)
  const [isHueDragging, setIsHueDragging] = useState(false)

  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const popRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLDivElement | null>(null)
  const hueSliderRef = useRef<HTMLInputElement | null>(null)
  const hueOverlayRef = useRef<HTMLDivElement | null>(null)
  const knobRef = useRef<HTMLDivElement | null>(null)
  const activePointerIdRef = useRef<number | null>(null)
  const activePointerTypeRef = useRef<'sv' | 'hue' | null>(null)
  
  // Animation frame for smooth updates
  const animationFrameRef = useRef<number | null>(null)
  const lastUpdateTime = useRef<number>(0)
  const isDraggingRef = useRef<boolean>(false)
  const isHueDraggingRef = useRef<boolean>(false)
  
  // Debounced onChange to prevent excessive calls
  const onChangeTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const pendingChangeRef = useRef<string | null>(null)

  useEffect(() => {
    isDraggingRef.current = isDragging
  }, [isDragging])

  useEffect(() => {
    isHueDraggingRef.current = isHueDragging
  }, [isHueDragging])

  // Keep internal state in sync when external value changes
  useEffect(() => {
    // Avoid syncing from external value while the user is actively dragging
    if (isDraggingRef.current || isHueDraggingRef.current) return
    const next = hslToHsv(h, s, l)
    setHue(next.h)
    setSatV({ s: next.s, v: next.v })
  }, [h, s, l])

  // Register this picker instance and handle global state
  useEffect(() => {
    const closeHandler = () => setIsOpen(false)
    pickerInstances.set(pickerId, closeHandler)
    
    return () => {
      pickerInstances.delete(pickerId)
      if (activePickerId === pickerId) {
        activePickerId = null
      }
      // Cleanup animation frame
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      // Cleanup timeout
      if (onChangeTimeoutRef.current) {
        clearTimeout(onChangeTimeoutRef.current)
      }
    }
  }, [pickerId])

  // Close this picker if another one opens
  useEffect(() => {
    if (activePickerId && activePickerId !== pickerId && isOpen) {
      setIsOpen(false)
    }
  }, [activePickerId, pickerId, isOpen])

  // High-performance commit with debouncing
  const commit = useCallback((hueValue: number, sValue: number, vValue: number) => {
    const { h: hh, s: ss, l: ll } = hsvToHsl(hueValue, sValue, vValue)
    const toInt = (n: number) => Math.round(clamp(n, 0, 100))
    const hhInt = Math.round(clamp(hh, 0, 360))
    const newValue = `${hhInt} ${toInt(ss)}% ${toInt(ll)}%`
    
    // Store pending change
    pendingChangeRef.current = newValue
    
    // Clear existing timeout
    if (onChangeTimeoutRef.current) {
      clearTimeout(onChangeTimeoutRef.current)
    }
    
    // Debounce the actual onChange call
    const isActiveDrag = isDraggingRef.current || isHueDraggingRef.current
    const delay = isActiveDrag ? 32 : 16
    onChangeTimeoutRef.current = setTimeout(() => {
      if (pendingChangeRef.current) {
        const valueToCommit = pendingChangeRef.current
        pendingChangeRef.current = null
        // Mark as a non-urgent update to keep dragging smooth
        startTransition(() => {
          onChange(valueToCommit)
        })
      }
    }, delay)
  }, [onChange])

  const flushPendingChange = useCallback(() => {
    if (onChangeTimeoutRef.current) {
      clearTimeout(onChangeTimeoutRef.current)
      onChangeTimeoutRef.current = null
    }
    if (pendingChangeRef.current) {
      const valueToCommit = pendingChangeRef.current
      pendingChangeRef.current = null
      startTransition(() => {
        onChange(valueToCommit)
      })
    }
  }, [onChange])

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen])

  // High-performance coordinate handler with requestAnimationFrame
  const updateColorFromCoordinates = useCallback((clientX: number, clientY: number) => {
    if (!canvasRef.current) return
    
    const now = performance.now()
    // Throttle to ~120fps
    if (now - lastUpdateTime.current < 8) return
    lastUpdateTime.current = now
    
    const rect = canvasRef.current.getBoundingClientRect()
    const x = clamp(clientX - rect.left, 0, rect.width)
    const y = clamp(clientY - rect.top, 0, rect.height)
    const sValue = (x / rect.width) * 100
    const vValue = (1 - y / rect.height) * 100
    
    // Cancel previous animation frame
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
    }
    
    // Use requestAnimationFrame for smooth updates
    animationFrameRef.current = requestAnimationFrame(() => {
      // Update visual state immediately
      setSatV({ s: sValue, v: vValue })
      
      // Update knob position directly for maximum smoothness
      if (knobRef.current) {
        knobRef.current.style.left = `${sValue}%`
        knobRef.current.style.top = `${100 - vValue}%`
      }
      
      // Immediate commit for instant color change
      commit(hue, sValue, vValue)
    })
  }, [commit, hue])

  // High-performance hue update
  const updateHueFromCoordinates = useCallback((clientX: number) => {
    const refEl = hueOverlayRef.current || hueSliderRef.current
    if (!refEl) return
    
    const now = performance.now()
    if (now - lastUpdateTime.current < 8) return
    lastUpdateTime.current = now
    
    const rect = refEl.getBoundingClientRect()
    const x = clamp(clientX - rect.left, 0, rect.width)
    const hueValue = (x / rect.width) * 360
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
    }
    
    animationFrameRef.current = requestAnimationFrame(() => {
      setHue(hueValue)
      commit(hueValue, satV.s, satV.v)
    })
  }, [commit, satV.s, satV.v])

  // Optimized mouse events
  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
    updateColorFromCoordinates(e.clientX, e.clientY)
  }, [updateColorFromCoordinates])

  const handleHueMouseDown = useCallback((e: React.MouseEvent<HTMLInputElement>) => {
    e.preventDefault()
    setIsHueDragging(true)
    updateHueFromCoordinates(e.clientX)
  }, [updateHueFromCoordinates])

  // Global event handlers for smooth dragging
  useEffect(() => {
    if (!isDragging && !isHueDragging) return

    const handleGlobalMouseMove = (e: MouseEvent) => {
      e.preventDefault()
      if (isDragging) {
        updateColorFromCoordinates(e.clientX, e.clientY)
      } else if (isHueDragging) {
        updateHueFromCoordinates(e.clientX)
      }
    }

    const handleGlobalMouseUp = () => {
      setIsDragging(false)
      setIsHueDragging(false)
      // Ensure final value is committed immediately after drag ends
      flushPendingChange()
    }

    const handleGlobalTouchMove = (e: TouchEvent) => {
      e.preventDefault()
      if (e.touches.length > 0) {
        const touch = e.touches[0]
        if (isDragging) {
          updateColorFromCoordinates(touch.clientX, touch.clientY)
        } else if (isHueDragging) {
          updateHueFromCoordinates(touch.clientX)
        }
      }
    }

    const handleGlobalTouchEnd = () => {
      setIsDragging(false)
      setIsHueDragging(false)
      flushPendingChange()
    }

    // Use passive: false for better performance
    document.addEventListener('mousemove', handleGlobalMouseMove, { passive: false })
    document.addEventListener('mouseup', handleGlobalMouseUp)
    document.addEventListener('touchmove', handleGlobalTouchMove, { passive: false })
    document.addEventListener('touchend', handleGlobalTouchEnd)

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove)
      document.removeEventListener('mouseup', handleGlobalMouseUp)
      document.removeEventListener('touchmove', handleGlobalTouchMove)
      document.removeEventListener('touchend', handleGlobalTouchEnd)
    }
  }, [isDragging, isHueDragging, updateColorFromCoordinates, updateHueFromCoordinates, flushPendingChange])

  // Touch events for mobile
  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    const touch = e.touches[0]
    setIsDragging(true)
    updateColorFromCoordinates(touch.clientX, touch.clientY)
  }, [updateColorFromCoordinates])

  // Local touch move on canvas for mobile devices
  const handleTouchMoveCanvas = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault()
    const touch = e.touches[0]
    if (!touch) return
    if (!isDraggingRef.current) return
    updateColorFromCoordinates(touch.clientX, touch.clientY)
  }, [updateColorFromCoordinates])

  const handleHueTouchStart = useCallback((e: React.TouchEvent<HTMLInputElement>) => {
    e.preventDefault()
    const touch = e.touches[0]
    setIsHueDragging(true)
    updateHueFromCoordinates(touch.clientX)
  }, [updateHueFromCoordinates])

  // Pointer Events - unified drag for mouse/touch/pen
  const handleCanvasPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    activePointerIdRef.current = e.pointerId
    activePointerTypeRef.current = 'sv'
    setIsDragging(true)
    if ((e.currentTarget as any).setPointerCapture) {
      try { (e.currentTarget as any).setPointerCapture(e.pointerId) } catch {}
    }
    updateColorFromCoordinates(e.clientX, e.clientY)
  }, [updateColorFromCoordinates])

  const handleCanvasPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerTypeRef.current !== 'sv') return
    if (activePointerIdRef.current !== e.pointerId) return
    updateColorFromCoordinates(e.clientX, e.clientY)
  }, [updateColorFromCoordinates])

  const endCanvasPointer = useCallback(() => {
    setIsDragging(false)
    activePointerIdRef.current = null
    activePointerTypeRef.current = null
    flushPendingChange()
  }, [flushPendingChange])

  const handleCanvasPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    endCanvasPointer()
  }, [endCanvasPointer])

  const handleCanvasPointerCancel = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    endCanvasPointer()
  }, [endCanvasPointer])

  const handleHuePointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault()
    activePointerIdRef.current = e.pointerId
    activePointerTypeRef.current = 'hue'
    setIsHueDragging(true)
    if ((e.currentTarget as any).setPointerCapture) {
      try { (e.currentTarget as any).setPointerCapture(e.pointerId) } catch {}
    }
    updateHueFromCoordinates(e.clientX)
  }, [updateHueFromCoordinates])

  const handleHuePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (activePointerTypeRef.current !== 'hue') return
    if (activePointerIdRef.current !== e.pointerId) return
    updateHueFromCoordinates(e.clientX)
  }, [updateHueFromCoordinates])

  const endHuePointer = useCallback(() => {
    setIsHueDragging(false)
    activePointerIdRef.current = null
    activePointerTypeRef.current = null
    flushPendingChange()
  }, [flushPendingChange])

  const handleHuePointerUp = useCallback((e: React.PointerEvent<HTMLElement>) => {
    endHuePointer()
  }, [endHuePointer])

  const handleHuePointerCancel = useCallback((e: React.PointerEvent<HTMLElement>) => {
    endHuePointer()
  }, [endHuePointer])

  // Local touch move on hue slider for mobile devices
  const handleHueTouchMove = useCallback((e: React.TouchEvent<HTMLInputElement>) => {
    e.preventDefault()
    const touch = e.touches[0]
    if (!touch) return
    if (!isHueDraggingRef.current) return
    updateHueFromCoordinates(touch.clientX)
  }, [updateHueFromCoordinates])

  // Optimized hue change handler
  const handleHueChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const nextHue = clamp(Number(e.target.value), 0, 360)
    setHue(nextHue)
    commit(nextHue, satV.s, satV.v)
  }, [commit, satV.s, satV.v])

  // Memoized knob style for performance
  const knobStyle = useMemo(() => {
    const x = satV.s
    const y = 100 - satV.v
    return {
      left: `${x}%`,
      top: `${y}%`,
      transform: 'translate(-50%, -50%)',
      willChange: 'left, top' // Hint for browser optimization
    } as React.CSSProperties
  }, [satV])

  // Memoized canvas background for performance
  const canvasBackground = useMemo(() => {
    return `hsl(${Math.round(hue)} 100% 50%)`
  }, [hue])

  // Color picker popup component
  const ColorPickerPopup = () => {
    if (!isOpen) return null

    return createPortal(
      <div
        className="nested-modal-overlay"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 10000000,
          isolation: 'auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}
        onClick={() => {
          setIsOpen(false)
          activePickerId = null
        }}
      >
        {/* Backdrop */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.2)',
            zIndex: 1
          }}
        />
        
        {/* Color Picker Container */}
        <div
          ref={popRef}
          style={{
            position: 'relative',
            zIndex: 2,
            width: 260,
            padding: '0.75rem',
            borderRadius: '0.75rem',
            background: 'rgba(179,179,179,0.3)',
            WebkitBackdropFilter: 'blur(50px)',
            backdropFilter: 'blur(50px)',
            border: '1px solid rgba(179,179,179,0.15)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* SV Canvas */}
          <div
            ref={canvasRef}
            role="application"
            aria-label="color canvas"
            style={{
              position: 'relative',
              width: '100%',
              height: '12rem',
              borderRadius: '0.5rem',
              cursor: 'crosshair',
              userSelect: 'none',
              touchAction: 'none',
              backgroundColor: canvasBackground,
              backgroundImage: `linear-gradient(to top, rgba(0,0,0,1), rgba(0,0,0,0)), linear-gradient(to right, rgba(255,255,255,1), rgba(255,255,255,0))`,
              willChange: 'background-color' // Hint for browser optimization
            }}
            onMouseDown={handleMouseDown}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerCancel}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMoveCanvas}
          >
            <div
              ref={knobRef}
              style={{
                position: 'absolute',
                width: '1rem',
                height: '1rem',
                borderRadius: '50%',
                border: '2px solid white',
                boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                pointerEvents: 'none',
                ...knobStyle
              }}
            />
          </div>

          {/* Hue slider */}
          <div style={{ marginTop: '0.75rem', position: 'relative' }}>
            {/* Overlay to capture pointer/touch across full area reliably */}
            <div
              ref={hueOverlayRef}
              onPointerDown={handleHuePointerDown}
              onPointerMove={handleHuePointerMove}
              onPointerUp={handleHuePointerUp}
              onPointerCancel={handleHuePointerCancel}
              onTouchStart={handleHueTouchStart}
              onTouchMove={handleHueTouchMove}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                bottom: 0,
                zIndex: 3,
                touchAction: 'none'
              }}
            />

            <input
              ref={hueSliderRef}
              type="range"
              min={0}
              max={360}
              value={Math.round(hue)}
              onChange={handleHueChange}
              onMouseDown={handleHueMouseDown}
              style={{
                width: '100%',
                height: '12px',
                minHeight: '12px',
                maxHeight: '12px',
                appearance: 'none',
                WebkitAppearance: 'none',
                MozAppearance: 'none',
                background: 'transparent',
                cursor: 'pointer',
                touchAction: 'none',
                backgroundImage: `linear-gradient(to right,
                  hsl(0 100% 50%),
                  hsl(60 100% 50%),
                  hsl(120 100% 40%),
                  hsl(180 100% 40%),
                  hsl(240 100% 50%),
                  hsl(300 100% 50%),
                  hsl(360 100% 50%)
                )`,
                borderRadius: '6px',
                border: 'none',
                outline: 'none',
                padding: '0',
                margin: '0',
                boxSizing: 'border-box',
                direction: 'ltr',
                position: 'relative',
                zIndex: 2
              }}
            />
          </div>
        </div>
      </div>,
      document.body
    )
  }

  // Convert HSL to HEX for display
  const hexValue = useMemo(() => hslToHex(h, s, l), [h, s, l])
  const [hexInput, setHexInput] = useState(hexValue)
  const [isHexFocused, setIsHexFocused] = useState(false)

  // Update hex input when value changes externally
  useEffect(() => {
    setHexInput(hexValue)
  }, [hexValue])

  // Handle HEX input change
  const handleHexChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newHex = e.target.value.trim().toUpperCase()
    setHexInput(newHex)
    
    // Validate and convert hex to HSL (allow typing without #)
    const hexWithoutHash = newHex.replace(/^#/, '')
    if (hexWithoutHash.match(/^[0-9A-Fa-f]{6}$/) || hexWithoutHash.match(/^[0-9A-Fa-f]{3}$/)) {
      const hexWithHash = newHex.startsWith('#') ? newHex : `#${newHex}`
      const hsl = hexToHsl(hexWithHash)
      if (hsl) {
        const newHslValue = `${hsl.h} ${hsl.s}% ${hsl.l}%`
        startTransition(() => {
          onChange(newHslValue)
        })
      }
    }
  }, [onChange])

  // Handle HEX input blur - validate and reset if invalid
  const handleHexBlur = useCallback(() => {
    const hexWithoutHash = hexInput.replace(/^#/, '')
    if (!hexWithoutHash.match(/^[0-9A-Fa-f]{6}$/) && !hexWithoutHash.match(/^[0-9A-Fa-f]{3}$/)) {
      // Reset to current valid hex value
      setHexInput(hexValue)
    } else {
      // Ensure it has # prefix
      const normalizedHex = hexInput.startsWith('#') ? hexInput : `#${hexInput}`
      setHexInput(normalizedHex.toUpperCase())
    }
  }, [hexInput, hexValue])

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">{label}</label>
        <div className="flex items-center gap-2">
          {/* Hex color code input */}
          <input
            type="text"
            value={hexInput}
            onChange={handleHexChange}
            placeholder="#B3B3B3"
            className="input-hex-color"
            style={{ 
              direction: 'ltr', 
              textAlign: 'left',
              border: 'none',
              outline: 'none',
              borderRadius: '15px',
              padding: '1em',
              backgroundColor: isHexFocused ? 'white' : '#ccc',
              boxShadow: 'inset 2px 5px 10px rgba(0,0,0,0.3)',
              transition: 'background-color 300ms ease-in-out',
              fontSize: '14px',
              color: '#333',
              width: '100px',
              minWidth: '100px',
            }}
            onFocus={() => {
              setIsHexFocused(true)
            }}
            onBlur={() => {
              setIsHexFocused(false)
              handleHexBlur()
            }}
          />
          <button
            ref={triggerRef}
            type="button"
            aria-label={`${label} picker`}
            onClick={() => {
              // Close any other open picker
              if (activePickerId && activePickerId !== pickerId) {
                const closeHandler = pickerInstances.get(activePickerId)
                if (closeHandler) closeHandler()
              }
              // Set this as the active picker
              activePickerId = pickerId
              setIsOpen(true)
            }}
            className="w-7 h-7 rounded-md border border-border shadow-inner focus:outline-none focus:ring-2 focus:ring-offset-2"
            style={{ backgroundColor: `hsl(${value})` }}
          />
        </div>
      </div>

      <ColorPickerPopup />
    </div>
  )
}

export default PopupColorPicker