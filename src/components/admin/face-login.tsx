'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { X, Fingerprint, Shield, Lock, Eye, EyeOff, Smartphone } from 'lucide-react'
import { startAuthentication, startRegistration } from '@simplewebauthn/browser'

interface FaceLoginProps {
  isOpen: boolean
  onClose: () => void
  username: string
  onSuccess: (admin: { id: string; email: string; name: string }) => void
  onShowAnotherMethod?: () => void
}

export function FaceLogin({
  isOpen,
  onClose,
  username,
  onSuccess,
  onShowAnotherMethod
}: FaceLoginProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [hasCredential, setHasCredential] = useState<boolean | null>(null)
  const [isSameDevice, setIsSameDevice] = useState<boolean | null>(null)
  
  // Password verification state (for setup flow)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isPasswordVerified, setIsPasswordVerified] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [pendingCredentialId, setPendingCredentialId] = useState<string | null>(null)

  // Check if user has biometric credential
  useEffect(() => {
    if (isOpen && username) {
      checkCredential()
    } else if (!isOpen) {
      resetState()
    }
  }, [isOpen, username])

  const resetState = () => {
    setError('')
    setStatusMessage('')
    setHasCredential(null)
    setIsSameDevice(null)
    setPassword('')
    setShowPassword(false)
    setIsPasswordVerified(false)
    setPasswordError('')
    setPendingCredentialId(null)
  }

  const checkCredential = async () => {
    try {
      const response = await fetch('/api/admin/biometric/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setHasCredential(data.hasCredential)
      } else {
        setHasCredential(false)
      }
    } catch (err) {
      console.error('Check error:', err)
      setHasCredential(false)
    }
  }

  const verifyPassword = async () => {
    if (!password) {
      setPasswordError('رمز عبور الزامی است')
      return
    }

    setLoading(true)
    setPasswordError('')

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setIsPasswordVerified(true)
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

  const handleRegisterBiometric = async () => {
    setLoading(true)
    setError('')
    setStatusMessage('در حال دریافت اطلاعات از سرور...')

    try {
      // اگر credential قبلی وجود داره و دستگاه یکسان نیست، اول پاکش کن
      if (hasCredential && !isSameDevice && password) {
        setStatusMessage('در حال حذف احراز هویت قبلی...')
        const deleteResponse = await fetch('/api/admin/biometric/delete', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ username, password }),
        })

        const deleteData = await deleteResponse.json()
        if (!deleteResponse.ok || !deleteData.success) {
          throw new Error(deleteData.error || 'خطا در حذف احراز هویت قبلی')
        }
      }

      // Step 1: Get registration options from server
      setStatusMessage('در حال دریافت اطلاعات ثبت...')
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
        // Biometric registered successfully, now login automatically
        setHasCredential(true)
        setIsSameDevice(true)
        setIsPasswordVerified(false)
        setPassword('')
        setPendingCredentialId(null)
        alert('احراز هویت بیومتریک با موفقیت ثبت شد. حالا می‌توانید با بیومتریک وارد شوید.')
      } else {
        throw new Error(verifyData.error || 'خطا در ثبت بیومتریک')
      }
    } catch (err: any) {
      console.error('Registration error:', err)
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
      } else {
        setError(err.message || 'خطا در ثبت بیومتریک')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleAuthenticate = async () => {
    setLoading(true)
    setError('')
    setStatusMessage('در حال دریافت اطلاعات از سرور...')

    try {
      // Step 1: Get authentication options from server
      const optionsResponse = await fetch('/api/admin/biometric/login-options', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username }),
      })

      const optionsData = await optionsResponse.json()

      if (!optionsResponse.ok || !optionsData.success) {
        throw new Error(optionsData.error || 'خطا در دریافت اطلاعات')
      }

      setStatusMessage('لطفا با استفاده از Face ID، Touch ID یا قفل صفحه تأیید کنید...')

      // Step 2: Start WebAuthn authentication (this triggers biometric prompt)
      const credential = await startAuthentication(optionsData.options)

      setStatusMessage('در حال بررسی دستگاه...')

      // Step 3: Check if this device matches the stored credential
      const deviceCheckResponse = await fetch('/api/admin/biometric/check-device', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          username, 
          credentialId: credential.id 
        }),
      })

      const deviceCheckData = await deviceCheckResponse.json()

      if (!deviceCheckResponse.ok || !deviceCheckData.success) {
        throw new Error('خطا در بررسی دستگاه')
      }

      // اگر دستگاه یکسان نیست، باید رمز بخواد و credential قبلی رو پاک کنه
      if (deviceCheckData.hasCredential && !deviceCheckData.isSameDevice) {
        setError('این دستگاه با دستگاهی که احراز هویت بیومتریک در آن ثبت شده متفاوت است.')
        setStatusMessage('')
        setPendingCredentialId(credential.id)
        setIsSameDevice(false)
        setLoading(false)
        return
      }

      setStatusMessage('در حال بررسی...')

      // Step 4: Send credential to server for verification
      const verifyResponse = await fetch('/api/admin/biometric/login-verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          credential,
          challenge: optionsData.challenge
        }),
      })

      const verifyData = await verifyResponse.json()

      if (verifyResponse.ok && verifyData.success) {
        setStatusMessage('')
        onSuccess(verifyData.admin)
        onClose()
      } else {
        throw new Error(verifyData.error || 'احراز هویت ناموفق')
      }
    } catch (err: any) {
      console.error('Authentication error:', err)
      setStatusMessage('')
      
      // Handle specific WebAuthn errors
      if (err.name === 'NotAllowedError') {
        setError('احراز هویت لغو شد. لطفا دوباره تلاش کنید.')
      } else if (err.name === 'InvalidStateError') {
        setError('این دستگاه برای این کاربر ثبت نشده است.')
      } else if (err.name === 'NotSupportedError') {
        setError('این مرورگر یا دستگاه از احراز هویت بیومتریک پشتیبانی نمی‌کند.')
      } else {
        setError(err.message || 'خطا در احراز هویت')
      }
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
          <CardTitle className="text-center text-lg text-black">ورود با احراز هویت بیومتریک</CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {hasCredential === null ? (
            <div className="text-center py-8">
              <p className="text-sm text-gray-700">در حال بررسی...</p>
            </div>
          ) : hasCredential === false ? (
            <div className="space-y-4">
              {!isPasswordVerified ? (
                // Step 1: Ask for password
                <>
                  <div className="text-center py-4">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-100 rounded-full mb-4">
                      <Shield className="w-8 h-8 text-yellow-600" />
                    </div>
                    <p className="text-sm text-gray-700 mb-2">
                      احراز هویت بیومتریک برای این کاربر تنظیم نشده است
                    </p>
                    <p className="text-xs text-gray-500 mb-4">
                      برای فعال‌سازی، ابتدا رمز عبور خود را وارد کنید
                    </p>
                  </div>

                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="رمز عبور"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && verifyPassword()}
                      className="w-full px-3 py-2 pr-3 pl-10 text-right border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/80"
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
                    <Lock className="w-4 h-4 ml-2" />
                    {loading ? 'در حال بررسی...' : 'تأیید رمز عبور'}
                  </Button>

                  {/* ورود به روش دیگر */}
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        handleClose()
                        onShowAnotherMethod?.()
                      }}
                      className="text-sm text-indigo-600 hover:text-indigo-800 underline transition-colors"
                    >
                      ورود به روش دیگر
                    </button>
                  </div>
                </>
              ) : (
                // Step 2: Show biometric registration
                <>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <Smartphone className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-blue-800 font-medium mb-1">
                          فعال‌سازی احراز هویت بیومتریک
                        </p>
                        <p className="text-xs text-blue-700">
                          با ثبت این قابلیت، می‌توانید با Face ID، Touch ID یا قفل صفحه وارد شوید.
                          اطلاعات بیومتریک شما فقط در همین دستگاه ذخیره می‌شود و به سرور ارسال نمی‌شود.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="text-center py-6">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-gray-100 rounded-full mb-4">
                      <Fingerprint className="w-10 h-10 text-gray-600" />
                    </div>
                    <p className="text-sm text-gray-700">
                      با کلیک روی دکمه زیر، سیستم از شما می‌خواهد
                      <br />
                      با Face ID، Touch ID یا قفل صفحه تأیید کنید
                    </p>
                  </div>

                  {statusMessage && (
                    <p className="text-sm text-center text-blue-600">{statusMessage}</p>
                  )}

                  {error && (
                    <p className="text-red-500 text-sm text-center">{error}</p>
                  )}

                  <Button 
                    onClick={handleRegisterBiometric} 
                    className="w-full"
                    disabled={loading}
                  >
                    <Fingerprint className="w-4 h-4 ml-2" />
                    {loading ? 'در حال ثبت...' : 'ثبت احراز هویت بیومتریک'}
                  </Button>

                  {/* ورود به روش دیگر */}
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        handleClose()
                        onShowAnotherMethod?.()
                      }}
                      className="text-sm text-indigo-600 hover:text-indigo-800 underline transition-colors"
                    >
                      ورود به روش دیگر
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : isSameDevice === false ? (
            // Device mismatch - need password to delete old credential and register new one
            <div className="space-y-4">
              {!isPasswordVerified ? (
                // Step 1: Ask for password
                <>
                  <div className="text-center py-4">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-100 rounded-full mb-4">
                      <Shield className="w-8 h-8 text-yellow-600" />
                    </div>
                    <p className="text-sm text-gray-700 mb-2">
                      این دستگاه با دستگاهی که احراز هویت بیومتریک در آن ثبت شده متفاوت است
                    </p>
                    <p className="text-xs text-gray-500 mb-4">
                      برای ثبت احراز هویت بیومتریک در این دستگاه، ابتدا رمز عبور خود را وارد کنید
                    </p>
                  </div>

                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="رمز عبور"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && verifyPassword()}
                      className="w-full px-3 py-2 pr-3 pl-10 text-right border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/80"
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
                    <Lock className="w-4 h-4 ml-2" />
                    {loading ? 'در حال بررسی...' : 'تأیید رمز عبور'}
                  </Button>

                  {/* ورود به روش دیگر */}
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        handleClose()
                        onShowAnotherMethod?.()
                      }}
                      className="text-sm text-indigo-600 hover:text-indigo-800 underline transition-colors"
                    >
                      ورود به روش دیگر
                    </button>
                  </div>
                </>
              ) : (
                // Step 2: Show biometric registration (will delete old credential first)
                <>
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <Smartphone className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-yellow-800 font-medium mb-1">
                          ثبت احراز هویت بیومتریک در دستگاه جدید
                        </p>
                        <p className="text-xs text-yellow-700">
                          احراز هویت بیومتریک قبلی حذف می‌شود و احراز هویت جدید برای این دستگاه ثبت می‌شود.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="text-center py-6">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-gray-100 rounded-full mb-4">
                      <Fingerprint className="w-10 h-10 text-gray-600" />
                    </div>
                    <p className="text-sm text-gray-700">
                      با کلیک روی دکمه زیر، سیستم از شما می‌خواهد
                      <br />
                      با Face ID، Touch ID یا قفل صفحه تأیید کنید
                    </p>
                  </div>

                  {statusMessage && (
                    <p className="text-sm text-center text-blue-600">{statusMessage}</p>
                  )}

                  {error && (
                    <p className="text-red-500 text-sm text-center">{error}</p>
                  )}

                  <Button 
                    onClick={handleRegisterBiometric} 
                    className="w-full"
                    disabled={loading}
                  >
                    <Fingerprint className="w-4 h-4 ml-2" />
                    {loading ? 'در حال ثبت...' : 'ثبت احراز هویت بیومتریک'}
                  </Button>

                  {/* ورود به روش دیگر */}
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        handleClose()
                        onShowAnotherMethod?.()
                      }}
                      className="text-sm text-indigo-600 hover:text-indigo-800 underline transition-colors"
                    >
                      ورود به روش دیگر
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <div className="text-center py-6">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-100 rounded-full mb-4">
                  <Fingerprint className="w-10 h-10 text-blue-600" />
                </div>
                <p className="text-sm text-gray-700">
                  با کلیک روی دکمه زیر، سیستم از شما می‌خواهد
                  <br />
                  با Face ID، Touch ID یا قفل صفحه تأیید کنید
                </p>
              </div>

              {statusMessage && (
                <p className="text-sm text-center text-blue-600">{statusMessage}</p>
              )}

              {error && (
                <p className="text-red-500 text-sm text-center">{error}</p>
              )}

              <Button 
                onClick={handleAuthenticate} 
                className="w-full"
                disabled={loading}
              >
                <Fingerprint className="w-4 h-4 ml-2" />
                {loading ? 'در حال بررسی...' : 'ورود با بیومتریک'}
              </Button>

              {/* ورود به روش دیگر */}
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    handleClose()
                    onShowAnotherMethod?.()
                  }}
                  className="text-sm text-indigo-600 hover:text-indigo-800 underline transition-colors"
                >
                  ورود به روش دیگر
                </button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
