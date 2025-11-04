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

export function MenuDataProvider({ children }: MenuDataProviderProps) {
  // Original data (saved state)
  const [originalData, setOriginalData] = useState({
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
  })

  // Current data (working state)
  const [currentData, setCurrentData] = useState(originalData)
  
  // Pending changes
  const [pendingChanges, setPendingChanges] = useState<Partial<typeof originalData>>({})
  
  // Unsaved changes flag
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  
  // Admin state
  const [isAdmin, setIsAdmin] = useState(false)
  
  // Auto-save timer ref
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null)
  const isSavingRef = useRef(false)

  // Load data from Supabase (if available) or localStorage
  const loadFromStorage = useCallback(async () => {
    if (typeof window !== 'undefined') {
      // First try Supabase (primary source of truth)
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      if (supabaseUrl) {
        try {
          const { storageService } = await import('@/lib/storage-service')
          const result = await storageService.loadData()
          
          if (result.success && result.data) {
            console.log('✅ Menu data loaded from Supabase')
            const loadedData = {
              menuItems: (result.data.menuItems || originalData.menuItems) as MenuItem[],
              categories: (result.data.categories || originalData.categories) as Category[],
              navbarStyle: (result.data.navbarStyle || originalData.navbarStyle) as NavbarStyle,
              selectedTemplate: (result.data.selectedTemplate || originalData.selectedTemplate) as TemplateType,
              dessertsConfig: (result.data.dessertsConfig || originalData.dessertsConfig) as DessertsSectionConfig,
              dessertsDiscountConfig: (result.data.dessertsDiscountConfig || originalData.dessertsDiscountConfig) as DessertsDiscountConfig,
              categoryDiscounts: (result.data.categoryDiscounts || originalData.categoryDiscounts) as Record<string, CategoryDiscount>
            }
            setOriginalData(loadedData)
            setCurrentData(loadedData)
            // Sync to localStorage for fallback (overwrite any local changes)
            localStorage.setItem('retro-menu-data', JSON.stringify(loadedData))
            console.log('✅ localStorage synced with Supabase data')
            return
          } else {
            console.warn('⚠️ Supabase returned no data, trying localStorage:', result.error)
          }
        } catch (error) {
          console.error('❌ Failed to load menu data from Supabase:', error)
          console.warn('⚠️ Falling back to localStorage')
        }
      }
      
      // Fallback to localStorage only if Supabase failed or not configured
      const saved = localStorage.getItem('retro-menu-data')
      if (saved) {
        try {
          const parsedData = JSON.parse(saved)
          setOriginalData(parsedData)
          setCurrentData(parsedData)
          console.log('✅ Menu data loaded from localStorage')
          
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
        }
      }
    }
  }, [originalData])

  // Load data from Supabase (if available) or localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      loadFromStorage()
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
    const hasChanges = JSON.stringify(currentData) !== JSON.stringify(originalData)
    setHasUnsavedChanges(hasChanges)
    
    // Update pending changes
    if (hasChanges) {
      const changes: Partial<typeof originalData> = {}
      Object.keys(currentData).forEach(key => {
        const k = key as keyof typeof currentData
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
  const saveToStorage = useCallback(async () => {
    if (typeof window !== 'undefined') {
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
          
          console.log('💾 MenuDataContext: Calling storageService.saveData...')
          console.log('📦 Saving data:', {
            menuItemsCount: storageData.menuItems.length,
            categoriesCount: storageData.categories.length,
            navbarStyle: storageData.navbarStyle,
            dessertsConfig: storageData.dessertsConfig,
            selectedTemplate: storageData.selectedTemplate
          })
          
          const result = await storageService.saveData(storageData)
          
          if (result.success) {
            console.log('✅ Menu data saved to Supabase successfully')
            // Only sync to localStorage after successful Supabase save
            // This ensures localStorage is always in sync with Supabase
            localStorage.setItem('retro-menu-data', JSON.stringify(currentData))
            console.log('✅ localStorage synced with Supabase')
            return
          } else {
            console.error('❌ Supabase save failed:', result.error)
            // If Supabase save fails, still save to localStorage as backup
            localStorage.setItem('retro-menu-data', JSON.stringify(currentData))
            console.warn('⚠️ Saved to localStorage as backup. Please check Supabase connection.')
            // Don't show alert for auto-save failures to avoid interrupting user
            throw new Error(result.error || 'Failed to save to Supabase')
          }
        } catch (error) {
          console.error('❌ Failed to save menu data to Supabase:', error)
          // If Supabase save fails, still save to localStorage as backup
          localStorage.setItem('retro-menu-data', JSON.stringify(currentData))
          console.warn('⚠️ Saved to localStorage as backup. Please check Supabase connection.')
          throw error // Re-throw to let caller handle
        }
      } else {
        // No Supabase configured - use localStorage only
        localStorage.setItem('retro-menu-data', JSON.stringify(currentData))
        console.log('✅ Menu data saved to localStorage (Supabase not configured)')
      }
    }
  }, [currentData])

  // Auto-save effect: automatically save changes to database after debounce period
  useEffect(() => {
    // Skip auto-save if there are no changes or if already saving
    const hasChanges = JSON.stringify(currentData) !== JSON.stringify(originalData)
    if (!hasChanges || isSavingRef.current) {
      return
    }

    // Clear previous timer
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current)
    }

    // Set new timer for auto-save (2 seconds debounce)
    autoSaveTimerRef.current = setTimeout(async () => {
      if (!isSavingRef.current) {
        isSavingRef.current = true
        console.log('💾 Auto-saving menu data changes...')
        try {
          await saveToStorage()
          // Update originalData after successful save
          setOriginalData(currentData)
          setHasUnsavedChanges(false)
          setPendingChanges({})
          console.log('✅ Menu data auto-saved successfully')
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
    setCurrentData(prev => ({ ...prev, menuItems: items }))
  }

  const updateCategories = (categories: Category[]) => {
    // Ensure desserts category is always first
    const sortedCategories = [...categories].sort((a, b) => {
      if (a.id === 'desserts') return -1
      if (b.id === 'desserts') return 1
      return 0
    })
    setCurrentData(prev => ({ ...prev, categories: sortedCategories }))
  }

  const updateNavbarStyle = (style: NavbarStyle) => {
    setCurrentData(prev => ({ ...prev, navbarStyle: style }))
  }

  const updateTemplate = (template: TemplateType) => {
    setCurrentData(prev => ({ ...prev, selectedTemplate: template }))
  }

  const updateDessertsConfig = (config: DessertsSectionConfig) => {
    setCurrentData(prev => ({ ...prev, dessertsConfig: config }))
  }

  const updateDessertsDiscountConfig = (config: DessertsDiscountConfig) => {
    setCurrentData(prev => ({ ...prev, dessertsDiscountConfig: config }))
  }

  const updateCategoryDiscounts = (discounts: Record<string, CategoryDiscount>) => {
    setCurrentData(prev => ({ ...prev, categoryDiscounts: discounts }))
  }

  // Change confirmation functions
  const confirmChanges = async () => {
    setOriginalData(currentData)
    setHasUnsavedChanges(false)
    setPendingChanges({})
    await saveToStorage()
  }

  const cancelChanges = () => {
    setCurrentData(originalData)
    setHasUnsavedChanges(false)
    setPendingChanges({})
  }

  const resetToOriginal = () => {
    setCurrentData(originalData)
    setHasUnsavedChanges(false)
    setPendingChanges({})
  }

  const value: MenuDataContextType = {
    // Current data
    menuItems: currentData.menuItems,
    categories: currentData.categories,
    navbarStyle: currentData.navbarStyle,
    selectedTemplate: currentData.selectedTemplate,
    dessertsConfig: currentData.dessertsConfig,
    dessertsDiscountConfig: currentData.dessertsDiscountConfig,
    categoryDiscounts: currentData.categoryDiscounts,
    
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
