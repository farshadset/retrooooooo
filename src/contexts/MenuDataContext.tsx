'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode, useRef, useCallback } from 'react'
import { Category, MenuItem, NavbarStyle, DessertsSectionConfig, DessertsDiscountConfig, TemplateType } from '@/types/menu'
// Dynamic import to avoid build-time errors
// import { supabase } from '@/lib/supabase-client'

interface CategoryDiscount {
  isActive: boolean
  percentage: number
}
import { menuData } from '@/data/menu-data'

interface MenuDataContextType {
  // Current data
  menuItems: MenuItem[]
  categories: Category[]
  navbarStyle: NavbarStyle
  selectedTemplate: TemplateType
  dessertsConfig: DessertsSectionConfig
  dessertsDiscountConfig: DessertsDiscountConfig
  categoryDiscounts: Record<string, CategoryDiscount>
  
  // Loading state - prevents flash of wrong content on page refresh
  isLoading: boolean
  
  // Change management
  hasUnsavedChanges: boolean
  pendingChanges: Partial<{
    menuItems: MenuItem[]
    categories: Category[]
    navbarStyle: NavbarStyle
    selectedTemplate: TemplateType
    dessertsConfig: DessertsSectionConfig
    dessertsDiscountConfig: DessertsDiscountConfig
    categoryDiscounts: Record<string, CategoryDiscount>
  }>
  
  // Actions
  updateMenuItems: (items: MenuItem[]) => void
  updateCategories: (categories: Category[]) => void
  updateNavbarStyle: (style: NavbarStyle) => void
  updateTemplate: (template: TemplateType) => void
  updateDessertsConfig: (config: DessertsSectionConfig) => void
  updateDessertsDiscountConfig: (config: DessertsDiscountConfig) => void
  updateCategoryDiscounts: (discounts: Record<string, CategoryDiscount>) => void
  
  // Change confirmation
  confirmChanges: () => Promise<void>
  cancelChanges: () => void
  resetToOriginal: () => void
  
  // Save/load
  saveToStorage: () => Promise<void>
  loadFromStorage: () => Promise<void>
  
  // Admin state
  isAdmin: boolean
  setIsAdmin: (isAdmin: boolean) => void
}

const MenuDataContext = createContext<MenuDataContextType | undefined>(undefined)

interface MenuDataProviderProps {
  children: ReactNode
}

// Default data structure - defined outside component to ensure stability
const defaultData = {
  menuItems: menuData.items,
  categories: menuData.categories,
  navbarStyle: 'text-only' as NavbarStyle,
  selectedTemplate: 'default' as TemplateType,
  dessertsConfig: {
    isVisible: true,
    title: 'کیک و دسر',
    description: 'آیتم خوشمزه برای انتخاب شما',
    order: 1,
    icon: 'cake'
  } as DessertsSectionConfig,
  dessertsDiscountConfig: {
    isActive: false,
    percentage: 10
  } as DessertsDiscountConfig,
  categoryDiscounts: {} as Record<string, CategoryDiscount>
}

