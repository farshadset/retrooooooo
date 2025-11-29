'use client'

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { X } from 'lucide-react'

interface PicturePasswordLoginProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (admin: { id: string; email: string; name: string }) => void
  onShowAnotherMethod?: () => void
  // Props below are kept for backwards compatibility but not used
  username?: string
  onUsernameChange?: (username: string) => void
}

// Pre-generate a large seed pattern for consistent infinite grid
// با رعایت قانون: هیچ دو عدد یکسانی نباید کنار هم (بالا، پایین، چپ، راست) قرار بگیرند
const GRID_SEED_SIZE = 20

const generateSeedPattern = (): number[][] => {
  const pattern: number[][] = []
  
  for (let row = 0; row < GRID_SEED_SIZE; row++) {
    pattern[row] = []
    for (let col = 0; col < GRID_SEED_SIZE; col++) {
      // جمع‌آوری اعداد همسایه‌ها (بالا و چپ چون هنوز پایین و راست پر نشده)
      const forbiddenNumbers = new Set<number>()
      
      // بالا
      if (row > 0) {
        forbiddenNumbers.add(pattern[row - 1][col])
      }
      // چپ
      if (col > 0) {
        forbiddenNumbers.add(pattern[row][col - 1])
      }
      // برای wrap-around در گرید بی‌نهایت، همسایه‌های دور هم چک شوند
      // آخرین سطر به اولین سطر متصل می‌شود
      if (row === 0 && GRID_SEED_SIZE > 1) {
        forbiddenNumbers.add(pattern[GRID_SEED_SIZE - 1]?.[col] ?? -1)
      }
      // آخرین ستون به اولین ستون متصل می‌شود
      if (col === 0 && GRID_SEED_SIZE > 1 && pattern[row]?.[GRID_SEED_SIZE - 1] !== undefined) {
        forbiddenNumbers.add(pattern[row][GRID_SEED_SIZE - 1])
      }
      
      // انتخاب عدد تصادفی که با همسایه‌ها یکی نباشد
      const availableNumbers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => !forbiddenNumbers.has(n))
      
      // اگر همه اعداد ممنوع شدند (بعید)، از عدد تصادفی استفاده کن
      if (availableNumbers.length === 0) {
        pattern[row][col] = Math.floor(Math.random() * 10)
      } else {
        pattern[row][col] = availableNumbers[Math.floor(Math.random() * availableNumbers.length)]
      }
    }
  }
  
  return pattern
}

// بررسی اینکه عدد انتخابی در منطقه ممنوعه در حالت اولیه نباشد
const isSelectedNumberInForbiddenZone = (
  pattern: number[][],
  selectedNumber: number,
  forbiddenZone: { x: number; y: number; radius: number },
  imageDimensions: { width: number; height: number },
  cellSize: number,
  imageNaturalDimensions: { width: number; height: number }
): boolean => {
  if (!forbiddenZone || selectedNumber === undefined || selectedNumber === null) return false
  
  // تبدیل مختصات نقطه مخفی از ابعاد طبیعی تصویر به ابعاد نمایشی
  const scaleX = imageDimensions.width / imageNaturalDimensions.width
  const scaleY = imageDimensions.height / imageNaturalDimensions.height
  
  const displayX = forbiddenZone.x * scaleX
  const displayY = forbiddenZone.y * scaleY
  const displayRadius = forbiddenZone.radius * Math.max(scaleX, scaleY)
  
  // بررسی سلول‌های قابل مشاهده در حالت اولیه (offset = 0,0)
  const visibleCols = Math.ceil(imageDimensions.width / cellSize) + 2
  const visibleRows = Math.ceil(imageDimensions.height / cellSize) + 2
  
  for (let row = -1; row < visibleRows; row++) {
    for (let col = -1; col < visibleCols; col++) {
      // محاسبه عدد در این موقعیت
      const seedRow = ((row % GRID_SEED_SIZE) + GRID_SEED_SIZE) % GRID_SEED_SIZE
      const seedCol = ((col % GRID_SEED_SIZE) + GRID_SEED_SIZE) % GRID_SEED_SIZE
      const number = pattern[seedRow][seedCol]
      
      if (number === selectedNumber) {
        // محاسبه مرکز سلول
        const cellCenterX = col * cellSize + cellSize / 2
        const cellCenterY = row * cellSize + cellSize / 2
        
        // بررسی فاصله از نقطه مخفی
        const distance = Math.sqrt(
          Math.pow(cellCenterX - displayX, 2) + 
          Math.pow(cellCenterY - displayY, 2)
        )
        
        if (distance <= displayRadius + cellSize) {
          return true // عدد انتخابی در منطقه ممنوعه است
        }
      }
    }
  }
  
  return false
}

