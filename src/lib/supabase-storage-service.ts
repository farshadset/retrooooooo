// Supabase Storage Service - برای ذخیره‌سازی داده‌ها در Supabase
import { supabase, setCurrentUser } from './supabase-client'
import { supabaseServer } from './supabase-server'
import { StorageData, StorageResult } from './storage-service'

interface MenuStorageRow {
  id: string
  menu_data: StorageData
  updated_by?: string
  updated_at: string
  created_at: string
}

export class SupabaseStorageService {
  private readonly TABLE_NAME = 'settings' // استفاده از جدول settings برای ذخیره menu data
  private readonly KEY_NAME = 'menu_data'

  /**
   * ذخیره داده‌ها در Supabase
   */
  async saveData(data: StorageData, userId?: string): Promise<StorageResult> {
    try {
      // Set current user if provided
      if (userId) {
        await setCurrentUser(userId)
      }

      // Use server client to bypass RLS
      const { data: existing, error: selectError } = await supabaseServer
        .from(this.TABLE_NAME)
        .select('id')
        .eq('key', this.KEY_NAME)
        .single()

      const menuData = {
        ...data,
        lastSaved: new Date().toISOString(),
        version: '1.0.0'
      }

      let result

      if (existing) {
        // Update existing - use server client to bypass RLS
        const { data: updated, error } = await supabaseServer
          .from(this.TABLE_NAME)
          .update({
            value: menuData,
            updated_at: new Date().toISOString(),
            ...(userId && { updated_by: userId })
          })
          .eq('key', this.KEY_NAME)
          .select()
          .single()

        if (error) throw error
        result = updated
      } else {
        // Insert new - use server client to bypass RLS
        const { data: inserted, error } = await supabaseServer
          .from(this.TABLE_NAME)
          .insert({
            key: this.KEY_NAME,
            value: menuData,
            ...(userId && { updated_by: userId })
          })
          .select()
          .single()

        if (error) throw error
        result = inserted
      }

      return {
        success: true,
        data: result.value as StorageData,
        timestamp: new Date().toISOString()
      }
    } catch (error: any) {
      console.error('Supabase save error:', error)
      return {
        success: false,
        error: `Supabase save failed: ${error?.message || error}`,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * بارگذاری داده‌ها از Supabase
   */
  async loadData(): Promise<StorageResult> {
    try {
      // Use client for read (public read is allowed via RLS)
      const { data, error } = await supabase
        .from(this.TABLE_NAME)
        .select('value, updated_at')
        .eq('key', this.KEY_NAME)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          // No rows found - return empty result
          return {
            success: false,
            error: 'No data found in Supabase',
            timestamp: new Date().toISOString()
          }
        }
        throw error
      }

      if (!data || !data.value) {
        return {
          success: false,
          error: 'Invalid data structure',
          timestamp: new Date().toISOString()
        }
      }

      return {
        success: true,
        data: data.value as StorageData,
        timestamp: data.updated_at || new Date().toISOString()
      }
    } catch (error: any) {
      console.error('Supabase load error:', error)
      return {
        success: false,
        error: `Supabase load failed: ${error?.message || error}`,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * پاک کردن داده‌ها
   */
  async clearData(): Promise<StorageResult> {
    try {
      // Use server client for delete to bypass RLS
      const { error } = await supabaseServer
        .from(this.TABLE_NAME)
        .delete()
        .eq('key', this.KEY_NAME)

      if (error) throw error

      return {
        success: true,
        timestamp: new Date().toISOString()
      }
    } catch (error: any) {
      return {
        success: false,
        error: `Supabase clear failed: ${error?.message || error}`,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * بررسی اتصال و وضعیت
   */
  async testConnection(): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from(this.TABLE_NAME)
        .select('count')
        .limit(1)

      return !error
    } catch (error) {
      console.error('Supabase connection test failed:', error)
      return false
    }
  }
}

// Export singleton instance
export const supabaseStorageService = new SupabaseStorageService()

