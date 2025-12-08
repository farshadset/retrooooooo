'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { X, Fingerprint, Trash2, Smartphone, Shield, Lock, Eye, EyeOff, ChevronRight, Monitor } from 'lucide-react'
// Lazy load WebAuthn to prevent iOS Safari issues on page load
// Only import when actually needed (when user clicks register)

interface DeviceInfo {
  deviceModel?: string
  deviceType?: string
  browserName?: string
  browserVersion?: string
}

interface Device {
  id: string
  device_name: string | null
  device_info: DeviceInfo | null
  created_at: string
  last_used_at: string | null
}

interface FaceLockSetupProps {
  isOpen: boolean
  onClose: () => void
  username: string
  onSuccess: () => void
}

export function FaceLockSetup({
  isOpen,
  onClose,
  username,
  onSuccess
}: FaceLockSetupProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [existingCredential, setExistingCredential] = useState<any>(null)
  const [isLoadingExisting, setIsLoadingExisting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  
  // Password verification state
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isPasswordVerified, setIsPasswordVerified] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  
  // Devices list state
  const [showDevicesList, setShowDevicesList] = useState(false)
  const [devices, setDevices] = useState<Device[]>([])
  const [loadingDevices, setLoadingDevices] = useState(false)
  const [deletingDeviceId, setDeletingDeviceId] = useState<string | null>(null)
  const [currentDeviceName, setCurrentDeviceName] = useState<string>('')

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      resetState()
    }
  }, [isOpen])

  const resetState = () => {
    setError('')
    setExistingCredential(null)
    setStatusMessage('')
    setPassword('')
    setShowPassword(false)
    setIsPasswordVerified(false)
    setPasswordError('')
    setShowDevicesList(false)
    setDevices([])
    setDeletingDeviceId(null)
    setCurrentDeviceName('')
  }

  // Load devices list
  const loadDevices = async () => {
    setLoadingDevices(true)
    try {
      const response = await fetch('/api/admin/biometric/list-devices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setDevices(data.devices || [])
        setCurrentDeviceName(data.currentDeviceName || '')
      } else {
        setError(data.error || 'خطا در دریافت لیست دستگاه‌ها')
      }
    } catch (err) {
      console.error('Load devices error:', err)
      setError('خطا در ارتباط با سرور')
    } finally {
      setLoadingDevices(false)
    }
  }

  // Check if device name matches current device
  const isCurrentDevice = (deviceName: string | null): boolean => {
    if (!deviceName || !currentDeviceName) return false
    // مقایسه نام دستگاه - اگه شامل هم باشن یعنی match هست
    return deviceName === currentDeviceName || 
           deviceName.includes(currentDeviceName) || 
           currentDeviceName.includes(deviceName)
  }

  // Delete a specific device
  const deleteDevice = async (deviceId: string) => {
    if (!confirm('آیا مطمئن هستید که می‌خواهید این دستگاه را حذف کنید؟')) {
      return
    }

    setDeletingDeviceId(deviceId)
    try {
      const response = await fetch('/api/admin/biometric/delete-device', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password, deviceId }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        // Remove from local list
        setDevices(prev => prev.filter(d => d.id !== deviceId))
        // Update existingCredential if needed
        if (devices.length === 1) {
          setExistingCredential(null)
        }
      } else {
        setError(data.error || 'خطا در حذف دستگاه')
      }
    } catch (err) {
      console.error('Delete device error:', err)
      setError('خطا در ارتباط با سرور')
    } finally {
      setDeletingDeviceId(null)
    }
  }

  // Open devices list
  const handleShowDevices = async () => {
    setShowDevicesList(true)
    await loadDevices()
  }

  const verifyPassword = async () => {
    if (!password) {
      setPasswordError('رمز عبور الزامی است')
      return
    }

    setLoading(true)
    setPasswordError('')

    try {
      const response = await fetch('/api/admin/biometric/get', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setIsPasswordVerified(true)
        setExistingCredential(data.credential)
      } else {
        setPasswordError(data.error || 'رمز عبور اشتباه است')
      }
    } catch (err) {
      console.error('Password verify error:', err)
      setPasswordError('خطا در ارتباط با سرور')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async () => {
    setLoading(true)
    setError('')
    setStatusMessage('در حال دریافت اطلاعات از سرور...')

    try {
      // Step 1: Get registration options from server
      const optionsResponse = await fetch('/api/admin/biometric/register-options', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      })

      const optionsData = await optionsResponse.json()

      if (!optionsResponse.ok || !optionsData.success) {
        throw new Error(optionsData.error || 'خطا در دریافت اطلاعات ثبت')
      }

      setStatusMessage('لطفا با استفاده از Face ID، Touch ID یا قفل صفحه تأیید کنید...')

      // Step 2: Start WebAuthn registration (this triggers biometric prompt)
      // Lazy load WebAuthn to prevent iOS Safari issues on page load
      const { startRegistration } = await import('@simplewebauthn/browser')
      const credential = await startRegistration(optionsData.options)

      setStatusMessage('در حال ثبت در سرور...')

      // Step 3: Send credential to server for verification and storage
      const verifyResponse = await fetch('/api/admin/biometric/register-verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          password,
          credential,
          challenge: optionsData.challenge
        }),
      })

      const verifyData = await verifyResponse.json()

      if (verifyResponse.ok && verifyData.success) {
        setStatusMessage('')
        alert('احراز هویت بیومتریک با موفقیت ثبت شد')
        onSuccess()
        onClose()
      } else {
        throw new Error(verifyData.error || 'خطا در ثبت بیومتریک')
      }
    } catch (err: any) {
      console.error('Registration error:', err)
      console.error('Error name:', err.name)
      console.error('Error message:', err.message)
      setStatusMessage('')
      
      // Handle specific WebAuthn errors
      if (err.name === 'NotAllowedError') {
        if (err.message?.includes('denied') || err.message?.includes('cancel')) {
          setError('عملیات توسط کاربر لغو شد.')
        } else if (err.message?.includes('timed out')) {
          setError('زمان عملیات به پایان رسید. لطفا دوباره تلاش کنید.')
        } else {
          setError('دسترسی به قابلیت بیومتریک لغو شد. لطفا مطمئن شوید که قفل صفحه (PIN/Pattern/Password) روی دستگاه تنظیم شده است.')
        }
      } else if (err.name === 'InvalidStateError') {
        setError('این دستگاه قبلاً ثبت شده است.')
      } else if (err.name === 'NotSupportedError') {
        setError('این مرورگر یا دستگاه از احراز هویت بیومتریک پشتیبانی نمی‌کند.')
      } else if (err.name === 'SecurityError') {
        setError('خطای امنیتی: لطفا مطمئن شوید که از HTTPS استفاده می‌کنید.')
      } else if (err.name === 'UnknownError' || err.message?.includes('credential manager')) {
        setError('خطا در ارتباط با مدیر اعتبارسنجی دستگاه. لطفا مطمئن شوید قفل صفحه (PIN/الگو/رمز) روی دستگاه تنظیم شده است و دوباره تلاش کنید.')
      } else if (err.name === 'AbortError') {
        setError('عملیات لغو شد.')
      } else {
        setError(err.message || 'خطا در ثبت بیومتریک. لطفا دوباره تلاش کنید.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('آیا مطمئن هستید که می‌خواهید احراز هویت بیومتریک را حذف کنید؟')) {
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/admin/biometric/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setExistingCredential(null)
        setError('')
        alert('احراز هویت بیومتریک با موفقیت حذف شد')
      } else {
        setError(data.error || 'خطا در حذف')
      }
    } catch (err) {
      console.error('Delete error:', err)
      setError('خطا در ارتباط با سرور')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    resetState()
    onClose()
  }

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
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose()
        }
      }}
    >
      <Card 
        className="modal-content w-full max-w-md shadow-2xl relative z-[999999] overflow-hidden"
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
          onClick={handleClose}
          className="absolute top-2 left-2 p-1 h-8 w-8 hover:bg-transparent z-10"
          style={{ color: '#080702' }}
        >
          <X size={16} />
        </Button>
        
        <CardHeader>
          <CardTitle className="text-center text-lg text-black">مدیریت بیومتریک</CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {!isPasswordVerified ? (
            // Password verification step
            <div className="space-y-4">
              <div className="text-center py-4">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
                  <Lock className="w-8 h-8 text-blue-600" />
                </div>
                <p className="text-sm text-gray-700 mb-2">برای مدیریت بیومتریک، رمز عبور خود را وارد کنید</p>
              </div>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="رمز عبور"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && verifyPassword()}
                  className="w-full px-3 py-2 pr-3 pl-10 text-right border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  style={{ direction: 'rtl' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {passwordError && (
                <p className="text-red-500 text-sm text-center">{passwordError}</p>
              )}

              <Button 
                onClick={verifyPassword} 
                className="w-full"
                disabled={loading || !password}
              >
                {loading ? 'در حال بررسی...' : 'تأیید رمز عبور'}
              </Button>
            </div>
          ) : isLoadingExisting ? (
            <div className="text-center py-8">
              <p className="text-sm text-gray-700">در حال بارگذاری...</p>
            </div>
          ) : showDevicesList ? (
            // Devices list view
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDevicesList(false)}
                  className="text-gray-600 hover:text-gray-800"
                >
                  → بازگشت
                </Button>
                <h3 className="text-sm font-medium text-black">دستگاه‌های فعال</h3>
              </div>

              {loadingDevices ? (
                <div className="text-center py-8">
                  <p className="text-sm text-gray-700">در حال بارگذاری...</p>
                </div>
              ) : devices.length === 0 ? (
                <div className="text-center py-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
                    <Monitor className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-sm text-gray-500">هیچ دستگاهی ثبت نشده است</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {devices.map((device) => {
                    const isCurrent = isCurrentDevice(device.device_name)
                    const info = device.device_info
                    return (
                      <div 
                        key={device.id}
                        className={`p-3 rounded-lg border transition-colors ${
                          isCurrent 
                            ? 'bg-green-50 border-green-300' 
                            : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3">
                            <div className={`p-2 rounded-full flex-shrink-0 ${isCurrent ? 'bg-green-100' : 'bg-blue-100'}`}>
                              <Smartphone className={`w-4 h-4 ${isCurrent ? 'text-green-600' : 'text-blue-600'}`} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-sm font-medium text-gray-800">
                                  {device.device_name || 'دستگاه نامشخص'}
                                </p>
                                {isCurrent && (
                                  <span className="text-[10px] bg-green-500 text-white px-1.5 py-0.5 rounded-full whitespace-nowrap">
                                    این دستگاه
                                  </span>
                                )}
                              </div>
                              
                              {/* اطلاعات تکمیلی دستگاه */}
                              {info && (
                                <div className="mt-1 space-y-0.5">
                                  {info.deviceModel && (
                                    <p className="text-xs text-gray-600">
                                      <span className="text-gray-400">مدل: </span>
                                      <span className="font-mono text-gray-700">{info.deviceModel}</span>
                                    </p>
                                  )}
                                  {(info.browserName || info.browserVersion) && (
                                    <p className="text-xs text-gray-600">
                                      <span className="text-gray-400">مرورگر: </span>
                                      <span className="text-gray-700">{info.browserName} {info.browserVersion}</span>
                                    </p>
                                  )}
                                </div>
                              )}
                              
                              <p className="text-xs text-gray-500 mt-1">
                                ثبت: {new Date(device.created_at).toLocaleDateString('fa-IR')}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteDevice(device.id)}
                            disabled={deletingDeviceId === device.id}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 flex-shrink-0"
                          >
                            {deletingDeviceId === device.id ? (
                              <span className="text-xs">...</span>
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {error && (
                <p className="text-red-500 text-sm text-center">{error}</p>
              )}
            </div>
          ) : existingCredential ? (
            // Main menu when credential exists
            <div className="space-y-4">
              <div className="text-center py-4">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                  <Shield className="w-8 h-8 text-green-600" />
                </div>
                <p className="text-sm text-gray-700 mb-2">احراز هویت بیومتریک فعال است</p>
              </div>

              {/* Menu options */}
              <div className="space-y-2">
                {/* Register new device */}
                <button
                  onClick={handleRegister}
                  disabled={loading}
                  className="w-full flex items-center justify-between p-4 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Fingerprint className="w-5 h-5 text-blue-600" />
                    <span className="text-sm font-medium text-blue-800">ثبت احراز هویت بیومتریک</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-blue-400" style={{ transform: 'rotate(180deg)' }} />
                </button>

                {/* View active devices */}
                <button
                  onClick={handleShowDevices}
                  className="w-full flex items-center justify-between p-4 bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Monitor className="w-5 h-5 text-purple-600" />
                    <span className="text-sm font-medium text-purple-800">دستگاه‌های فعال</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-purple-400" style={{ transform: 'rotate(180deg)' }} />
                </button>
              </div>

              {statusMessage && (
                <p className="text-sm text-center text-blue-600">{statusMessage}</p>
              )}

              {error && (
                <p className="text-red-500 text-sm text-center">{error}</p>
              )}
            </div>
          ) : (
            // No credential - show menu
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <Smartphone className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-blue-800 font-medium mb-1">
                      احراز هویت بیومتریک
                    </p>
                    <p className="text-xs text-blue-700">
                      با ثبت این قابلیت، می‌توانید با Face ID، Touch ID یا قفل صفحه وارد شوید.
                    </p>
                  </div>
                </div>
              </div>

              {/* Menu options */}
              <div className="space-y-2">
                {/* Register new device */}
                <button
                  onClick={handleRegister}
                  disabled={loading}
                  className="w-full flex items-center justify-between p-4 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Fingerprint className="w-5 h-5 text-blue-600" />
                    <span className="text-sm font-medium text-blue-800">ثبت احراز هویت بیومتریک</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-blue-400" style={{ transform: 'rotate(180deg)' }} />
                </button>

                {/* View active devices */}
                <button
                  onClick={handleShowDevices}
                  className="w-full flex items-center justify-between p-4 bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Monitor className="w-5 h-5 text-purple-600" />
                    <span className="text-sm font-medium text-purple-800">دستگاه‌های فعال</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-purple-400" style={{ transform: 'rotate(180deg)' }} />
                </button>
              </div>

              {statusMessage && (
                <p className="text-sm text-center text-blue-600">{statusMessage}</p>
              )}

              {error && (
                <p className="text-red-500 text-sm text-center">{error}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