export function PicturePasswordLogin({
  isOpen,
  onClose,
  onSuccess,
  onShowAnotherMethod
}: PicturePasswordLoginProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [gridOffset, setGridOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [seedPattern, setSeedPattern] = useState<number[][] | null>(null)
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 })
  const [imageNaturalDimensions, setImageNaturalDimensions] = useState({ width: 0, height: 0 })
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null)
  const [forbiddenZone, setForbiddenZone] = useState<{ x: number; y: number; radius: number } | null>(null)
  
  // Cell size in pixels (display size)
  const CELL_SIZE = 40
  
  const imageRef = useRef<HTMLImageElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const dragStartRef = useRef({ x: 0, y: 0 })
  const initialGridOffsetRef = useRef({ x: 0, y: 0 })
  const gridOffsetRef = useRef({ x: 0, y: 0 })

  // Generate seed pattern on mount
  useEffect(() => {
    if (isOpen && !seedPattern) {
      setSeedPattern(generateSeedPattern())
    }
  }, [isOpen, seedPattern])

  // Get number at any grid position (infinite via modulo)
  const getNumberAt = useCallback((row: number, col: number): number => {
    if (!seedPattern) return 0
    // Use modulo to wrap around the seed pattern for infinite grid
    const seedRow = ((row % GRID_SEED_SIZE) + GRID_SEED_SIZE) % GRID_SEED_SIZE
    const seedCol = ((col % GRID_SEED_SIZE) + GRID_SEED_SIZE) % GRID_SEED_SIZE
    return seedPattern[seedRow][seedCol]
  }, [seedPattern])

  // Calculate visible cells based on current offset and container size
  const visibleCells = useMemo(() => {
    if (!imageDimensions.width || !imageDimensions.height) return []
    
    const cells: { row: number; col: number; number: number; x: number; y: number }[] = []
    
    // Calculate how many cells fit in the visible area + buffer
    const visibleCols = Math.ceil(imageDimensions.width / CELL_SIZE) + 4
    const visibleRows = Math.ceil(imageDimensions.height / CELL_SIZE) + 4
    
    // Calculate starting cell based on offset
    const startCol = Math.floor(-gridOffset.x / CELL_SIZE) - 2
    const startRow = Math.floor(-gridOffset.y / CELL_SIZE) - 2
    
    for (let r = 0; r < visibleRows; r++) {
      for (let c = 0; c < visibleCols; c++) {
        const row = startRow + r
        const col = startCol + c
        
        // Calculate pixel position
        const x = col * CELL_SIZE + gridOffset.x
        const y = row * CELL_SIZE + gridOffset.y
        
        // Only include cells that are at least partially visible
        if (x > -CELL_SIZE && x < imageDimensions.width + CELL_SIZE &&
            y > -CELL_SIZE && y < imageDimensions.height + CELL_SIZE) {
          cells.push({
            row,
            col,
            number: getNumberAt(row, col),
            x,
            y
          })
        }
      }
    }
    
    return cells
  }, [imageDimensions, gridOffset, getNumberAt])

  const loadPicturePassword = useCallback(async () => {
    setLoading(true)
    setError('')
    
    try {
      // درخواست بدون username - سیستم اولین Picture Password فعال را برمی‌گرداند
      const response = await fetch('/api/admin/picture-password/get', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      })

      const data = await response.json()

      if (!response.ok) {
        // Handle HTTP errors
        setError(data.error || 'خطا در بارگذاری تصویر')
        setImageUrl(null)
        return
      }

      if (data.success && data.picturePassword) {
        if (data.picturePassword.imageUrl) {
          setImageUrl(data.picturePassword.imageUrl)
          // ذخیره عدد انتخابی و منطقه ممنوعه
          setSelectedNumber(data.picturePassword.selectedNumber ?? null)
          setForbiddenZone(data.picturePassword.forbiddenZone ?? null)
        } else {
          setError('تصویر Picture Password تنظیم نشده است')
          setImageUrl(null)
        }
      } else if (data.success && !data.picturePassword) {
        // Picture password not set up
        setError(data.message || 'Picture Password تنظیم نشده است')
        setImageUrl(null)
      } else {
        // API returned success: false
        setError(data.error || 'خطا در بارگذاری تصویر')
        setImageUrl(null)
      }
    } catch (err) {
      console.error('Load error:', err)
      setError('خطا در ارتباط با سرور')
      setImageUrl(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isOpen) {
      // Load picture password when modal opens - no username needed
      loadPicturePassword()
      // Reset state
      const resetOffset = { x: 0, y: 0 }
      gridOffsetRef.current = resetOffset
      setGridOffset(resetOffset)
      setSeedPattern(generateSeedPattern())
    } else {
      // Reset state when modal closes
      setImageUrl(null)
      setGridOffset({ x: 0, y: 0 })
      setIsDragging(false)
      setError('')
      setSeedPattern(null)
      setImageDimensions({ width: 0, height: 0 })
      setImageNaturalDimensions({ width: 0, height: 0 })
      setSelectedNumber(null)
      setForbiddenZone(null)
    }
  }, [isOpen, loadPicturePassword])

  // Handle image load to get dimensions and validate grid
  const handleImageLoad = useCallback(() => {
    if (imageRef.current) {
      const rect = imageRef.current.getBoundingClientRect()
      const naturalWidth = imageRef.current.naturalWidth
      const naturalHeight = imageRef.current.naturalHeight
      
      setImageDimensions({ width: rect.width, height: rect.height })
      setImageNaturalDimensions({ width: naturalWidth, height: naturalHeight })
      
      // بررسی و تولید مجدد گرید اگر عدد انتخابی در منطقه ممنوعه باشد
      if (seedPattern && selectedNumber !== null && forbiddenZone && naturalWidth > 0 && naturalHeight > 0) {
        let currentPattern = seedPattern
        let attempts = 0
        const maxAttempts = 50 // حداکثر تلاش برای جلوگیری از loop بی‌نهایت
        
        while (
          attempts < maxAttempts &&
          isSelectedNumberInForbiddenZone(
            currentPattern,
            selectedNumber,
            forbiddenZone,
            { width: rect.width, height: rect.height },
            CELL_SIZE,
            { width: naturalWidth, height: naturalHeight }
          )
        ) {
          currentPattern = generateSeedPattern()
          attempts++
        }
        
        if (attempts > 0) {
          console.log(`Grid regenerated ${attempts} times to avoid selected number in forbidden zone`)
          setSeedPattern(currentPattern)
        }
      }
    }
  }, [seedPattern, selectedNumber, forbiddenZone])

  // Handle image load error
  const handleImageError = useCallback(() => {
    console.error('Failed to load image:', imageUrl)
    setError('خطا در بارگذاری تصویر. لطفاً دوباره تلاش کنید.')
    setImageUrl(null)
  }, [imageUrl])

  // تولید مجدد گرید با رعایت قوانین امنیتی
  const regenerateGridSafely = useCallback(() => {
    const resetOffset = { x: 0, y: 0 }
    gridOffsetRef.current = resetOffset
    setGridOffset(resetOffset)
    
    // اگر اطلاعات لازم برای بررسی forbidden zone موجود است
    if (selectedNumber !== null && forbiddenZone && imageNaturalDimensions.width > 0 && imageDimensions.width > 0) {
      let newPattern = generateSeedPattern()
      let attempts = 0
      const maxAttempts = 50
      
      while (
        attempts < maxAttempts &&
        isSelectedNumberInForbiddenZone(
          newPattern,
          selectedNumber,
          forbiddenZone,
          imageDimensions,
          CELL_SIZE,
          imageNaturalDimensions
        )
      ) {
        newPattern = generateSeedPattern()
        attempts++
      }
      
      setSeedPattern(newPattern)
    } else {
      setSeedPattern(generateSeedPattern())
    }
  }, [selectedNumber, forbiddenZone, imageDimensions, imageNaturalDimensions])

  // Handle login - sends grid state for server to verify
  const handleLogin = useCallback(async () => {
    if (!imageRef.current || !seedPattern) {
      setError('خطا در ارسال درخواست')
      return
    }

    setLoading(true)
    setError('')

    try {
      const rect = imageRef.current.getBoundingClientRect()
      const scaleX = imageRef.current.naturalWidth / rect.width
      const scaleY = imageRef.current.naturalHeight / rect.height
      
      const currentOffset = gridOffsetRef.current
      
      // Calculate positions of all numbers (0-9) that are within the image bounds
      // For each number, find all its instances and their positions
      const numberPositions: { [key: number]: { x: number; y: number }[] } = {}
      
      for (let num = 0; num <= 9; num++) {
        numberPositions[num] = []
      }
      
      // Calculate visible grid range
      const startCol = Math.floor(-currentOffset.x / CELL_SIZE) - 1
      const startRow = Math.floor(-currentOffset.y / CELL_SIZE) - 1
      const endCol = Math.ceil((rect.width - currentOffset.x) / CELL_SIZE) + 1
      const endRow = Math.ceil((rect.height - currentOffset.y) / CELL_SIZE) + 1
      
      for (let row = startRow; row <= endRow; row++) {
        for (let col = startCol; col <= endCol; col++) {
          const number = getNumberAt(row, col)
          
          // Calculate center position of this cell on the image
          const cellCenterX = col * CELL_SIZE + CELL_SIZE / 2 + currentOffset.x
          const cellCenterY = row * CELL_SIZE + CELL_SIZE / 2 + currentOffset.y
          
          // Only include cells that are within image bounds
          if (cellCenterX >= 0 && cellCenterX <= rect.width &&
              cellCenterY >= 0 && cellCenterY <= rect.height) {
            // Convert to natural image coordinates
            numberPositions[number].push({
              x: cellCenterX * scaleX,
              y: cellCenterY * scaleY
            })
          }
        }
      }

      const response = await fetch('/api/admin/picture-password/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          numberPositions // Send all number positions for server to verify (no username needed)
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        onSuccess(data.admin)
        onClose()
      } else {
        setError(data.error || 'ورود ناموفق بود')
        // Regenerate grid on error with safety check
        regenerateGridSafely()
      }
    } catch (err) {
      console.error('Login error:', err)
      setError('خطا در ارتباط با سرور')
      // Regenerate grid on error with safety check
      regenerateGridSafely()
    } finally {
      setLoading(false)
    }
  }, [getNumberAt, onSuccess, onClose, seedPattern, regenerateGridSafely])

  // Handle mouse/touch drag start
  const handleDragStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!imageRef.current) return
    
    // Prevent default to stop page scroll and pull-to-refresh
    e.preventDefault()
    e.stopPropagation()
    
    setIsDragging(true)
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    
    // Use absolute screen position for smoother dragging outside bounds
    dragStartRef.current = {
      x: clientX,
      y: clientY
    }
    initialGridOffsetRef.current = { ...gridOffsetRef.current }
  }, [])

  // Handle mouse/touch drag move
  const handleDragMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDragging || !imageRef.current) return
    
    // Prevent default to stop page scroll and pull-to-refresh
    e.preventDefault()
    e.stopPropagation()
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    
    // Use absolute screen position - works even when finger moves outside the container
    const deltaX = clientX - dragStartRef.current.x
    const deltaY = clientY - dragStartRef.current.y
    
    const newOffset = {
      x: initialGridOffsetRef.current.x + deltaX,
      y: initialGridOffsetRef.current.y + deltaY
    }
    gridOffsetRef.current = newOffset
    setGridOffset(newOffset)
  }, [isDragging])

  // Handle mouse/touch drag end - trigger login check
  const handleDragEnd = useCallback(async () => {
    if (!isDragging) return
    setIsDragging(false)
    
    // Automatically check login when drag ends
    await handleLogin()
  }, [isDragging, handleLogin])

  // Global event handlers for smooth dragging
  useEffect(() => {
    if (!isDragging) return

    const handleMouseMove = (e: MouseEvent) => handleDragMove(e)
    const handleMouseUp = () => handleDragEnd()
    const handleTouchMove = (e: TouchEvent) => {
      // Prevent page scroll and pull-to-refresh while dragging
      e.preventDefault()
      handleDragMove(e)
    }
    const handleTouchEnd = () => handleDragEnd()

    // Prevent body scroll while dragging on mobile
    const originalOverflow = document.body.style.overflow
    const originalTouchAction = document.body.style.touchAction
    document.body.style.overflow = 'hidden'
    document.body.style.touchAction = 'none'

    document.addEventListener('mousemove', handleMouseMove, { passive: false })
    document.addEventListener('mouseup', handleMouseUp)
    document.addEventListener('touchmove', handleTouchMove, { passive: false })
    document.addEventListener('touchend', handleTouchEnd)
    document.addEventListener('touchcancel', handleTouchEnd)

    return () => {
      // Restore body scroll
      document.body.style.overflow = originalOverflow
      document.body.style.touchAction = originalTouchAction
      
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
      document.removeEventListener('touchcancel', handleTouchEnd)
    }
  }, [isDragging, handleDragMove, handleDragEnd])

  if (!isOpen) return null

  return (
    <div 
      className="modal-overlay backdrop-blur-sm z-[999999] flex items-center justify-center p-4" 
      style={{ 
        zIndex: 999999, 
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.55)',
        overscrollBehavior: 'none'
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
          {loading && !imageUrl ? (
            <div className="text-center py-8">
              <p className="text-sm text-gray-700 mb-4">
                در حال بارگذاری تصویر...
              </p>
            </div>
          ) : imageUrl ? (
            <>
              <p className="text-sm text-gray-700 text-center">
                گرید اعداد را بکشید تا عدد مورد نظر روی نقطه صحیح قرار بگیرد
              </p>

              {/* Image with infinite number grid overlay */}
              <div 
                ref={containerRef}
                className="relative border-2 border-gray-300 rounded-lg overflow-hidden"
                style={{ 
                  cursor: isDragging ? 'grabbing' : 'grab',
                  touchAction: 'none',
                  WebkitUserSelect: 'none',
                  userSelect: 'none',
                  overscrollBehavior: 'none'
                }}
              >
                <img
                  ref={imageRef}
                  src={imageUrl}
                  alt="Picture Password"
                  className="w-full h-auto max-h-96 object-contain"
                  style={{ userSelect: 'none', pointerEvents: 'none' }}
                  draggable={false}
                  onLoad={handleImageLoad}
                  onError={handleImageError}
                />
                
                {/* Infinite Number Grid Overlay */}
                {seedPattern && imageDimensions.width > 0 && (
                  <div
                    className="absolute inset-0 pointer-events-auto overflow-hidden"
                    style={{ 
                      touchAction: 'none',
                      WebkitUserSelect: 'none',
                      userSelect: 'none',
                      WebkitTouchCallout: 'none'
                    }}
                    onMouseDown={handleDragStart}
                    onTouchStart={handleDragStart}
                  >
                    {visibleCells.map((cell) => (
                      <div
                        key={`${cell.row}-${cell.col}`}
                        className="absolute flex items-center justify-center"
                        style={{
                          left: cell.x,
                          top: cell.y,
                          width: CELL_SIZE,
                          height: CELL_SIZE,
                          fontSize: '18px',
                          fontWeight: 'bold',
                          color: 'rgba(255, 255, 255, 0.9)',
                          textShadow: '0 1px 3px rgba(0, 0, 0, 0.8), 0 0 8px rgba(0, 0, 0, 0.5)',
                          pointerEvents: 'none',
                          userSelect: 'none'
                        }}
                      >
                        {cell.number}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-red-500">
                خطا در بارگذاری تصویر
              </p>
              <Button
                onClick={loadPicturePassword}
                variant="outline"
                className="mt-4"
              >
                تلاش مجدد
              </Button>
            </div>
          )}

          {error && (
            <p className="text-red-500 text-sm text-center">{error}</p>
          )}

          {loading && imageUrl && (
            <p className="text-blue-500 text-sm text-center">در حال بررسی...</p>
          )}

          {/* ورود به روش دیگر */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                onClose()
                onShowAnotherMethod?.()
              }}
              className="text-sm text-indigo-600 hover:text-indigo-800 underline transition-colors"
            >
              ورود به روش دیگر
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
