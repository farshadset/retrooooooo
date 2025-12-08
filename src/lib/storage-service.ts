// Storage Service - Unified data persistence layer
// Supports both browser storage and can be easily adapted for server storage
import { storageConfig } from './storage-config'

export interface StorageConfig {
  type: 'browser' | 'server' | 'hybrid'
  prefix?: string
  serverEndpoint?: string
  fallbackToBrowser?: boolean
}

export interface StorageData {
  menuItems: any[]
  categories: any[]
  navbarStyle: string
  dessertsConfig: any
  dessertsDiscountConfig?: any // تخفیف کل بخش دسرها
  categoryDiscounts?: Record<string, { isActive: boolean; percentage: number }> // تخفیف‌های هر دسته‌بندی
  selectedTemplate: string
  theme: any
  lastSaved: string
  version: string
}

export interface StorageResult {
  success: boolean
  data?: StorageData
  error?: string
  timestamp: string
}

class StorageService {
  private config: StorageConfig
  private readonly STORAGE_VERSION = '1.0.0'
  private readonly DEFAULT_PREFIX = 'retro-cafe'

  constructor(config: StorageConfig = { type: 'browser' }) {
    this.config = {
      prefix: this.DEFAULT_PREFIX,
      fallbackToBrowser: true,
      ...config
    }
  }

  // Generate storage key with prefix
  private getKey(key: string): string {
    return `${this.config.prefix}:${key}`
  }

  // Check if browser storage is available (Safari-safe)
  private isBrowserStorageAvailable(): boolean {
    try {
      const test = '__storage_test__'
      const startTime = Date.now()
      localStorage.setItem(test, test)
      const accessTime = Date.now() - startTime
      localStorage.removeItem(test)
      // If access took more than 50ms, consider it unavailable (Safari private mode)
      return accessTime < 50
    } catch {
      return false
    }
  }

  // Browser storage methods
  private async saveToBrowser(data: StorageData): Promise<StorageResult> {
    try {
      if (!this.isBrowserStorageAvailable()) {
        throw new Error('Browser storage not available')
      }

      const storageData = {
        ...data,
        lastSaved: new Date().toISOString(),
        version: this.STORAGE_VERSION
      }

      // Use Safari-safe storage with timeout
      const { safeSetJson } = await import('./safari-safe-storage')
      const success = await safeSetJson(this.getKey('menu-data'), storageData, 50)
      
      if (!success) {
        throw new Error('Failed to save to browser storage (timeout or unavailable)')
      }
      
      return {
        success: true,
        data: storageData,
        timestamp: new Date().toISOString()
      }
    } catch (error) {
      return {
        success: false,
        error: `Browser storage failed: ${error}`,
        timestamp: new Date().toISOString()
      }
    }
  }

  private async loadFromBrowser(): Promise<StorageResult> {
    try {
      if (!this.isBrowserStorageAvailable()) {
        throw new Error('Browser storage not available')
      }

      const stored = localStorage.getItem(this.getKey('menu-data'))
      if (!stored) {
        return {
          success: false,
          error: 'No data found in browser storage',
          timestamp: new Date().toISOString()
        }
      }

      const data = JSON.parse(stored)
      
      // Validate data structure
      if (!this.validateDataStructure(data)) {
        throw new Error('Invalid data structure in storage')
      }

      return {
        success: true,
        data,
        timestamp: new Date().toISOString()
      }
    } catch (error) {
      return {
        success: false,
        error: `Failed to load from browser: ${error}`,
        timestamp: new Date().toISOString()
      }
    }
  }

  // Server storage methods - استفاده از Supabase
  private async saveToServer(data: StorageData): Promise<StorageResult> {
    try {
      console.log('💾 Attempting to save to server (Supabase)...')
      // Use API route for saving (server-side with service role)
      const response = await fetch('/api/menu-data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data }),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        console.error('❌ Server save failed:', result.error)
        throw new Error(result.error || 'Failed to save menu data')
      }

      console.log('✅ Successfully saved to server (Supabase)')
      return {
        success: true,
        data: result.data,
        timestamp: result.timestamp || new Date().toISOString()
      }
    } catch (error: any) {
      console.error('❌ Server storage error:', error)
      return {
        success: false,
        error: `Server storage failed: ${error?.message || error}`,
        timestamp: new Date().toISOString()
      }
    }
  }

