'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { X } from 'lucide-react'

interface PicturePasswordLoginProps {
  isOpen: boolean
  onClose: () => void
  username: string
  onSuccess: (admin: { id: string; email: string; name: string }) => void
}

export function PicturePasswordLogin({
  isOpen,
  onClose,
  username,
  onSuccess
}: PicturePasswordLoginProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [gridOffset, setGridOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [gridSpacing, setGridSpacing] = useState({ rows: 7, cols: 9 })
  const [imageLoaded, setImageLoaded] = useState(false)
  const [dropPosition, setDropPosition] = useState<{ x: number; y: number } | null>(null)
  const [gridSeed, setGridSeed] = useState<number>(0) // Seed for randomizing grid numbers
  
  const imageRef = useRef<HTMLImageElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const dragStartRef = useRef({ x: 0, y: 0 })
  const initialGridOffsetRef = useRef({ x: 0, y: 0 })
  const gridOffsetRef = useRef({ x: 0, y: 0 })
  const cellSizeRef = useRef({ width: 0, height: 0 })
  const gridNumbersRef = useRef<Map<string, number>>(new Map()) // Cache for grid numbers

  // Generate random number for a specific grid position - changes every time gridSeed changes
  // This function should be stable and only change when gridSeed or gridSpacing changes
  const getNumberForPosition = useCallback((row: number, col: number): number => {
    const key = `${row}-${col}-${gridSeed}-${gridSpacing.rows}-${gridSpacing.cols}`
    
    // Check cache first
    if (gridNumbersRef.current.has(key)) {
      return gridNumbersRef.current.get(key)!
    }
    
    // Generate random number based on position and current seed
    const seed = (row * gridSpacing.cols + col) * 7919 + gridSpacing.rows * 9973 + gridSeed
    const number = Math.abs(Math.sin(seed)) * 10 % 10 | 0
    
    // Cache it
    gridNumbersRef.current.set(key, number)
    
    return number
  }, [gridSpacing, gridSeed])

  // Initialize grid spacing and randomize numbers
  useEffect(() => {
    if (isOpen) {
      // Random spacing between 6-10 rows and 8-12 cols (like BlackBerry)
      const rows = Math.floor(Math.random() * 5) + 6 // 6-10
      const cols = Math.floor(Math.random() * 5) + 8 // 8-12
      setGridSpacing({ rows, cols })
      
      // Randomize grid numbers by changing seed
      setGridSeed(Math.floor(Math.random() * 1000000))
      gridNumbersRef.current.clear() // Clear cache
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen && username) {
      loadPicturePassword()
      const resetOffset = { x: 0, y: 0 }
      gridOffsetRef.current = resetOffset
      setGridOffset(resetOffset)
      setImageLoaded(false) // Reset image loaded state
      setDropPosition(null) // Reset drop position
    } else {
      // Reset state when modal closes
      setImageUrl(null)
      setGridOffset({ x: 0, y: 0 })
      setIsDragging(false)
      setError('')
      setImageLoaded(false)
      setDropPosition(null)
      gridNumbersRef.current.clear()
    }
  }, [isOpen, username])

  // Check if image is already loaded when imageUrl changes
  useEffect(() => {
    if (imageUrl && imageRef.current) {
      if (imageRef.current.complete && imageRef.current.naturalWidth > 0) {
        setImageLoaded(true)
      }
    }
  }, [imageUrl])

  const loadPicturePassword = async () => {
    if (!username) return
    
    setLoading(true)
    setError('')
    
    try {
      const response = await fetch('/api/admin/picture-password/get', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username }),
      })

      const data = await response.json()

      if (response.ok && data.success && data.picturePassword) {
        if (data.picturePassword.imageUrl) {
          setImageUrl(data.picturePassword.imageUrl)
        } else {
          setError('Picture Password تنظیم نشده است')
        }
      } else {
        setError(data.error || 'خطا در بارگذاری Picture Password')
      }
    } catch (err) {
      console.error('Load error:', err)
      setError('خطا در ارتباط با سرور')
    } finally {
      setLoading(false)
    }
  }

  // Handle confirm button - check if selected number is at drop position
  const handleConfirm = useCallback(async () => {
    if (!dropPosition || !imageRef.current) {
      setError('لطفا ابتدا گرید را بکشید')
      return
    }

    if (!username) {
      setError('نام کاربری الزامی است')
      return
    }

    setLoading(true)
    setError('')

    try {
      // Find what number is at the drop position
      const rect = imageRef.current.getBoundingClientRect()
      const scaleX = imageRef.current.naturalWidth / rect.width
      const scaleY = imageRef.current.naturalHeight / rect.height

      const cellWidth = rect.width / gridSpacing.cols
      const cellHeight = rect.height / gridSpacing.rows
      const currentOffset = gridOffsetRef.current

      // Convert drop position back to grid coordinates
      const dropXInRect = dropPosition.x / scaleX
      const dropYInRect = dropPosition.y / scaleY

      // Calculate which grid cell is at the drop position
      const gridX = (dropXInRect - currentOffset.x) / cellWidth
      const gridY = (dropYInRect - currentOffset.y) / cellHeight

      const row = Math.floor(gridY)
      const col = Math.floor(gridX)
      const numberAtDrop = getNumberForPosition(row, col)

      console.log('Confirm Debug:', {
        dropPosition,
        dropXInRect,
        dropYInRect,
        row,
        col,
        numberAtDrop,
        gridOffset: currentOffset
      })

      // Send to server - server will check if this number matches selected_number
      const response = await fetch('/api/admin/picture-password/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          selectedNumber: numberAtDrop, // The number at drop position
          dropX: dropPosition.x,
          dropY: dropPosition.y
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        onSuccess(data.admin)
        onClose()
      } else {
        setError(data.error || 'ورود ناموفق بود')
        // Reset on error and randomize grid again
        setDropPosition(null)
        const resetOffset = { x: 0, y: 0 }
        gridOffsetRef.current = resetOffset
        setGridOffset(resetOffset)
        setGridSeed(Math.floor(Math.random() * 1000000))
        gridNumbersRef.current.clear()
      }
    } catch (err) {
      console.error('Login error:', err)
      setError('خطا در ارتباط با سرور')
      setDropPosition(null)
      const resetOffset = { x: 0, y: 0 }
      gridOffsetRef.current = resetOffset
      setGridOffset(resetOffset)
      setGridSeed(Math.floor(Math.random() * 1000000))
      gridNumbersRef.current.clear()
    } finally {
      setLoading(false)
    }
  }, [dropPosition, username, onSuccess, onClose, gridSpacing, getNumberForPosition])

  // Handle login function (kept for backward compatibility, but not used directly)
  const handleLogin = useCallback(async (dropX: number, dropY: number, number: number) => {
    if (!username) {
      setError('نام کاربری الزامی است')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/admin/picture-password/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          selectedNumber: number,
          dropX,
          dropY
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        onSuccess(data.admin)
        onClose()
      } else {
        setError(data.error || 'ورود ناموفق بود')
        // Reset on error
        const resetOffset = { x: 0, y: 0 }
        gridOffsetRef.current = resetOffset
        setGridOffset(resetOffset)
      }
    } catch (err) {
      console.error('Login error:', err)
      setError('خطا در ارتباط با سرور')
      const resetOffset = { x: 0, y: 0 }
      gridOffsetRef.current = resetOffset
      setGridOffset(resetOffset)
    } finally {
      setLoading(false)
    }
  }, [username, onSuccess, onClose])

  // Handle mouse/touch drag start
  const handleDragStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!imageRef.current) return
    
    setIsDragging(true)
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    
    const rect = imageRef.current.getBoundingClientRect()
    dragStartRef.current = {
      x: clientX - rect.left,
      y: clientY - rect.top
    }
    initialGridOffsetRef.current = { ...gridOffsetRef.current }
  }, [])

  // Handle mouse/touch drag move
  const handleDragMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDragging || !imageRef.current || !gridRef.current) return
    
    e.preventDefault()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    
    const rect = imageRef.current.getBoundingClientRect()
    const currentX = clientX - rect.left
    const currentY = clientY - rect.top
    
    const deltaX = currentX - dragStartRef.current.x
    const deltaY = currentY - dragStartRef.current.y
    
    const newOffset = {
      x: initialGridOffsetRef.current.x + deltaX,
      y: initialGridOffsetRef.current.y + deltaY
    }
    gridOffsetRef.current = newOffset
    setGridOffset(newOffset)
  }, [isDragging])

  // Handle mouse/touch drag end - find the number at the drop point
  const handleDragEnd = useCallback(async (e?: MouseEvent | TouchEvent) => {
    if (!isDragging || !imageRef.current || !gridRef.current) {
      setIsDragging(false)
      return
    }

    setIsDragging(false)

    const rect = imageRef.current.getBoundingClientRect()
    const scaleX = imageRef.current.naturalWidth / rect.width
    const scaleY = imageRef.current.naturalHeight / rect.height

    const cellWidth = rect.width / gridSpacing.cols
    const cellHeight = rect.height / gridSpacing.rows
    cellSizeRef.current = { width: cellWidth, height: cellHeight }

    const currentOffset = gridOffsetRef.current

    // Get the drop point (where mouse/touch ended)
    let mouseX = rect.width / 2 // Default to center if no event
    let mouseY = rect.height / 2

    if (e) {
      const clientX = 'touches' in e ? (e.touches[0]?.clientX ?? e.changedTouches[0]?.clientX) : e.clientX
      const clientY = 'touches' in e ? (e.touches[0]?.clientY ?? e.changedTouches[0]?.clientY) : e.clientY
      if (clientX !== undefined && clientY !== undefined) {
        mouseX = clientX - rect.left
        mouseY = clientY - rect.top
      }
    }

    // Calculate which grid cell is at the drop point (considering offset)
    const gridX = (mouseX - currentOffset.x) / cellWidth
    const gridY = (mouseY - currentOffset.y) / cellHeight

    // Get the number at this position
    const row = Math.floor(gridY)
    const col = Math.floor(gridX)
    const number = getNumberForPosition(row, col)

    // Calculate the center position of the number cell (this is what we send to server)
    const numberCenterX = (col * cellWidth) + (cellWidth / 2) + currentOffset.x
    const numberCenterY = (row * cellHeight) + (cellHeight / 2) + currentOffset.y

    // Clamp to image bounds
    const clampedX = Math.max(0, Math.min(rect.width, numberCenterX))
    const clampedY = Math.max(0, Math.min(rect.height, numberCenterY))

    // Normalize to image dimensions (natural size)
    const normalizedX = clampedX * scaleX
    const normalizedY = clampedY * scaleY

    // Debug logging
    console.log('Drag End Debug:', {
      mouseX,
      mouseY,
      numberCenterX,
      numberCenterY,
      normalizedX,
      normalizedY,
      number,
      row,
      col,
      scaleX,
      scaleY,
      rectWidth: rect.width,
      rectHeight: rect.height,
      naturalWidth: imageRef.current.naturalWidth,
      naturalHeight: imageRef.current.naturalHeight,
      gridOffset: currentOffset,
      cellWidth,
      cellHeight
    })

    // Save drop position (don't login yet - wait for confirm button)
    setDropPosition({
      x: normalizedX,
      y: normalizedY
    })
    setError('') // Clear any previous errors
    // Don't randomize grid here - only randomize on error after confirm
  }, [isDragging, gridSpacing, getNumberForPosition])

  // Global event handlers for smooth dragging
  useEffect(() => {
    if (!isDragging) return

    const handleMouseMove = (e: MouseEvent) => handleDragMove(e)
    const handleMouseUp = (e: MouseEvent) => handleDragEnd(e)
    const handleTouchMove = (e: TouchEvent) => handleDragMove(e)
    const handleTouchEnd = (e: TouchEvent) => handleDragEnd(e)

    document.addEventListener('mousemove', handleMouseMove, { passive: false })
    document.addEventListener('mouseup', handleMouseUp)
    document.addEventListener('touchmove', handleTouchMove, { passive: false })
    document.addEventListener('touchend', handleTouchEnd)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
    }
  }, [isDragging, handleDragMove, handleDragEnd])

  // Render infinite grid - calculate visible cells based on offset
  // Use useMemo to recalculate when gridOffset or gridSpacing changes
  const gridCells = React.useMemo(() => {
    if (!imageRef.current || !imageUrl || !imageLoaded) return []

    const rect = imageRef.current.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return []

    const cellWidth = rect.width / gridSpacing.cols
    const cellHeight = rect.height / gridSpacing.rows

    const currentOffset = gridOffset // Use state value, not ref

    // Calculate visible range (extend beyond viewport for infinite effect)
    // Use larger buffer for smoother infinite scrolling
    const buffer = 3
    const startCol = Math.floor(-currentOffset.x / cellWidth) - buffer
    const endCol = Math.ceil((rect.width - currentOffset.x) / cellWidth) + buffer
    const startRow = Math.floor(-currentOffset.y / cellHeight) - buffer
    const endRow = Math.ceil((rect.height - currentOffset.y) / cellHeight) + buffer

    const cells: JSX.Element[] = []

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const number = getNumberForPosition(row, col)
        const x = col * cellWidth + currentOffset.x
        const y = row * cellHeight + currentOffset.y

        // Only render if visible or near viewport
        if (x > -cellWidth * 2 && x < rect.width + cellWidth * 2 && 
            y > -cellHeight * 2 && y < rect.height + cellHeight * 2) {
          cells.push(
            <div
              key={`${row}-${col}`}
              className="absolute flex items-center justify-center"
              style={{
                left: `${x}px`,
                top: `${y}px`,
                width: `${cellWidth}px`,
                height: `${cellHeight}px`,
                fontSize: 'clamp(14px, 2vw, 20px)',
                fontWeight: 'bold',
                color: 'rgba(255, 255, 255, 0.85)',
                textShadow: '0 1px 3px rgba(0, 0, 0, 0.8), 0 0 8px rgba(0, 0, 0, 0.5)',
                pointerEvents: 'none',
                userSelect: 'none'
              }}
            >
              {number}
            </div>
          )
        }
      }
    }

    return cells
  }, [gridOffset, gridSpacing, imageUrl, imageLoaded, gridSeed, getNumberForPosition])
  // Note: gridOffset is in dependencies because we need to recalculate visible cells when dragging
  // But gridSeed ensures numbers stay the same during drag - only changes when explicitly randomized

  if (!isOpen) return null

  return (
    <div 
      className="modal-overlay backdrop-blur-sm z-[999999] flex items-center justify-center p-4" 
      style={{ 
        zIndex: 999999, 
        position: 'fixed',
        background: 'rgba(0, 0, 0, 0.55)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      <Card 
        className="modal-content w-full max-w-2xl shadow-2xl relative z-[999999] overflow-hidden"
        style={{
          background: 'rgba(255, 255, 255, 0.7)',
          backgroundImage: 'linear-gradient(0deg, rgba(133, 133, 133, 0.12) 0%, rgba(83, 83, 83, 0.12) 100%)',
          WebkitBackdropFilter: 'blur(40px)',
          backdropFilter: 'blur(40px)',
          border: '1px solid rgba(255, 255, 255, 0.25)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          className="absolute top-2 left-2 p-1 h-8 w-8 hover:bg-transparent z-10"
          style={{ color: '#080702' }}
        >
          <X size={16} />
        </Button>
        
        <CardHeader>
          <CardTitle className="text-center text-lg text-black">ورود با Picture Password</CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {!imageUrl ? (
            <div className="text-center py-8">
              <p className="text-sm text-gray-700 mb-4">
                در حال بارگذاری تصویر...
              </p>
              <p className="text-xs text-gray-500">
                لطفا صبر کنید
              </p>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-700 text-center">
                کل گرید را بکشید تا عدد انتخاب شده روی نقطه مخفی قرار بگیرد
              </p>

              {/* Image with infinite number grid overlay */}
              <div 
                ref={containerRef}
                className="relative border-2 border-gray-300 rounded-lg overflow-hidden"
                style={{ 
                  cursor: isDragging ? 'grabbing' : 'grab'
                }}
              >
                {imageUrl && (
                  <>
                    <img
                      ref={imageRef}
                      src={imageUrl}
                      alt="Picture Password"
                      className="w-full h-auto max-h-96 object-contain"
                      style={{ userSelect: 'none', pointerEvents: 'none' }}
                      draggable={false}
                      onLoad={() => {
                        setImageLoaded(true)
                        // Force re-render of grid when image loads
                        setTimeout(() => {
                          if (imageRef.current) {
                            const rect = imageRef.current.getBoundingClientRect()
                            if (rect.width > 0 && rect.height > 0) {
                              setGridOffset(prev => ({ ...prev }))
                            }
                          }
                        }, 100)
                      }}
                    />
                    
                    {/* Infinite Number Grid Overlay - Like BlackBerry */}
                    {gridSpacing.rows > 0 && gridSpacing.cols > 0 && (
                      <div
                        ref={gridRef}
                        className="absolute inset-0 pointer-events-auto"
                        style={{
                          transform: `translate(${gridOffset.x}px, ${gridOffset.y}px)`,
                          transition: isDragging ? 'none' : 'transform 0.1s ease-out'
                        }}
                        onMouseDown={handleDragStart}
                        onTouchStart={handleDragStart}
                      >
                        {gridCells}
                      </div>
                    )}
                  </>
                )}
                {!imageUrl && (
                  <div className="w-full h-64 flex items-center justify-center bg-gray-100">
                    <p className="text-gray-500">تصویر در حال بارگذاری...</p>
                  </div>
                )}
              </div>

              {/* Confirm Button - always visible */}
              <div className="flex justify-center pt-4">
                <Button
                  onClick={handleConfirm}
                  disabled={loading || !dropPosition}
                  className="px-8 py-2 bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {loading ? 'در حال بررسی...' : 'تایید'}
                </Button>
              </div>
            </>
          )}

          {error && (
            <p className="text-red-500 text-sm text-center">{error}</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
