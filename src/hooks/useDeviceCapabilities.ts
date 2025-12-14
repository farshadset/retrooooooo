'use client'

import { useEffect, useState } from 'react'

interface DeviceCapabilities {
  supportsWebGL: boolean
  supportsHardwareAcceleration: boolean
  isLowEndDevice: boolean
  isMobile: boolean
  isIOS: boolean
  isAndroid: boolean
  isSafari: boolean
  recommendedBackgroundType: 'webgl' | 'css' | 'static'
}

/**
 * Hook to detect device capabilities and recommend the best background type
 * Uses progressive enhancement: WebGL > CSS > Static
 */
export function useDeviceCapabilities(): DeviceCapabilities {
  const [capabilities, setCapabilities] = useState<DeviceCapabilities>(() => {
    if (typeof window === 'undefined') {
      return {
        supportsWebGL: false,
        supportsHardwareAcceleration: false,
        isLowEndDevice: true,
        isMobile: false,
        isIOS: false,
        isAndroid: false,
        isSafari: false,
        recommendedBackgroundType: 'static',
      }
    }

    return detectCapabilities()
  })

  useEffect(() => {
    setCapabilities(detectCapabilities())
  }, [])

  return capabilities
}

function detectCapabilities(): DeviceCapabilities {
  if (typeof window === 'undefined') {
    return {
      supportsWebGL: false,
      supportsHardwareAcceleration: false,
      isLowEndDevice: true,
      isMobile: false,
      isIOS: false,
      isAndroid: false,
      isSafari: false,
      recommendedBackgroundType: 'static',
    }
  }

  // Detect platform
  const userAgent = navigator.userAgent
  const isIOS = /iPad|iPhone|iPod/.test(userAgent) || 
               (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const isAndroid = /Android/.test(userAgent)
  const isMobile = isIOS || isAndroid || /Mobile/.test(userAgent)
  const isSafari = /^((?!chrome|android).)*safari/i.test(userAgent) ||
                  (userAgent.includes('Safari') && !userAgent.includes('Chrome'))

  // Detect WebGL support
  let supportsWebGL = false
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    supportsWebGL = !!gl
  } catch (e) {
    supportsWebGL = false
  }

  // Detect hardware acceleration
  let supportsHardwareAcceleration = false
  try {
    const testEl = document.createElement('div')
    testEl.style.transform = 'translateZ(0)'
    const computed = window.getComputedStyle(testEl)
    supportsHardwareAcceleration = computed.transform !== 'none' || computed.webkitTransform !== 'none'
  } catch (e) {
    supportsHardwareAcceleration = false
  }

  // Detect low-end device
  // Check for low memory, old devices, or known slow devices
  const isLowEndDevice = 
    // iOS devices older than iPhone 8 (A10 chip)
    (isIOS && /iPhone[1-7]|iPad[1-4]|iPod/.test(userAgent)) ||
    // Android devices with low RAM (heuristic)
    (isAndroid && /Android [1-7]\./.test(userAgent)) ||
    // Devices with low pixel ratio (often older devices)
    (window.devicePixelRatio && window.devicePixelRatio < 2 && isMobile) ||
    // No hardware acceleration
    !supportsHardwareAcceleration ||
    // Safari on iOS (more conservative)
    (isSafari && isIOS)

  // Safari iOS detection
  const isSafariIOS = isSafari && isIOS

  // Determine recommended background type
  let recommendedBackgroundType: 'webgl' | 'css' | 'static' = 'css'
  
  // Safari iOS همیشه static برای اطمینان از عدم کرش
  if (isSafariIOS) {
    recommendedBackgroundType = 'static'
  } else if (supportsWebGL && !isLowEndDevice && !isSafari) {
    // Use WebGL for modern, powerful devices (not Safari)
    recommendedBackgroundType = 'webgl'
  } else if (supportsHardwareAcceleration && !isLowEndDevice) {
    // Use CSS animations for devices with hardware acceleration
    recommendedBackgroundType = 'css'
  } else {
    // Use static gradients for low-end devices
    recommendedBackgroundType = 'static'
  }

  return {
    supportsWebGL,
    supportsHardwareAcceleration,
    isLowEndDevice,
    isMobile,
    isIOS,
    isAndroid,
    isSafari,
    recommendedBackgroundType,
  }
}