export function MenuDataProvider({ children }: MenuDataProviderProps) {

  // Original data (saved state) - start as null to prevent showing stale data
  const [originalData, setOriginalData] = useState<typeof defaultData | null>(null)

  // Current data (working state) - start as null to prevent showing stale data
  const [currentData, setCurrentData] = useState<typeof defaultData | null>(null)
  
  // Pending changes - use defaultData type to avoid null issues
  const [pendingChanges, setPendingChanges] = useState<Partial<typeof defaultData>>({})
  
  // Unsaved changes flag
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  
  // Admin state
  const [isAdmin, setIsAdmin] = useState(false)
  
  // Loading state - prevents flash of wrong content on page refresh
  const [isLoading, setIsLoading] = useState(true)
  
  // Auto-save timer ref
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null)
  const isSavingRef = useRef(false)

  // Use Safari-safe storage utility
  const isLocalStorageAvailable = (): boolean => {
    if (typeof window === 'undefined' || typeof Storage === 'undefined') {
      return false
    }
    try {
      const test = '__localStorage_test__'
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

  // Load data from Supabase (if available) or localStorage
  // Always loads the saved state and sets both originalData and currentData to it
  // This ensures that on page refresh, unsaved changes are discarded and the system reverts to the last saved state
  const loadFromStorage = useCallback(async () => {
    if (typeof window === 'undefined') {
      setIsLoading(false)
      return
    }

    // Set a timeout to ensure loading completes even if something hangs (iOS Safari safety)
    const loadingTimeout = setTimeout(() => {
      console.warn('⚠️ Loading timeout - forcing completion to prevent infinite loading')
      setIsLoading(false)
    }, 3000) // 3 second timeout for iOS Safari (reduced from 5s)

    try {
      // First try Supabase (primary source of truth)
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      let supabaseLoaded = false
      
      if (supabaseUrl) {
        try {
          // Add timeout for Supabase import (iOS Safari safety)
          const supabasePromise = import('@/lib/storage-service')
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Import timeout')), 3000)
          )
          
          const { storageService } = await Promise.race([supabasePromise, timeoutPromise]) as any
          const result = await Promise.race([
            storageService.loadData(),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Load timeout')), 5000))
          ]) as any
          
          if (result.success && result.data) {
            console.log('✅ Menu data loaded from Supabase (saved state)')
            const loadedData = {
              menuItems: (result.data.menuItems || defaultData.menuItems) as MenuItem[],
              categories: (result.data.categories || defaultData.categories) as Category[],
              navbarStyle: (result.data.navbarStyle || defaultData.navbarStyle) as NavbarStyle,
              selectedTemplate: (result.data.selectedTemplate || defaultData.selectedTemplate) as TemplateType,
              dessertsConfig: (result.data.dessertsConfig || defaultData.dessertsConfig) as DessertsSectionConfig,
              dessertsDiscountConfig: (result.data.dessertsDiscountConfig || defaultData.dessertsDiscountConfig) as DessertsDiscountConfig,
              categoryDiscounts: (result.data.categoryDiscounts || defaultData.categoryDiscounts) as Record<string, CategoryDiscount>
            }
            // Set both originalData and currentData to the saved state
            // This ensures unsaved changes are discarded on refresh
            setOriginalData(loadedData)
            setCurrentData(loadedData)
            // Sync to localStorage for fallback (overwrite any local changes) - with iOS Safari safety
            if (isLocalStorageAvailable()) {
              try {
                localStorage.setItem('retro-menu-data', JSON.stringify(loadedData))
                console.log('✅ localStorage synced with Supabase data')
              } catch (e) {
                console.warn('⚠️ Failed to sync to localStorage:', e)
              }
            }
            // Mark loading as complete
            clearTimeout(loadingTimeout)
            setIsLoading(false)
            supabaseLoaded = true
            return
          } else {
            console.warn('⚠️ Supabase returned no data, trying localStorage:', result.error)
          }
        } catch (error) {
          console.error('❌ Failed to load menu data from Supabase:', error)
          console.warn('⚠️ Falling back to localStorage immediately')
          // Continue to localStorage fallback below - don't return here
        }
      }
      
      // Only continue to localStorage if Supabase didn't load successfully
      if (!supabaseLoaded) {
        // Fallback to localStorage only if Supabase failed or not configured
        let saved: string | null = null
        if (isLocalStorageAvailable()) {
          try {
            saved = localStorage.getItem('retro-menu-data')
          } catch (e) {
            console.warn('⚠️ localStorage not available:', e)
          }
        }
        
        if (saved) {
          try {
            // Use Safari-safe JSON parse
            const { safeJsonParse } = await import('@/lib/safari-safe-storage')
            // Define the expected type for parsed data
            type ParsedMenuData = {
              menuItems?: MenuItem[]
              categories?: Category[]
              navbarStyle?: NavbarStyle
              dessertsConfig?: DessertsSectionConfig
              dessertsDiscountConfig?: DessertsDiscountConfig
              categoryDiscounts?: Record<string, CategoryDiscount>
              selectedTemplate?: TemplateType
              theme?: any
            }
            const parsedData = await safeJsonParse<ParsedMenuData | null>(saved, null)
            
            if (!parsedData) {
              throw new Error('Failed to parse data')
            }
            // Convert parsedData to the required format with default values
            const normalizedData = {
              menuItems: parsedData.menuItems || [],
              categories: parsedData.categories || [],
              navbarStyle: parsedData.navbarStyle || 'text-only' as NavbarStyle,
              selectedTemplate: parsedData.selectedTemplate || 'default' as TemplateType,
              dessertsConfig: parsedData.dessertsConfig || {
                isVisible: true,
                title: 'کیک و دسر',
                description: 'آیتم خوشمزه برای انتخاب شما',
                order: 1,
                icon: 'cake'
              } as DessertsSectionConfig,
              dessertsDiscountConfig: parsedData.dessertsDiscountConfig || {
                isActive: false,
                percentage: 10
              } as DessertsDiscountConfig,
              categoryDiscounts: parsedData.categoryDiscounts || {} as Record<string, CategoryDiscount>
            }
            // Set both originalData and currentData to the saved state
            // This ensures unsaved changes are discarded on refresh
            setOriginalData(normalizedData)
            setCurrentData(normalizedData)
            console.log('✅ Menu data loaded from localStorage (saved state)')
            // Mark loading as complete
            clearTimeout(loadingTimeout)
            setIsLoading(false)
            
            // If Supabase is configured but we loaded from localStorage,
            // try to sync localStorage data to Supabase (in background)
            if (supabaseUrl) {
              console.log('🔄 Attempting to sync localStorage data to Supabase...')
              setTimeout(async () => {
                try {
                  const { storageService } = await import('@/lib/storage-service')
                  const storageData = {
                    menuItems: parsedData.menuItems || [],
                    categories: parsedData.categories || [],
                    navbarStyle: parsedData.navbarStyle || 'text-only',
                    dessertsConfig: parsedData.dessertsConfig || {},
                    dessertsDiscountConfig: parsedData.dessertsDiscountConfig || {},
                    categoryDiscounts: parsedData.categoryDiscounts || {},
                    selectedTemplate: parsedData.selectedTemplate || 'default',
                    theme: {}
                  }
                  const syncResult = await storageService.saveData(storageData)
                  if (syncResult.success) {
                    console.log('✅ Successfully synced localStorage data to Supabase')
                  } else {
                    console.warn('⚠️ Failed to sync localStorage to Supabase:', syncResult.error)
                  }
                } catch (error) {
                  console.error('❌ Error syncing to Supabase:', error)
                }
              }, 2000) // Delay to not block initial load
            }
          } catch (error) {
            console.error('Failed to parse saved menu data:', error)
            // Mark loading as complete even on error (will show default data)
            clearTimeout(loadingTimeout)
            setIsLoading(false)
          }
        } else {
          // No saved data in localStorage, use default data
          console.log('ℹ️ No saved menu data found, using defaults')
          setOriginalData(defaultData)
          setCurrentData(defaultData)
          clearTimeout(loadingTimeout)
          setIsLoading(false)
        }
      }
    } catch (error) {
      console.error('❌ Unexpected error in loadFromStorage:', error)
      // Always mark loading as complete, even on error
      clearTimeout(loadingTimeout)
      setIsLoading(false)
    }
  }, [])

  // Load data from Supabase (if available) or localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Add a safety timeout to ensure loading completes even if loadFromStorage hangs (iOS Safari safety)
      const safetyTimeout = setTimeout(() => {
        console.warn('⚠️ Safety timeout triggered - forcing loading to complete')
        setIsLoading(false)
      }, 4000) // 4 second absolute maximum (reduced from 8s for iOS Safari)
      
      loadFromStorage().finally(() => {
        clearTimeout(safetyTimeout)
      })
    } else {
      // Server-side: mark as not loading immediately
      setIsLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Store loadFromStorage in ref to avoid recreating subscription
  const loadFromStorageRef = useRef(loadFromStorage)
  useEffect(() => {
    loadFromStorageRef.current = loadFromStorage
  }, [loadFromStorage])

  // Real-time sync: Subscribe to changes in Supabase (only once on mount)
  useEffect(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (!supabaseUrl || typeof window === 'undefined') {
      return
    }

    console.log('🔄 Setting up real-time subscription for menu data...')
    
    // Dynamic import to avoid build-time errors
    let channel: any = null
    let errorLogged = false // Track if we've already logged an error
    let subscriptionStatus: string | null = null
    
    // Subscribe to changes in the settings table for menu_data (async)
    ;(async () => {
      try {
        const { supabase: supabaseClient } = await import('@/lib/supabase-client')
        
        channel = supabaseClient
          .channel('menu-data-changes')
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'settings',
              filter: 'key=eq.menu_data'
            },
            (payload) => {
              console.log('🔄 Real-time update received for menu_data:', payload)
              // Only reload if this change wasn't made by us (to avoid infinite loops)
              // We check if we're currently saving
              if (!isSavingRef.current) {
                console.log('📥 Reloading menu data due to external change...')
                loadFromStorageRef.current()
              } else {
                console.log('⏭️ Skipping reload - change was made by us')
              }
            }
          )
          .subscribe((status) => {
            // Only log status changes, not repeated errors
            if (status !== subscriptionStatus) {
              subscriptionStatus = status
              
              if (status === 'SUBSCRIBED') {
                console.log('✅ Real-time subscription active for menu data')
                errorLogged = false // Reset error flag on successful subscription
              } else if (status === 'CHANNEL_ERROR') {
                if (!errorLogged) {
                  console.warn('⚠️ Real-time subscription error - WebSocket connection failed (this is normal if offline or Supabase is unreachable)')
                  errorLogged = true
                }
              } else if (status === 'TIMED_OUT') {
                if (!errorLogged) {
                  console.warn('⚠️ Real-time subscription timed out - will retry automatically')
                  errorLogged = true
                }
              }
              // Don't log CLOSED status during normal operation
            }
          })
      } catch (error) {
        console.warn('⚠️ Failed to setup real-time subscription:', error)
      }
    })()

    // Cleanup subscription on unmount
    return () => {
      console.log('🔌 Cleaning up real-time subscription')
      if (channel) {
        import('@/lib/supabase-client').then(({ supabase }) => {
          supabase.removeChannel(channel)
        }).catch(() => {})
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Empty dependency array - only setup once on mount

  // Check for unsaved changes
  useEffect(() => {
    // Don't check for changes if data is still loading
    if (!currentData || !originalData) {
      return
    }
    
    const hasChanges = JSON.stringify(currentData) !== JSON.stringify(originalData)
    setHasUnsavedChanges(hasChanges)
    
    // Update pending changes
    if (hasChanges) {
      const changes: Partial<typeof defaultData> = {}
      Object.keys(currentData).forEach(key => {
        const k = key as keyof typeof defaultData
        if (JSON.stringify(currentData[k]) !== JSON.stringify(originalData[k])) {
          (changes as any)[k] = currentData[k]
        }
      })
      setPendingChanges(changes)
    } else {
      setPendingChanges({})
    }
  }, [currentData, originalData])

  // Storage functions (memoized with useCallback to avoid recreating on each render)
  // updateSavedState: if true, updates the saved state in storage (used by explicit Save)
  //                   if false, skips saving (used by auto-save to prevent overwriting saved state)
  const saveToStorage = useCallback(async (updateSavedState: boolean = true) => {
    if (typeof window !== 'undefined' && currentData) {
      // If this is auto-save (backup only), don't update the saved state in storage
      // This ensures that unsaved changes are not persisted and will be discarded on refresh
      if (!updateSavedState) {
        console.log('💾 Auto-save skipped (preserving saved state, unsaved changes will be discarded on refresh)')
        return
      }

      // Try to save to Supabase first (primary storage)
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      if (supabaseUrl) {
        try {
          const { storageService } = await import('@/lib/storage-service')
          
          // Convert currentData to StorageData format
          const storageData = {
            menuItems: currentData.menuItems,
            categories: currentData.categories,
            navbarStyle: currentData.navbarStyle,
            dessertsConfig: currentData.dessertsConfig,
            dessertsDiscountConfig: currentData.dessertsDiscountConfig, // تخفیف کل بخش دسرها
            categoryDiscounts: currentData.categoryDiscounts, // تخفیف‌های هر دسته‌بندی
            selectedTemplate: currentData.selectedTemplate,
            theme: {} // Theme is stored separately in theme_data
          }
          
          console.log('💾 MenuDataContext: Calling storageService.saveData (updating saved state)...')
          console.log('📦 Saving data:', {
            menuItemsCount: storageData.menuItems.length,
            categoriesCount: storageData.categories.length,
            navbarStyle: storageData.navbarStyle,
            dessertsConfig: storageData.dessertsConfig,
            selectedTemplate: storageData.selectedTemplate
          })
          
          const result = await storageService.saveData(storageData)
          
          if (result.success) {
            console.log('✅ Menu data saved to Supabase successfully (saved state updated)')
            // Only sync to localStorage after successful Supabase save
            // This ensures localStorage is always in sync with Supabase
            if (currentData) {
              localStorage.setItem('retro-menu-data', JSON.stringify(currentData))
              console.log('✅ localStorage synced with Supabase')
            }
            return
          } else {
            console.error('❌ Supabase save failed:', result.error)
            // If Supabase save fails, still save to localStorage as backup
            if (currentData) {
              localStorage.setItem('retro-menu-data', JSON.stringify(currentData))
              console.warn('⚠️ Saved to localStorage as backup. Please check Supabase connection.')
            }
            throw new Error(result.error || 'Failed to save to Supabase')
          }
        } catch (error) {
          console.error('❌ Failed to save menu data to Supabase:', error)
          // If Supabase save fails, still save to localStorage as backup
          if (currentData) {
            localStorage.setItem('retro-menu-data', JSON.stringify(currentData))
            console.warn('⚠️ Saved to localStorage as backup. Please check Supabase connection.')
          }
          throw error // Re-throw to let caller handle
        }
      } else {
        // No Supabase configured - use localStorage only
        if (currentData) {
          localStorage.setItem('retro-menu-data', JSON.stringify(currentData))
          console.log('✅ Menu data saved to localStorage (Supabase not configured, saved state updated)')
        }
      }
    }
  }, [currentData])

  // Auto-save effect: automatically save changes to database after debounce period
  useEffect(() => {
    // Skip auto-save if data is still loading or if already saving
    if (!currentData || !originalData || isSavingRef.current) {
      return
    }
    
    // Skip auto-save if there are no changes
    const hasChanges = JSON.stringify(currentData) !== JSON.stringify(originalData)
    if (!hasChanges) {
      return
    }

    // Clear previous timer
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current)
    }

    // Set new timer for auto-save (2 seconds debounce)
    // Note: Auto-save does NOT update the saved state in storage
    // This ensures that unsaved changes are discarded on page refresh
    // The Save/Cancel buttons should remain visible until user explicitly saves or cancels
    autoSaveTimerRef.current = setTimeout(async () => {
      if (!isSavingRef.current) {
        isSavingRef.current = true
        console.log('💾 Auto-save triggered (skipping to preserve saved state, unsaved changes will be discarded on refresh)...')
        try {
          // Call saveToStorage with false to skip updating saved state
          // This ensures unsaved changes are not persisted and will be discarded on refresh
          await saveToStorage(false)
          // Do NOT update originalData or clear hasUnsavedChanges here
          // Auto-save does not persist unsaved changes - user must explicitly save to persist changes
          // This ensures Save/Cancel buttons remain visible until user clicks Save or Cancel
        } catch (error) {
          console.error('❌ Auto-save failed:', error)
        } finally {
          isSavingRef.current = false
        }
      }
    }, 2000) // 2 seconds debounce

    // Cleanup timer on unmount or when dependencies change
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current)
      }
    }
  }, [currentData, originalData, saveToStorage])

  // Update functions
  const updateMenuItems = (items: MenuItem[]) => {
    setCurrentData(prev => prev ? { ...prev, menuItems: items } : null)
  }

  const updateCategories = (categories: Category[]) => {
    // Ensure desserts category is always first
    const sortedCategories = [...categories].sort((a, b) => {
      if (a.id === 'desserts') return -1
      if (b.id === 'desserts') return 1
      return 0
    })
    setCurrentData(prev => prev ? { ...prev, categories: sortedCategories } : null)
  }

  const updateNavbarStyle = (style: NavbarStyle) => {
    setCurrentData(prev => prev ? { ...prev, navbarStyle: style } : null)
  }

  const updateTemplate = (template: TemplateType) => {
    setCurrentData(prev => prev ? { ...prev, selectedTemplate: template } : null)
  }

  const updateDessertsConfig = (config: DessertsSectionConfig) => {
    setCurrentData(prev => prev ? { ...prev, dessertsConfig: config } : null)
  }

  const updateDessertsDiscountConfig = (config: DessertsDiscountConfig) => {
    setCurrentData(prev => prev ? { ...prev, dessertsDiscountConfig: config } : null)
  }

  const updateCategoryDiscounts = (discounts: Record<string, CategoryDiscount>) => {
    setCurrentData(prev => prev ? { ...prev, categoryDiscounts: discounts } : null)
  }

  // Change confirmation functions
  const confirmChanges = async () => {
    if (!currentData) return
    // Update originalData to match currentData (this becomes the new saved state)
    setOriginalData(currentData)
    setHasUnsavedChanges(false)
    setPendingChanges({})
    // Save to storage with updateSavedState=true to persist the changes
    // This is the only way to update the saved state in storage
    await saveToStorage(true)
  }

  const cancelChanges = () => {
    if (!originalData) return
    setCurrentData(originalData)
    setHasUnsavedChanges(false)
    setPendingChanges({})
  }

  const resetToOriginal = () => {
    if (!originalData) return
    setCurrentData(originalData)
    setHasUnsavedChanges(false)
    setPendingChanges({})
  }

  const value: MenuDataContextType = {
    // Current data - use default data if still loading
    menuItems: currentData?.menuItems ?? defaultData.menuItems,
    categories: currentData?.categories ?? defaultData.categories,
    navbarStyle: currentData?.navbarStyle ?? defaultData.navbarStyle,
    selectedTemplate: currentData?.selectedTemplate ?? defaultData.selectedTemplate,
    dessertsConfig: currentData?.dessertsConfig ?? defaultData.dessertsConfig,
    dessertsDiscountConfig: currentData?.dessertsDiscountConfig ?? defaultData.dessertsDiscountConfig,
    categoryDiscounts: currentData?.categoryDiscounts ?? defaultData.categoryDiscounts,
    
    // Loading state
    isLoading,
    
    // Change management
    hasUnsavedChanges,
    pendingChanges,
    
    // Actions
    updateMenuItems,
    updateCategories,
    updateNavbarStyle,
    updateTemplate,
    updateDessertsConfig,
    updateDessertsDiscountConfig,
    updateCategoryDiscounts,
    
    // Change confirmation
    confirmChanges,
    cancelChanges,
    resetToOriginal,
    
    // Save/load
    saveToStorage,
    loadFromStorage,
    
    // Admin state
    isAdmin,
    setIsAdmin
  }

  return (
    <MenuDataContext.Provider value={value}>
      {children}
    </MenuDataContext.Provider>
  )
}

export function useMenuData() {
  const context = useContext(MenuDataContext)
  if (context === undefined) {
    throw new Error('useMenuData must be used within a MenuDataProvider')
  }
  return context
}
