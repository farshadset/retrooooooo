'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { X, Fingerprint, Shield, AlertTriangle } from 'lucide-react'
import { startAuthentication } from '@simplewebauthn/browser'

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
  const [deviceMismatch, setDeviceMismatch] = useState(false)
  const [isChecking, setIsChecking] = useState(false)

  // Check if user has biometric credential
  useEffect(() => {
    if (isOpen) {
      // Even without username, try to check (API will handle it)
      checkCredential()
    } else {
      setError('')
      setStatusMessage('')
      setHasCredential(null)
      setDeviceMismatch(false)
      setIsChecking(false)
    }
  }, [isOpen])

  const checkCredential = async () => {
    setIsChecking(true)
    setHasCredential(null)
    
    try {
      // Add timeout to prevent infinite waiting
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10000) // 10 second timeout
      
      const response = await fetch('/api/admin/biometric/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username: username || '' }),
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)

      const data = await response.json()

      if (response.ok && data.success) {
        setHasCredential(data.hasCredential)
      } else {
        setHasCredential(false)
      }
    } catch (err: any) {
      console.error('Check error:', err)
      if (err.name === 'AbortError') {
        setError('زمان بررسی به پایان رسید. لطفاً دوباره تلاش کنید.')
      }
      setHasCredential(false)
    } finally {
      setIsChecking(false)
    }
  }

  const handleAuthenticate = async () => {
    setLoading(true)
    setError('')
    setStatusMessage('در حال دریافت اطلاعات از سرور...')

    try {
      // Step 1: Get authentication options from server
      // اگر username خالی باشد، از حالت Discoverable استفاده میشه
      const optionsResponse = await fetch('/api/admin/biometric/login-options', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username: username || '' }),
      })

      const optionsData = await optionsResponse.json()

      if (!optionsResponse.ok || !optionsData.success) {
        throw new Error(optionsData.error || 'خطا در دریافت اطلاعات')
      }

      setStatusMessage('لطفا با استفاده از Face ID، Touch ID یا قفل صفحه تأیید کنید...')

      // Step 2: Start WebAuthn authentication (this triggers biometric prompt)
      // در حالت discoverable، مرورگر credential های موجود روی این دستگاه رو نشون میده
      const credential = await startAuthentication(optionsData.options)

      setStatusMessage('در حال بررسی...')

      // Step 3: Send credential to server for verification
      const verifyResponse = await fetch('/api/admin/biometric/login-verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: username || '',
          credential,
          challenge: optionsData.challenge,
          sessionId: optionsData.sessionId, // فقط در حالت discoverable
          discoverable: optionsData.discoverable // نشان میده که آیا حالت discoverable هست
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
        // Could be: user cancelled, or credential doesn't exist on this device
        // Show device mismatch message - user doesn't have credential on this device
        setDeviceMismatch(true)
        setError('')
      } else if (err.name === 'InvalidStateError') {
        // Credential doesn't exist on this device
        setDeviceMismatch(true)
        setError('')
      } else if (err.name === 'NotSupportedError') {
        setError('این مرورگر یا دستگاه از احراز هویت بیومتریک پشتیبانی نمی‌کند.')
      } else if (err.message?.includes('No credentials') || err.message?.includes('این دستگاه')) {
        // No matching credential on this device
        setDeviceMismatch(true)
        setError('')
      } else {
        setError(err.message || 'خطا در احراز هویت')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setError('')
    setStatusMessage('')
    setDeviceMismatch(false)
    setIsChecking(false)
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
            <div className="space-y-4">
              <div className="text-center py-6">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
                  <Fingerprint className="w-8 h-8 text-blue-600 animate-pulse" />
                </div>
                <p className="text-sm text-gray-700">در حال بررسی...</p>
                {error && (
                  <p className="text-red-500 text-sm mt-2">{error}</p>
                )}
              </div>
              
              {/* ورود به روش دیگر - Always visible even while checking */}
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
            </div>
          ) : hasCredential === false ? (
            <div className="space-y-4">
              <div className="text-center py-6">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-100 rounded-full mb-4">
                  <Shield className="w-8 h-8 text-yellow-600" />
                </div>
                <p className="text-sm text-gray-700 mb-2">
                  احراز هویت بیومتریک برای این کاربر تنظیم نشده است
                </p>
                <p className="text-xs text-gray-500">
                  ابتدا وارد شوید و از منوی همبرگر، "مدیریت بیومتریک" را انتخاب کنید
                </p>
              </div>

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
            </div>
          ) : deviceMismatch ? (
            <div className="space-y-4">
              <div className="text-center py-6">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-orange-100 rounded-full mb-4">
                  <AlertTriangle className="w-8 h-8 text-orange-600" />
                </div>
                <p className="text-sm text-gray-700 mb-2 font-medium">
                  شما با این دستگاه هویت بیومتریک را ثبت نکردید
                </p>
                <p className="text-xs text-gray-500 leading-relaxed">
                  لطفاً به بخش <strong>مدیریت احراز هویت بیومتریک</strong> مراجعه کنید
                  <br />
                  (ابتدا با روش دیگری وارد شوید، سپس از منو "مدیریت بیومتریک" را انتخاب کنید)
                </p>
              </div>

              {/* دکمه تلاش مجدد */}
              <Button 
                onClick={() => {
                  setDeviceMismatch(false)
                  setError('')
                }} 
                variant="outline"
                className="w-full"
              >
                تلاش مجدد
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
