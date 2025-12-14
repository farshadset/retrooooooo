/**
 * Safari-Safe Storage Utilities
 * 
 * Safari (especially iOS) has strict limitations on localStorage access:
 * - localStorage can be slow or blocked in private mode
 * - Synchronous access can block rendering
 * - Must handle errors gracefully
 * 
 * This module provides async, non-blocking storage utilities
 * that work reliably across all browsers, especially Safari.
 */

/**
 * Check if localStorage is available and accessible
 */
export function isStorageAvailable(): boolean {
  if (typeof window === 'undefined' || typeof Storage === 'undefined') {
    return false
  }
  
  try {
    const test = '__storage_test__'
    const startTime = Date.now()
    localStorage.setItem(test, test)
    const accessTime = Date.now() - startTime
    localStorage.removeItem(test)
    
    // If access took more than 50ms, consider it unavailable (Safari private mode)
    return accessTime < 50
  } catch (e) {
    return false
  }
}

/**
 * Async localStorage.getItem with timeout and error handling
 */
export async function safeGetItem(key: string, timeout = 100): Promise<string | null> {
  if (!isStorageAvailable()) {
    return null
  }
  
  return new Promise((resolve) => {
    const startTime = Date.now()
    
    try {
      const value = localStorage.getItem(key)
      const accessTime = Date.now() - startTime
      
      // If access was fast enough, return value
      if (accessTime < timeout) {
        resolve(value)
        return
      }
      
      // If too slow, return null (Safari private mode or slow storage)
      console.warn(`localStorage.getItem('${key}') took ${accessTime}ms, skipping for performance`)
      resolve(null)
    } catch (error) {
      // Silent fail - return null
      resolve(null)
    }
  })
}

/**
 * Async localStorage.setItem with timeout and error handling
 */
export async function safeSetItem(key: string, value: string, timeout = 100): Promise<boolean> {
  if (!isStorageAvailable()) {
    return false
  }
  
  return new Promise((resolve) => {
    const startTime = Date.now()
    
    try {
      localStorage.setItem(key, value)
      const accessTime = Date.now() - startTime
      
      // If access was fast enough, return success
      if (accessTime < timeout) {
        resolve(true)
        return
      }
      
      // If too slow, return false (Safari private mode or slow storage)
      console.warn(`localStorage.setItem('${key}') took ${accessTime}ms, skipping for performance`)
      resolve(false)
    } catch (error) {
      // Silent fail - return false
      resolve(false)
    }
  })
}

/**
 * Async JSON.parse with error handling
 */
export async function safeJsonParse<T>(json: string | null, fallback: T): Promise<T> {
  if (!json) {
    return fallback
  }
  
  return new Promise((resolve) => {
    try {
      const parsed = JSON.parse(json) as T
      resolve(parsed)
    } catch (error) {
      console.warn('JSON.parse failed, using fallback:', error)
      resolve(fallback)
    }
  })
}

/**
 * Async JSON.stringify with error handling
 */
export async function safeJsonStringify<T>(data: T, fallback = '{}'): Promise<string> {
  return new Promise((resolve) => {
    try {
      const stringified = JSON.stringify(data)
      resolve(stringified)
    } catch (error) {
      console.warn('JSON.stringify failed, using fallback:', error)
      resolve(fallback)
    }
  })
}

/**
 * Get item and parse as JSON with fallback
 */
export async function safeGetJson<T>(key: string, fallback: T, timeout = 100): Promise<T> {
  const value = await safeGetItem(key, timeout)
  return safeJsonParse(value, fallback)
}

/**
 * Stringify and set item
 */
export async function safeSetJson<T>(key: string, data: T, timeout = 100): Promise<boolean> {
  const stringified = await safeJsonStringify(data)
  return safeSetItem(key, stringified, timeout)
}