  private async loadFromServer(): Promise<StorageResult> {
    try {
      console.log('📥 Attempting to load from server (Supabase)...')
      // Use API route for loading with timeout for iOS Safari
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout (increased for Safari)
      
      try {
        const response = await fetch('/api/menu-data', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          signal: controller.signal,
        })
        
        clearTimeout(timeoutId)

        // Check if response is JSON before parsing
        const contentType = response.headers.get('content-type')
        if (!contentType || !contentType.includes('application/json')) {
          throw new Error('Invalid response format from server')
        }

        const result = await response.json()

        if (!response.ok || !result.success) {
          if (response.status === 404) {
            // No data found is not an error, just return empty
            console.warn('⚠️ No menu data found in Supabase')
            return {
              success: false,
              error: 'No menu data found',
              timestamp: new Date().toISOString()
            }
          }
          console.error('❌ Server load failed:', result.error)
          throw new Error(result.error || 'Failed to load menu data')
        }
        
        // Validate data structure if loaded successfully
        if (result.data && !this.validateDataStructure(result.data)) {
          console.error('❌ Invalid data structure from server')
          return {
            success: false,
            error: 'Invalid data structure from server',
            timestamp: new Date().toISOString()
          }
        }

        console.log('✅ Successfully loaded from server (Supabase)')
        return {
          success: true,
          data: result.data,
          timestamp: result.timestamp || new Date().toISOString()
        }
      } catch (fetchError: any) {
        clearTimeout(timeoutId)
        if (fetchError.name === 'AbortError' || fetchError.message?.includes('timeout')) {
          console.warn('⚠️ Server load timeout - falling back to browser storage')
          throw new Error('Request timeout - server took too long to respond')
        }
        throw fetchError
      }
    } catch (error: any) {
      // Only log network errors once, reduce console noise
      if (error?.message?.includes('fetch') || error?.message?.includes('Network')) {
        console.warn('⚠️ Network error loading from server - using cached data')
      } else {
        console.error('❌ Server load error:', error?.message || error)
      }
      return {
        success: false,
        error: `Failed to load from server: ${error?.message || error}`,
        timestamp: new Date().toISOString()
      }
    }
  }

  // Validate data structure
  private validateDataStructure(data: any): boolean {
    const requiredFields = ['menuItems', 'categories', 'navbarStyle', 'dessertsConfig', 'selectedTemplate']
    
    for (const field of requiredFields) {
      if (!(field in data)) {
        console.warn(`Missing required field: ${field}`)
        return false
      }
    }
    
    return true
  }

  // Public methods
  async saveData(data: Omit<StorageData, 'lastSaved' | 'version'>): Promise<StorageResult> {
    const storageData: StorageData = {
      ...data,
      lastSaved: new Date().toISOString(),
      version: this.STORAGE_VERSION
    }

    console.log(`💾 StorageService.saveData called with type: ${this.config.type}`)

    switch (this.config.type) {
      case 'server':
        try {
          const result = await this.saveToServer(storageData)
          if (result.success) {
            return result
          }
          // Fallback to browser if server fails and fallback is enabled
          if (this.config.fallbackToBrowser) {
            console.warn('Server storage failed, falling back to browser storage')
            return await this.saveToBrowser(storageData)
          }
          return result
        } catch (error) {
          if (this.config.fallbackToBrowser) {
            console.warn('Server storage failed, falling back to browser storage')
            return await this.saveToBrowser(storageData)
          }
          throw error
        }

      case 'hybrid':
        // Try server first, then browser
        console.log('🔄 Hybrid mode: Trying server first...')
        try {
          const serverResult = await this.saveToServer(storageData)
          if (serverResult.success) {
            console.log('✅ Hybrid: Server save successful, also saving to browser as backup')
            // Also save to browser as backup
            await this.saveToBrowser(storageData)
            return serverResult
          } else {
            console.warn('⚠️ Hybrid: Server save failed, falling back to browser:', serverResult.error)
          }
        } catch (error: any) {
          console.error('❌ Hybrid: Server storage error, using browser storage:', error)
        }
        console.log('💾 Hybrid: Saving to browser storage as fallback')
        return await this.saveToBrowser(storageData)

      case 'browser':
      default:
        return await this.saveToBrowser(storageData)
    }
  }

  async loadData(): Promise<StorageResult> {
    switch (this.config.type) {
      case 'server':
        try {
          const result = await this.loadFromServer()
          if (result.success) {
            return result
          }
          // Fallback to browser if server fails and fallback is enabled
          if (this.config.fallbackToBrowser) {
            console.warn('Server load failed, falling back to browser storage')
            return await this.loadFromBrowser()
          }
          return result
        } catch (error) {
          if (this.config.fallbackToBrowser) {
            console.warn('Server load failed, falling back to browser storage')
            return await this.loadFromBrowser()
          }
          throw error
        }

      case 'hybrid':
        // Try server first, then browser
        console.log('🔄 Hybrid mode: Trying to load from server first...')
        try {
          const serverResult = await this.loadFromServer()
          if (serverResult.success) {
            console.log('✅ Hybrid: Successfully loaded from server, syncing to browser')
            // Also sync to browser for offline access
            if (serverResult.data) {
              await this.saveToBrowser(serverResult.data)
            }
            return serverResult
          } else {
            console.warn('⚠️ Hybrid: Server load failed, trying browser storage:', serverResult.error)
          }
        } catch (error: any) {
          console.error('❌ Hybrid: Server load error, trying browser storage:', error)
        }
        console.log('📥 Hybrid: Loading from browser storage as fallback')
        return await this.loadFromBrowser()

      case 'browser':
      default:
        return await this.loadFromBrowser()
    }
  }

  // Clear all stored data
  async clearData(): Promise<StorageResult> {
    try {
      if (this.isBrowserStorageAvailable()) {
        localStorage.removeItem(this.getKey('menu-data'))
      }

      // Clear from Supabase if configured
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      if (supabaseUrl) {
        try {
          const { supabaseStorageService } = await import('./supabase-storage-service')
          await supabaseStorageService.clearData()
        } catch (error) {
          console.warn('Failed to clear Supabase data:', error)
        }
      } else if (this.config.serverEndpoint) {
        try {
          await fetch(`${this.config.serverEndpoint}/api/clear-data`, { method: 'DELETE' })
        } catch (error) {
          console.warn('Failed to clear server data:', error)
        }
      }

      return {
        success: true,
        timestamp: new Date().toISOString()
      }
    } catch (error) {
      return {
        success: false,
        error: `Failed to clear data: ${error}`,
        timestamp: new Date().toISOString()
      }
    }
  }

  // Get storage status
  async getStatus(): Promise<{
    type: string
    available: boolean
    lastSaved?: string
    dataSize?: number
  }> {
    try {
      const data = await this.loadData()
      
      return {
        type: this.config.type,
        available: data.success,
        lastSaved: data.data?.lastSaved,
        dataSize: data.data ? JSON.stringify(data.data).length : 0
      }
    } catch (error) {
      return {
        type: this.config.type,
        available: false
      }
    }
  }

  // Update configuration
  updateConfig(newConfig: Partial<StorageConfig>): void {
    this.config = { ...this.config, ...newConfig }
  }

  // Export data for backup
  async exportData(): Promise<string> {
    const data = await this.loadData()
    if (!data.success || !data.data) {
      throw new Error('No data to export')
    }
    
    return JSON.stringify(data.data, null, 2)
  }

  // Import data from backup
  async importData(jsonData: string): Promise<StorageResult> {
    try {
      const data = JSON.parse(jsonData)
      
      if (!this.validateDataStructure(data)) {
        throw new Error('Invalid backup data structure')
      }

      return await this.saveData(data)
    } catch (error) {
      return {
        success: false,
        error: `Import failed: ${error}`,
        timestamp: new Date().toISOString()
      }
    }
  }
}

// Create default instance with proper config
export const storageService = new StorageService(storageConfig)

// Export the class for custom instances
export { StorageService }
