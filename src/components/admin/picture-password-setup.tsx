'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { X, Image as ImageIcon, Lock } from 'lucide-react'
import { uploadImage } from '@/lib/image-upload'

interface PicturePasswordSetupProps {
  isOpen: boolean
  onClose: () => void
  username: string
  password: string // این prop برای سازگاری حفظ شده، ولی کامپوننت خودش رمز می‌خواهد
  onSuccess: () => void
}

export function PicturePasswordSetup({
  isOpen,
  onClose,
  username,
  password: _password, // eslint-disable-line @typescript-eslint/no-unused-vars
  onSuccess
}: PicturePasswordSetupProps) {
  // مرحله: 'check' برای بررسی وضعیت، 'verify' برای تأیید رمز، 'image'/'point'/'number' برای تنظیم
  const [step, setStep] = useState<'check' | 'verify' | 'image' | 'point' | 'number'>('check')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [selectedPoint, setSelectedPoint] = useState<{ x: number; y: number } | null>(null)
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [acceptableRadius, setAcceptableRadius] = useState<string>('30')
  const [radiusError, setRadiusError] = useState('')
  const [existingPicturePassword, setExistingPicturePassword] = useState<any>(null)
  const [isLoadingExisting, setIsLoadingExisting] = useState(false)
  
  // برای تأیید رمز عبور
  const [verifyPassword, setVerifyPassword] = useState('')
  const [isVerified, setIsVerified] = useState(false)
  const [pendingAction, setPendingAction] = useState<'add' | 'delete' | null>(null)
  
  const imageRef = useRef<HTMLImageElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isOpen && username) {
      loadExistingPicturePassword()
    } else if (!isOpen) {
      // Reset state when modal closes
      setStep('check')
      setImageUrl(null)
      setImagePreview(null)
      setImageFile(null)
      setSelectedPoint(null)
      setSelectedNumber(null)
      setError('')
      setAcceptableRadius('30')
      setRadiusError('')
      setExistingPicturePassword(null)
      setVerifyPassword('')
      setIsVerified(false)
      setPendingAction(null)
    }
  }, [isOpen, username])

  const loadExistingPicturePassword = async () => {
    if (!username) return
    
    setIsLoadingExisting(true)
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
        setExistingPicturePassword(data.picturePassword)
        if (data.picturePassword.imageUrl) {
          setImageUrl(data.picturePassword.imageUrl)
        }
        if (data.picturePassword.acceptableRadius) {
          setAcceptableRadius(String(data.picturePassword.acceptableRadius))
        }
        setStep('check')
      } else {
        setExistingPicturePassword(null)
        setStep('check')
      }
    } catch (err) {
      console.error('Load existing error:', err)
      setStep('check')
    } finally {
      setIsLoadingExisting(false)
    }
  }

  // تأیید رمز عبور با سرور
  const handleVerifyPassword = async () => {
    if (!verifyPassword.trim()) {
      setError('لطفا رمز عبور را وارد کنید')
      return
    }

    setLoading(true)
    setError('')

    try {
      // تأیید رمز عبور با استفاده از API لاگین
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password: verifyPassword }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setIsVerified(true)
        
        if (pendingAction === 'add') {
          setStep('image')
        } else if (pendingAction === 'delete') {
          // مستقیم حذف کن
          await performDelete()
        }
      } else {
        setError('رمز عبور اشتباه است')
      }
    } catch (err) {
      console.error('Verify error:', err)
      setError('خطا در ارتباط با سرور')
    } finally {
      setLoading(false)
    }
  }

  // شروع فرآیند اضافه کردن
  const startAddProcess = () => {
    setPendingAction('add')
    setVerifyPassword('')
    setError('')
    setStep('verify')
  }

  // شروع فرآیند حذف
  const startDeleteProcess = () => {
    if (!confirm('آیا مطمئن هستید که می‌خواهید Picture Password را حذف کنید؟')) {
      return
    }
    setPendingAction('delete')
    setVerifyPassword('')
    setError('')
    setStep('verify')
  }

  // اجرای حذف
  const performDelete = async () => {
    if (!username || !verifyPassword) return
    
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/admin/picture-password/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password: verifyPassword }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setExistingPicturePassword(null)
        setImageUrl(null)
        setIsVerified(false)
        setPendingAction(null)
        setVerifyPassword('')
        setStep('check')
        alert('Picture Password با موفقیت حذف شد')
      } else {
        setError(data.error || 'خطا در حذف Picture Password')
        setStep('check')
      }
    } catch (err) {
      console.error('Delete error:', err)
      setError('خطا در ارتباط با سرور')
      setStep('check')
    } finally {
      setLoading(false)
    }
  }

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('فقط فایل‌های تصویری مجاز هستند')
      return
    }

    setImageFile(file)
    setError('')

    // Create preview
    const reader = new FileReader()
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleImageClick = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!imageRef.current || step !== 'point') return

    const rect = imageRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    // Normalize coordinates to image dimensions
    const img = imageRef.current
    const scaleX = img.naturalWidth / rect.width
    const scaleY = img.naturalHeight / rect.height

    setSelectedPoint({
      x: x * scaleX,
      y: y * scaleY
    })
  }

  const handleSave = async () => {
    if (!imageFile || !selectedPoint || selectedNumber === null) {
      setError('لطفا تمام مراحل را کامل کنید')
      return
    }

    if (!username || !verifyPassword) {
      setError('نام کاربری و رمز عبور الزامی است')
      return
    }

    // اعتبارسنجی شعاع قابل قبول
    let radiusValue = parseInt(acceptableRadius)
    
    // اگر خالی بود یا نامعتبر بود، به 30 برگردان
    if (isNaN(radiusValue) || !acceptableRadius || acceptableRadius.trim() === '') {
      radiusValue = 30
      setAcceptableRadius('30')
    }
    
    if (radiusValue < 30) {
      setRadiusError('شعاع باید بالای 30 پیکسل باشد')
      setError('لطفاً شعاع قابل قبول را اصلاح کنید')
      return
    }
    
    setRadiusError('')

    setLoading(true)
    setError('')

    try {
      // Upload image first
      const uploadResult = await uploadImage(imageFile, 'picture-password')
      
      if (!uploadResult.success || !uploadResult.url) {
        setError(uploadResult.error || 'خطا در آپلود تصویر')
        setLoading(false)
        return
      }

      const finalImageUrl = uploadResult.url

      const response = await fetch('/api/admin/picture-password/setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          password: verifyPassword,
          imageUrl: finalImageUrl,
          pointX: selectedPoint.x,
          pointY: selectedPoint.y,
          selectedNumber,
          acceptableRadius: radiusValue
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        onSuccess()
        onClose()
      } else {
        setError(data.error || 'خطا در ذخیره Picture Password')
      }
    } catch (err) {
      console.error('Setup error:', err)
      setError('خطا در ارتباط با سرور')
    } finally {
      setLoading(false)
    }
  }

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
        className="modal-content w-full max-w-2xl shadow-2xl relative z-[999999] overflow-hidden max-h-[90vh] overflow-y-auto"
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
          <CardTitle className="text-center text-lg text-black">مدیریت Picture Password</CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Loading state */}
          {isLoadingExisting && (
            <div className="text-center py-8">
              <p className="text-sm text-gray-700">در حال بارگذاری...</p>
            </div>
          )}

          {/* Check step - نمایش وضعیت فعلی */}
          {!isLoadingExisting && step === 'check' && (
            <div className="space-y-4">
              {existingPicturePassword ? (
                // اگر Picture Password وجود دارد
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
                  <p className="text-sm font-medium text-blue-900">
                    Picture Password فعال است
                  </p>
                  {existingPicturePassword.imageUrl && (
                    <div className="relative">
                      <img
                        src={existingPicturePassword.imageUrl}
                        alt="Current Picture Password"
                        className="w-full h-auto rounded-lg max-h-48 object-contain"
                      />
                    </div>
                  )}
                  <p className="text-xs text-gray-600 text-center">
                    برای تنظیم Picture Password جدید، ابتدا باید مورد فعلی را حذف کنید
                  </p>
                  <Button
                    onClick={startDeleteProcess}
                    variant="outline"
                    className="w-full text-red-600 hover:text-red-700 hover:bg-red-50"
                    disabled={loading}
                  >
                    حذف Picture Password
                  </Button>
                </div>
              ) : (
                // اگر Picture Password وجود ندارد
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3">
                  <p className="text-sm text-gray-700 text-center">
                    Picture Password تنظیم نشده است
                  </p>
                  <Button
                    onClick={startAddProcess}
                    className="w-full"
                    disabled={loading}
                  >
                    افزودن Picture Password
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Verify step - تأیید رمز عبور */}
          {step === 'verify' && (
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2 text-gray-700">
                <Lock size={20} />
                <p className="text-sm">
                  برای {pendingAction === 'add' ? 'افزودن' : 'حذف'} Picture Password، رمز عبور خود را وارد کنید
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-black mb-2">
                  رمز عبور
                </label>
                <input
                  type="password"
                  value={verifyPassword}
                  onChange={(e) => setVerifyPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleVerifyPassword()
                    }
                  }}
                  className="w-full px-4 py-3 border-none outline-none rounded-[15px] bg-[#ccc] shadow-[inset_2px_5px_10px_rgba(0,0,0,0.3)] transition-colors duration-300 text-[#333] focus:bg-white"
                  placeholder="رمز عبور"
                  autoFocus
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    setStep('check')
                    setPendingAction(null)
                    setVerifyPassword('')
                    setError('')
                  }}
                  variant="outline"
                  className="flex-1"
                  disabled={loading}
                >
                  انصراف
                </Button>
                <Button
                  onClick={handleVerifyPassword}
                  disabled={loading || !verifyPassword.trim()}
                  className="flex-1"
                >
                  {loading ? 'در حال بررسی...' : 'تأیید'}
                </Button>
              </div>
            </div>
          )}

          {/* Step 1: Image Selection */}
          {step === 'image' && (
            <div className="space-y-4">
              <p className="text-sm text-gray-700 text-center">
                مرحله 1: تصویر را انتخاب کنید
              </p>
              
              {!imagePreview ? (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                    id="image-upload"
                  />
                  <label
                    htmlFor="image-upload"
                    className="cursor-pointer flex flex-col items-center gap-4"
                  >
                    <ImageIcon size={48} className="text-gray-400" />
                    <span className="text-sm text-gray-600">برای انتخاب تصویر کلیک کنید</span>
                  </label>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-auto rounded-lg max-h-96 object-contain"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => {
                        setImagePreview(null)
                        setImageFile(null)
                      }}
                      variant="outline"
                      className="flex-1"
                    >
                      تغییر تصویر
                    </Button>
                    <Button
                      onClick={() => setStep('point')}
                      className="flex-1"
                    >
                      ادامه
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Point Selection */}
          {step === 'point' && imagePreview && (
            <div className="space-y-4">
              <p className="text-sm text-gray-700 text-center">
                مرحله 2: روی تصویر کلیک کنید تا نقطه مخفی را تعیین کنید
              </p>
              
              <div className="relative border-2 border-gray-300 rounded-lg overflow-hidden" ref={containerRef}>
                <img
                  ref={imageRef}
                  src={imagePreview}
                  alt="Select point"
                  onClick={handleImageClick}
                  className="w-full h-auto cursor-crosshair max-h-96 object-contain"
                  style={{ userSelect: 'none' }}
                />
                {selectedPoint && (
                  <div
                    className="absolute w-4 h-4 bg-red-500 rounded-full border-2 border-white transform -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                    style={{
                      left: `${(selectedPoint.x / (imageRef.current?.naturalWidth || 1)) * 100}%`,
                      top: `${(selectedPoint.y / (imageRef.current?.naturalHeight || 1)) * 100}%`,
                    }}
                  />
                )}
              </div>
              
              {selectedPoint && (
                <div className="flex gap-2">
                  <Button
                    onClick={() => setSelectedPoint(null)}
                    variant="outline"
                    className="flex-1"
                  >
                    تغییر نقطه
                  </Button>
                  <Button
                    onClick={() => setStep('number')}
                    className="flex-1"
                  >
                    ادامه
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Number Selection */}
          {step === 'number' && (
            <div className="space-y-4">
              <p className="text-sm text-gray-700 text-center">
                مرحله 3: عددی بین 0 تا 9 را انتخاب کنید
              </p>
              
              <div className="grid grid-cols-5 gap-4">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                  <button
                    key={num}
                    onClick={() => setSelectedNumber(num)}
                    className={`p-4 text-2xl font-bold rounded-lg border-2 transition-all ${
                      selectedNumber === num
                        ? 'bg-blue-500 text-white border-blue-600'
                        : 'bg-gray-100 text-gray-700 border-gray-300 hover:border-blue-400'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>

              {selectedNumber !== null && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-black mb-2">
                      شعاع قابل قبول (پیکسل) - پیش‌فرض: 30
                    </label>
                    <input
                      type="text"
                      value={acceptableRadius}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '') // فقط اعداد
                        setAcceptableRadius(value)
                        setRadiusError('')
                        
                        // اعتبارسنجی در زمان تایپ
                        if (value && parseInt(value) < 30) {
                          setRadiusError('شعاع باید بالای 30 پیکسل باشد')
                        } else {
                          setRadiusError('')
                        }
                      }}
                      onBlur={(e) => {
                        // اگر خالی بود، به 30 برگردان
                        if (!e.target.value || e.target.value.trim() === '') {
                          setAcceptableRadius('30')
                          setRadiusError('')
                        } else {
                          const numValue = parseInt(e.target.value)
                          if (isNaN(numValue) || numValue < 30) {
                            setRadiusError('شعاع باید بالای 30 پیکسل باشد')
                          } else {
                            setRadiusError('')
                          }
                        }
                      }}
                      className="w-full px-4 py-3 border-none outline-none rounded-[15px] bg-[#ccc] shadow-[inset_2px_5px_10px_rgba(0,0,0,0.3)] transition-colors duration-300 text-[#333] focus:bg-white"
                      placeholder="30"
                    />
                    {radiusError && (
                      <p className="text-red-500 text-sm mt-1">{radiusError}</p>
                    )}
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setStep('point')}
                      variant="outline"
                      className="flex-1"
                    >
                      بازگشت
                    </Button>
                    <Button
                      onClick={handleSave}
                      disabled={loading}
                      className="flex-1"
                    >
                      {loading ? 'در حال ذخیره...' : 'ذخیره'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="text-red-500 text-sm text-center">{error}</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
