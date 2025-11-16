'use client'



import React, { useState, useMemo, useEffect } from 'react'

import { createPortal } from 'react-dom'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

import { Button } from '@/components/ui/button'

import { Badge } from '@/components/ui/badge'
import { IOSSwitch } from '@/components/ui/ios-switch'

import { useTheme } from '@/contexts/ThemeContext'

import { useMenuData } from '@/contexts/MenuDataContext'



import { ThemeConfig } from '@/types/theme'

import { Category, MenuItem, NavbarStyle, DessertsSectionConfig } from '@/types/menu'

// Preview imports removed as live preview is disabled on desktop

import { HelpTooltip } from './help-tooltip'

import { ItemManagement } from './item-management'

import { UploadButton } from '@/components/ui/upload-button'
import { uploadImage } from '@/lib/image-upload'
import { uploadFont } from '@/lib/font-upload'
import { StyledInput } from '@/components/ui/styled-input'
import { PopupColorPicker } from '@/components/ui/color-picker'
import { formatNumberWithCommas, parseCommaFormattedNumber } from '@/lib/utils'
import { Z_INDEX } from '@/constants/z-index'



import { 

  X, 

  Palette, 

  Type, 

  Sparkles, 

  Save, 

  RotateCcw, 

  ChevronDown,

  ChevronUp,

  ChevronRight,

  Settings,

  Coffee,

  Pizza,

  Utensils,

  Cake,

  GlassWater,

  Sandwich,

  Salad,

  Sun,

  Star,

  Gift,

  Flame,

  Heart,

  IceCream,

  Fish,

  Beef,

  Grape,

  Info,

  Edit,

  Plus,

  Trash2,

  Ban,

  Cookie,

  Candy,

  Crown,

  Zap,

  Target,

  Percent,

  Menu,

  Image as ImageIcon

} from 'lucide-react'



// Icon mapping for categories

const categoryIcons: Record<string, React.ReactNode> = {

  'coffee': <Coffee size={20} />,

  'tea': <Coffee size={20} />,

  'pizza': <Pizza size={20} />,

  'burger': <Utensils size={20} />,

  'dessert': <Cake size={20} />,

  'cold-drinks': <GlassWater size={20} />,

  'sandwich': <Sandwich size={20} />,

  'salad': <Salad size={20} />,

  'breakfast': <Sun size={20} />,

  'special': <Star size={20} />,

  'offers': <Gift size={20} />,

  'hot': <Flame size={20} />,

  'favorite': <Heart size={20} />,

  'ice-cream': <IceCream size={20} />,

  'seafood': <Fish size={20} />,

  'meat': <Beef size={20} />,

  'juice': <Grape size={20} />

}



// Function to get category icon

const getCategoryIcon = (iconKey: string) => {

  return categoryIcons[iconKey] || <Coffee size={20} />

}



// Desserts section icon options

const dessertsIconOptions = [

  { key: 'cake', icon: <Cake size={24} />, name: 'کیک' },

  { key: 'cookie', icon: <Cookie size={24} />, name: 'کلوچه' },

  { key: 'candy', icon: <Candy size={24} />, name: 'آبنبات' },

  { key: 'sparkles', icon: <Sparkles size={24} />, name: 'درخشش' },

  { key: 'crown', icon: <Crown size={24} />, name: 'تاج' },

  { key: 'zap', icon: <Zap size={24} />, name: 'برق' },

  { key: 'target', icon: <Target size={24} />, name: 'هدف' },

  { key: 'percent', icon: <Percent size={24} />, name: 'درصد' },

  { key: 'coffee', icon: <Coffee size={24} />, name: 'قهوه' },

  { key: 'pizza', icon: <Pizza size={24} />, name: 'پیتزا' },

  { key: 'burger', icon: <Utensils size={24} />, name: 'برگر' },

  { key: 'cold-drinks', icon: <GlassWater size={24} />, name: 'نوشیدنی سرد' },

  { key: 'sandwich', icon: <Sandwich size={24} />, name: 'ساندویچ' },

  { key: 'salad', icon: <Salad size={24} />, name: 'سالاد' },

  { key: 'breakfast', icon: <Sun size={24} />, name: 'صبحانه' },

  { key: 'special', icon: <Star size={24} />, name: 'ویژه' },

  { key: 'offers', icon: <Gift size={24} />, name: 'پیشنهادات' },

  { key: 'hot', icon: <Flame size={24} />, name: 'داغ' },

  { key: 'favorite', icon: <Heart size={24} />, name: 'محبوب' },

  { key: 'ice-cream', icon: <IceCream size={24} />, name: 'بستنی' },

  { key: 'seafood', icon: <Fish size={24} />, name: 'غذای دریایی' },

  { key: 'meat', icon: <Beef size={24} />, name: 'گوشت' },

  { key: 'juice', icon: <Grape size={24} />, name: 'آبمیوه' },

  { key: 'none', icon: <Ban size={24} />, name: 'بدون آیکن' }

]



// Function to get desserts icon

const getDessertsIcon = (iconKey: string) => {

  const option = dessertsIconOptions.find(opt => opt.key === iconKey)

  return option ? option.icon : <Cake size={24} />

}



// Function to calculate contrast and determine best text color

const getContrastTextColor = (hslColor: string): string => {

  try {

    const [h, s, l] = hslColor.split(' ').map(v => parseFloat(v.replace('%', '')))

    
    
    // Convert HSL to RGB for better contrast calculation

    const hue = h / 360

    const saturation = s / 100

    const lightness = l / 100

    
    
    let r, g, b

    
    
    if (saturation === 0) {

      r = g = b = lightness

    } else {

      const hue2rgb = (p: number, q: number, t: number) => {

        if (t < 0) t += 1

        if (t > 1) t -= 1

        if (t < 1/6) return p + (q - p) * 6 * t

        if (t < 1/2) return q

        if (t < 2/3) return p + (q - p) * (2/3 - t) * 6

        return p

      }

      
      
      const q = lightness < 0.5 ? lightness * (1 + saturation) : lightness + saturation - lightness * saturation

      const p = 2 * lightness - q

      
      
      r = hue2rgb(p, q, hue + 1/3)

      g = hue2rgb(p, q, hue)

      b = hue2rgb(p, q, hue - 1/3)

    }

    
    
    // Convert to 0-255 range

    r = Math.round(r * 255)

    g = Math.round(g * 255)

    b = Math.round(b * 255)

    
    
    // Calculate relative luminance

    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255

    
    
    // Return black for light backgrounds, white for dark backgrounds

    return luminance > 0.5 ? '0 0% 9%' : '0 0% 98%'

  } catch (error) {

    // Fallback to default colors if parsing fails

    return '0 0% 9%'

  }

}

// Function to get dynamic text color based on background brightness
const getDynamicTextColor = (hslColor: string): string => {
  try {
    // Handle different HSL formats
    let h, s, l
    
    // Try to parse as "h s% l%" format
    const hslMatch = hslColor.match(/(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%/)
    
    if (hslMatch) {
      h = parseFloat(hslMatch[1])
      s = parseFloat(hslMatch[2]) / 100
      l = parseFloat(hslMatch[3]) / 100
    } else {
      // Try to parse as "h, s%, l%" format
      const parts = hslColor.split(/[,\s]+/).map(part => part.replace('%', ''))
      if (parts.length >= 3) {
        h = parseFloat(parts[0])
        s = parseFloat(parts[1]) / 100
        l = parseFloat(parts[2]) / 100
      } else {
        console.warn('Invalid HSL color format:', hslColor)
        return '#080702'
      }
    }
    
    // Simple brightness check based on lightness value
    // If lightness > 50%, use dark text, otherwise use light text
    const isLight = l > 0.5
    
    
    return isLight ? '#080702' : '#EFEFEF'
    
  } catch (error) {
    console.error('Error parsing HSL color:', error, hslColor)
    return '#080702'
  }
}

// Function to get text color for theme editor popup based on spectrum theme
// When spectrum theme is active, text colors should be dynamic based on background lightness
const getEditorTextColor = (theme: ThemeConfig): string => {
  // If spectrum background is active, use dynamic colors based on current theme background
  if (theme.spectrumBackground === true) {
    try {
      // Parse background color to get lightness
      const bgParts = theme.colors.background.split(' ')
      const lightnessRaw = bgParts[2] || '50%'
      const lightnessValue = parseFloat(String(lightnessRaw).replace('%', ''))
      
      // If lightness < 50%, use white text, otherwise use black text
      return lightnessValue < 50 ? '#FFFFFF' : '#000000'
    } catch (error) {
      console.error('Error calculating editor text color:', error)
      return '#000000'
    }
  }
  
  // For non-spectrum themes, use default text color
  return '#000000'
}

// Function to get dynamic border color based on text color
// If text is black, border should be white, and vice versa
const getDynamicBorderColor = (textColor: string): string => {
  // If text is black (#080702 or similar dark color), return white
  // If text is white (#EFEFEF or similar light color), return black
  // Check if text color is dark (contains 080702 or is a dark hex)
  const isDarkText = textColor === '#080702' || 
                     textColor.toLowerCase().includes('080702') ||
                     textColor.toLowerCase().includes('#000') ||
                     (textColor.startsWith('#') && parseInt(textColor.slice(1, 3), 16) < 128)
  
  if (isDarkText) {
    return 'rgba(255, 255, 255, 0.5)'
  } else {
    return 'rgba(8, 7, 2, 0.5)'
  }
}



interface ThemeEditorProps {

  isOpen: boolean

  onClose: () => void

  onUpdateCategories?: (categories: Category[]) => void

  onUpdateItems?: (items: MenuItem[]) => void

  onNavbarStyleChange?: (style: NavbarStyle) => void

  onDessertsConfigChange?: (config: DessertsSectionConfig) => void

}



// Helper functions to convert between HEX and HSL
function hexToHsl(hex: string): string | null {
  hex = hex.replace('#', '')
  
  if (hex.length === 3) {
    hex = hex.split('').map(char => char + char).join('')
  }
  
  if (hex.length !== 6) return null
  
  const r = parseInt(hex.substr(0, 2), 16) / 255
  const g = parseInt(hex.substr(2, 2), 16) / 255
  const b = parseInt(hex.substr(4, 2), 16) / 255
  
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2
  
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6
        break
      case g:
        h = ((b - r) / d + 2) / 6
        break
      case b:
        h = ((r - g) / d + 4) / 6
        break
    }
  }
  
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`
}

function hslToHex(hsl: string): string {
  const match = hsl.match(/(\d+(?:\.\d+)?)\s*[ ,]\s*(\d+(?:\.\d+)?)%\s*[ ,]\s*(\d+(?:\.\d+)?)%/)
  if (!match) return '#000000'
  
  const h = parseFloat(match[1]) / 360
  const s = parseFloat(match[2]) / 100
  const l = parseFloat(match[3]) / 100
  
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + h * 12) % 12
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color).toString(16).padStart(2, '0')
  }
  
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase()
}

// Helper functions to convert between RGB and HSL
function rgbToHsl(rgb: string): string | null {
  const match = rgb.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
  if (!match) {
    // Try format like "18, 113, 255"
    const parts = rgb.split(',').map(v => parseInt(v.trim()))
    if (parts.length === 3) {
      return rgbStringToHsl(parts[0], parts[1], parts[2])
    }
    return null
  }
  
  const r = parseInt(match[1]) / 255
  const g = parseInt(match[2]) / 255
  const b = parseInt(match[3]) / 255
  
  return rgbStringToHsl(
    parseInt(match[1]),
    parseInt(match[2]),
    parseInt(match[3])
  )
}

function rgbStringToHsl(r: number, g: number, b: number): string {
  r = r / 255
  g = g / 255
  b = b / 255
  
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2
  
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6
        break
      case g:
        h = ((b - r) / d + 2) / 6
        break
      case b:
        h = ((r - g) / d + 4) / 6
        break
    }
  }
  
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`
}

function hslToRgb(hsl: string): string {
  const match = hsl.match(/(\d+(?:\.\d+)?)\s*[ ,]\s*(\d+(?:\.\d+)?)%\s*[ ,]\s*(\d+(?:\.\d+)?)%/)
  if (!match) return 'rgb(0, 0, 0)'
  
  const h = parseFloat(match[1]) / 360
  const s = parseFloat(match[2]) / 100
  const l = parseFloat(match[3]) / 100
  
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + h * 12) % 12
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color)
  }
  
  return `rgb(${f(0)}, ${f(8)}, ${f(4)})`
}

function hslToRgbString(hsl: string): string {
  const match = hsl.match(/(\d+(?:\.\d+)?)\s*[ ,]\s*(\d+(?:\.\d+)?)%\s*[ ,]\s*(\d+(?:\.\d+)?)%/)
  if (!match) return '0, 0, 0'
  
  const h = parseFloat(match[1]) / 360
  const s = parseFloat(match[2]) / 100
  const l = parseFloat(match[3]) / 100
  
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + h * 12) % 12
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color)
  }
  
  return `${f(0)}, ${f(8)}, ${f(4)}`
}

// Color input component

function ColorInput({ 

  label, 

  value, 

  onChange

}: { 

  label: string

  value: string

  onChange: (value: string) => void

}) {

  const [hue, saturation, lightness] = value.split(' ').map(v => parseFloat(v.replace('%', '')))

  
  
  return (

    <div className="space-y-2">

      <div className="flex items-center justify-between">

        <label className="text-sm font-medium">{label}</label>

        <div 

          className="w-6 h-6 rounded border border-border"

          style={{ backgroundColor: `hsl(${value})` }}

        />

      </div>

      
      
      <div className="space-y-1">

        {/* Color Hue Slider */}

        <div className="flex items-center space-x-2">

          <span className="text-xs w-8">رنگ</span>

          <div className="flex-1 relative">

            {/* Color Spectrum Background */}

            <div 

              className="absolute inset-0 rounded-md pointer-events-none h-3 sm:h-6"

              style={{

                background: `linear-gradient(to right, 

                  hsl(360, 100%, 50%), 

                  hsl(300, 100%, 50%), 

                  hsl(240, 100%, 50%), 

                  hsl(180, 100%, 50%), 

                  hsl(120, 100%, 50%), 

                  hsl(60, 100%, 50%), 

                  hsl(0, 100%, 50%)

                )`,

                borderRadius: '0.375rem'

              }}

            />

            {/* Standard Range Input */}

          <input

            type="range"

            min="0"

            max="360"

            value={hue || 0}

            onChange={(e) => onChange(`${e.target.value} ${saturation || 50}% ${lightness || 50}%`)}

              className="w-full h-6 appearance-none bg-transparent cursor-pointer relative z-10"

          />

          </div>

          <span className="text-xs w-8">{Math.round(hue || 0)}</span>

        </div>

        
        
        {/* Saturation Slider */}

        <div className="flex items-center space-x-2">

          <span className="text-xs w-8">اشباع</span>

          <div className="flex-1 relative">

            {/* Saturation Background */}

            <div 

              className="absolute inset-0 rounded-md pointer-events-none h-3 sm:h-6"

              style={{

                background: `linear-gradient(to right, 

                  hsl(${hue || 0}, 100%, ${lightness || 50}%), 

                  hsl(${hue || 0}, 0%, ${lightness || 50}%)

                )`,

                borderRadius: '0.375rem'

              }}

            />

            {/* Standard Range Input */}

          <input

            type="range"

            min="0"

            max="100"

            value={saturation || 50}

            onChange={(e) => onChange(`${hue || 0} ${e.target.value}% ${lightness || 50}%`)}

              className="w-full h-6 appearance-none bg-transparent cursor-pointer relative z-10"

          />

          </div>

          <span className="text-xs w-8">{Math.round(saturation || 50)}%</span>

        </div>

        
        
        {/* Lightness Slider */}

        <div className="flex items-center space-x-2">

          <span className="text-xs w-8">روشنی</span>

          <div className="flex-1 relative">

            {/* Lightness Background */}

            <div 

              className="absolute inset-0 rounded-md pointer-events-none h-3 sm:h-6"

              style={{

                background: `linear-gradient(to right, 

                  hsl(${hue || 0}, ${saturation || 50}%, 100%), 

                  hsl(${hue || 0}, ${saturation || 50}%, 50%), 

                  hsl(${hue || 0}, ${saturation || 50}%, 0%)

                )`,

                borderRadius: '0.375rem'

              }}

            />

            {/* Standard Range Input */}

          <input

            type="range"

            min="0"

            max="100"

            value={lightness || 50}

            onChange={(e) => onChange(`${hue || 0} ${saturation || 50}% ${e.target.value}%`)}

              className="w-full h-6 appearance-none bg-transparent cursor-pointer relative z-10"

          />

          </div>

          <span className="text-xs w-8">{Math.round(lightness || 50)}%</span>

        </div>

      </div>

    </div>

  )

}



// Collapsible section component

function CollapsibleSection({ 

  title, 

  icon: Icon, 

  children, 

  defaultOpen = false,

  helpText,

  onOpen,

  isOpen,

  onToggle

}: { 

  title: string

  icon: React.ComponentType<any>

  children: React.ReactNode

  defaultOpen?: boolean

  helpText?: string

  onOpen?: () => void

  isOpen?: boolean

  onToggle?: () => void

}) {

  const { currentTheme } = useTheme()
  const [internalIsOpen, setInternalIsOpen] = useState(defaultOpen)

  const isCurrentlyOpen = isOpen !== undefined ? isOpen : internalIsOpen

  // Get dynamic text color and border color based on background
  const textColor = getDynamicTextColor(currentTheme.colors.background)
  const borderColor = getDynamicBorderColor(textColor)
  
  const handleToggle = () => {

    if (onToggle) {

      onToggle()

    } else {

      setInternalIsOpen(!internalIsOpen)

    }

    if (!isCurrentlyOpen) onOpen?.()

  }

  
  
  return (

    <div 
      className="border rounded-lg"
      style={{ borderColor: borderColor }}
    >

      <button

        onClick={handleToggle}

        className="w-full flex items-center justify-between p-4  transition-colors rounded-lg"

      >

        <div className="flex items-center space-x-4">

          <Icon size={20} className="ml-1" />

          <span className="font-medium mr-1">{title}</span>

          {helpText && <HelpTooltip content={helpText} />}

        </div>

        {isCurrentlyOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}

      </button>

      
      
      {isCurrentlyOpen && (

        <div 
          className="p-4 pt-0 border-t"
          style={{ borderColor: borderColor }}
        >

          {children}

        </div>

      )}

    </div>

  )

}



export function ThemeEditor({ 

  isOpen, 

  onClose, 

  onUpdateCategories, 

  onUpdateItems,

  onNavbarStyleChange,

  onDessertsConfigChange

}: ThemeEditorProps) {

  const { currentTheme, setTheme, applyPreset, resetToDefault, revertChanges, saveTheme, hasUnsavedChanges, presets } = useTheme()

  // Get dynamic text color and border color based on background
  const textColor = getDynamicTextColor(currentTheme.colors.background)
  const borderColor = getDynamicBorderColor(textColor)
  
  // Get editor text color for popup (dynamic when spectrum theme is active)
  const editorTextColor = getEditorTextColor(currentTheme)

  const { 

    hasUnsavedChanges: hasMenuChanges, 

    confirmChanges: confirmMenuChanges, 

    cancelChanges: cancelMenuChanges,

    updateCategories,

    updateMenuItems,

    updateNavbarStyle,

    updateDessertsConfig,

    updateDessertsDiscountConfig,

    updateCategoryDiscounts,

    menuItems,

    categories,

    navbarStyle,

    dessertsConfig,

    dessertsDiscountConfig,

    categoryDiscounts

  } = useMenuData()



  const [activeSection, setActiveSection] = useState<'colors' | 'header' | 'typography' | 'presets' | 'templates' | 'items' | 'desserts' | 'storage' | 'spectrum' | 'gradient' | 'background-image' | null>(null)
  
  // State برای نگه‌داری فونت قبلی تا زمانی که ذخیره شود
  const [previousFont, setPreviousFont] = useState<{ customFontUrl?: string; customFontName?: string } | null>(null)
  
  // برگرداندن فونت قبلی وقتی theme editor بسته می‌شود بدون ذخیره
  useEffect(() => {
    if (!isOpen && previousFont && hasUnsavedChanges) {
      // اگر theme editor بسته شد و تغییرات ذخیره نشده، فونت را برگردان
      // استفاده از setTimeout برای اطمینان از اینکه revertChanges (اگر صدا زده شده) کامل شده
      setTimeout(() => {
        updateHeader({
          customFontUrl: previousFont.customFontUrl,
          customFontName: previousFont.customFontName
        })
        setPreviousFont(null)
      }, 0)
    }
  }, [isOpen, previousFont, hasUnsavedChanges])
  
  // Apply dynamic text colors when spectrum theme is active
  useEffect(() => {
    if (currentTheme.spectrumBackground && typeof document !== 'undefined') {
      const styleId = 'spectrum-editor-text-colors'
      let styleElement = document.getElementById(styleId)
      
      if (!styleElement) {
        styleElement = document.createElement('style')
        styleElement.id = styleId
        document.head.appendChild(styleElement)
      }
      
      // Override text colors for theme editor popup
      styleElement.textContent = `
        .modal-overlay [class*="text-foreground"],
        .modal-overlay [class*="text-muted-foreground"],
        .modal-overlay .text-foreground,
        .modal-overlay .text-muted-foreground {
          color: ${editorTextColor} !important;
        }
        .modal-overlay [class*="text-muted-foreground"] {
          color: ${editorTextColor === '#FFFFFF' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)'} !important;
        }
      `
    } else if (typeof document !== 'undefined') {
      // Remove style when spectrum theme is not active
      const styleElement = document.getElementById('spectrum-editor-text-colors')
      if (styleElement) {
        styleElement.remove()
      }
    }
    
    return () => {
      if (typeof document !== 'undefined') {
        const styleElement = document.getElementById('spectrum-editor-text-colors')
        if (styleElement) {
          styleElement.remove()
        }
      }
    }
  }, [currentTheme.spectrumBackground, editorTextColor])
  
  // Check if current theme is default theme
  // چون حالا رنگ‌های تم پیش‌فرض را برای همه تم‌ها استفاده می‌کنیم،
  // فقط بر اساس تنظیمات پس‌زمینه تشخیص می‌دهیم
  const isDefaultTheme = useMemo(() => {
    const defaultPreset = presets.find(p => p.id === 'default')
    if (!defaultPreset) return false
    
    // بررسی اینکه آیا رنگ‌ها از تم پیش‌فرض هستند و هیچ پس‌زمینه دینامیکی فعال نیست
    return (
      currentTheme.colors.background === defaultPreset.config.colors.background &&
      currentTheme.colors.primary === defaultPreset.config.colors.primary &&
      currentTheme.colors.accent === defaultPreset.config.colors.accent &&
      !currentTheme.auroraBackground &&
      !currentTheme.gradientBackground &&
      !currentTheme.spectrumBackground
    )
  }, [currentTheme, presets])

  // Determine which preset is currently active
  // چون حالا فقط تنظیمات پس‌زمینه از تم جدید استفاده می‌شود،
  // فقط بر اساس تنظیمات پس‌زمینه تشخیص می‌دهیم
  const activePresetId = useMemo(() => {
    for (const preset of presets) {
      const config = preset.config
      
      // برای تم پیش‌فرض: بررسی رنگ‌ها و پس‌زمینه
      if (preset.id === 'default') {
        const matchesColors = 
          currentTheme.colors.background === config.colors.background &&
          currentTheme.colors.primary === config.colors.primary &&
          currentTheme.colors.accent === config.colors.accent
        
        const matchesBackground = 
          (currentTheme.auroraBackground === (config.auroraBackground ?? false)) &&
          (currentTheme.gradientBackground === (config.gradientBackground ?? false)) &&
          (currentTheme.spectrumBackground === (config.spectrumBackground ?? false))
        
        if (matchesColors && matchesBackground) {
          return preset.id
        }
      } else {
        // برای تم‌های غیر پیش‌فرض: فقط بر اساس تنظیمات پس‌زمینه
        const matchesBackground = 
          (currentTheme.auroraBackground === (config.auroraBackground ?? false)) &&
          (currentTheme.gradientBackground === (config.gradientBackground ?? false)) &&
          (currentTheme.spectrumBackground === (config.spectrumBackground ?? false))
        
        if (matchesBackground) {
          return preset.id
        }
      }
    }
    return null // No preset matches exactly
  }, [currentTheme, presets])
  
  const [backgroundImageUploading, setBackgroundImageUploading] = useState(false)
  const [backgroundImageError, setBackgroundImageError] = useState('')

  const [isEditingInProgress, setIsEditingInProgress] = useState(false)

  const [openSection, setOpenSection] = useState<string | null>(null)

  // Menu item font color mode (dark/light)
  // Dark mode colors
  const darkModeColors = useMemo(() => ({
    itemTitleColor: hexToHsl('#0A0A0A') || '0 0% 4%',
    itemDescriptionColor: hexToHsl('#383838') || '0 0% 22%',
    itemSupplementaryTextColor: hexToHsl('#383838') || '0 0% 22%',
  }), [])
  
  // Light mode colors
  const lightModeColors = useMemo(() => ({
    itemTitleColor: hexToHsl('#FBF8F8') || '0 3% 99%',
    itemDescriptionColor: hexToHsl('#E8E8E8') || '0 0% 91%',
    itemSupplementaryTextColor: hexToHsl('#E8E8E8') || '0 0% 91%',
  }), [])
  
  // Check if current colors match dark or light mode
  const checkCurrentMode = useMemo(() => {
    const currentTitle = currentTheme.colors.itemTitleColor || '0 0% 9%'
    const currentDesc = currentTheme.colors.itemDescriptionColor || '0 0% 40%'
    const currentSupp = currentTheme.colors.itemSupplementaryTextColor || '0 0% 20%'
    
    // Check if matches dark mode
    const matchesDark = 
      currentTitle === darkModeColors.itemTitleColor &&
      currentDesc === darkModeColors.itemDescriptionColor &&
      currentSupp === darkModeColors.itemSupplementaryTextColor
    
    // Check if matches light mode
    const matchesLight = 
      currentTitle === lightModeColors.itemTitleColor &&
      currentDesc === lightModeColors.itemDescriptionColor &&
      currentSupp === lightModeColors.itemSupplementaryTextColor
    
    return matchesDark ? 'dark' : matchesLight ? 'light' : null
  }, [currentTheme.colors.itemTitleColor, currentTheme.colors.itemDescriptionColor, currentTheme.colors.itemSupplementaryTextColor, darkModeColors, lightModeColors])
  
  const [isDarkMode, setIsDarkMode] = useState(checkCurrentMode === 'dark')
  
  // Update isDarkMode when checkCurrentMode changes
  useEffect(() => {
    if (checkCurrentMode === 'dark') {
      setIsDarkMode(true)
    } else if (checkCurrentMode === 'light') {
      setIsDarkMode(false)
    }
  }, [checkCurrentMode])
  
  // Toggle between dark and light mode
  const handleModeToggle = (checked: boolean) => {
    setIsDarkMode(checked)
    if (checked) {
      // Apply dark mode colors
      updateColors(darkModeColors)
    } else {
      // Apply light mode colors
      updateColors(lightModeColors)
    }
  }







  // Desserts item editing state

  const [editingDessertsItem, setEditingDessertsItem] = useState<MenuItem | null>(null)

  const [showAddDessertsItem, setShowAddDessertsItem] = useState(false)

  const [dessertsItemForm, setDessertsItemForm] = useState({

    title: '',

    description: '',

    price: 0,

    image: '',

    discountedPrice: 0,

    hasIndividualDiscount: false

  })



  if (!isOpen) return null



  const updateTheme = (updates: Partial<ThemeConfig>) => {

    setTheme({ ...currentTheme, ...updates })

  }



  const updateColors = (colorUpdates: Partial<ThemeConfig['colors']>) => {

    // Auto-update text colors based on background changes

    const autoTextColors: Partial<ThemeConfig['colors']> = {}

    
    
    // If background color is changing, update foreground text color

    if (colorUpdates.background) {

      autoTextColors.foreground = getContrastTextColor(colorUpdates.background)

    }

    
    
    // If primary color is changing, update primary foreground text color

    if (colorUpdates.primary) {

      autoTextColors.primaryForeground = getContrastTextColor(colorUpdates.primary)

    }

    


    

    
    // Combine all updates

    const allColorUpdates = { ...colorUpdates, ...autoTextColors }

    
    
    updateTheme({

      colors: { ...currentTheme.colors, ...allColorUpdates }

    })

  }



  const updateTypography = (typographyUpdates: Partial<ThemeConfig['typography']>) => {

    updateTheme({

      typography: { ...currentTheme.typography, ...typographyUpdates }

    })

  }



  const updateHeader = (headerUpdates: Partial<ThemeConfig['header']>) => {

    updateTheme({

      header: { ...currentTheme.header, ...headerUpdates }

    })

  }











  const handleModalClick = (e: React.MouseEvent) => {

    if (e.target === e.currentTarget) {

      onClose()

    }

  }



  return typeof document !== 'undefined' ? createPortal(

    <div 

      className="modal-overlay flex items-center justify-center p-4"

      style={{ 

        position: 'fixed', 

        top: 0, 

        left: 0, 

        right: 0, 

        bottom: 0, 

        zIndex: Z_INDEX.THEME_EDITOR,
        background: 'transparent'

      }}

      onClick={handleModalClick}

    >

      <div className="w-full max-w-7xl h-[90vh] flex flex-col lg:flex-row gap-4">

        {/* Main Editor Panel */}

        <Card 
          className="flex-1 shadow-2xl overflow-hidden"
          style={{
            background: 'rgba(186, 186, 186, 0.5)',
            backgroundImage: 'linear-gradient(0deg, rgba(255, 255, 255, 0.12) 0%, rgba(83, 83, 83, 0.12) 100%)',
            WebkitBackdropFilter: 'blur(40px)',
            backdropFilter: 'blur(40px)',
            border: '1px solid rgba(255,255,255,0.25)',
            color: currentTheme.spectrumBackground ? editorTextColor : undefined,
            '--editor-text-color': editorTextColor
          } as React.CSSProperties}
        >

          {/* Header */}

          <CardHeader 
            className="flex flex-row items-center justify-between space-y-0 pb-4 border-b px-4 sm:px-6"
            style={{ borderColor: borderColor }}
          >

            <div className="flex items-center space-x-4 flex-1 min-w-0">

              <Palette size={24} className="ml-1" />

              <CardTitle className="text-lg sm:text-xl mr-1 truncate">ویرایشگر تم</CardTitle>



            </div>

            
            
            <div className="flex items-center space-x-2 min-h-[48px] flex-shrink-0">

              {/* Action Buttons Container - Responsive width to prevent close button movement */}
              <div className="w-[156px] sm:w-[216px] flex items-center justify-end space-x-2">

                {/* Action Buttons - Show when there are unsaved changes in theme or menu */}

                {(hasUnsavedChanges || hasMenuChanges) && (

                <>

                  <button

                    onClick={async () => {

                      if (hasUnsavedChanges) await saveTheme()

                      if (hasMenuChanges) await confirmMenuChanges()
                      
                      // پاک کردن فونت قبلی بعد از ذخیره
                      setPreviousFont(null)

                    }}

                    className="btn btn-save"

                  >

                    <span>ذخیره</span>

                  </button>

                  <button

                    onClick={() => {

                      // برگرداندن فونت قبلی قبل از revert (چون revert همه theme را برمی‌گرداند)
                      const fontToRestore = previousFont
                      
                      if (hasUnsavedChanges) revertChanges()

                      if (hasMenuChanges) cancelMenuChanges()
                      
                      // برگرداندن فونت قبلی بعد از revert
                      if (fontToRestore) {
                        // استفاده از setTimeout برای اطمینان از اینکه revertChanges کامل شده
                        setTimeout(() => {
                          updateHeader({
                            customFontUrl: fontToRestore.customFontUrl,
                            customFontName: fontToRestore.customFontName
                          })
                        }, 0)
                        setPreviousFont(null)
                      }

                    }}

                    className="btn btn-cancel"

                  >

                    <span>لغو</span>

                  </button>

                </>

              )}
              </div>

              
              <Button

                variant="ghost"

                size="sm"

                onClick={onClose}

                className="p-2 hover:bg-transparent"

              >

                <X size={20} />

              </Button>

            </div>

          </CardHeader>



          <CardContent 
            className="p-0 h-full overflow-hidden"
            style={currentTheme.spectrumBackground ? {
              color: editorTextColor,
              '--foreground': editorTextColor,
              '--muted-foreground': editorTextColor === '#FFFFFF' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)'
            } as React.CSSProperties : undefined}
          >

            <div className="flex flex-col lg:flex-row h-full">

              {/* Controls Panel - Full width on mobile, half width on desktop */}

              <div className="w-full lg:w-full p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-6">

                {/* Theme Presets */}

                <div className="space-y-3">

                  <h3 className="font-semibold flex items-center space-x-3">

                    <Sparkles size={18} className="ml-1" />

                    <span className="mr-1">تم‌های آماده</span>

                    {/* removed extra question icon */}

                  </h3>

                  <div className="custom-radio-group">
                    <form className="theme-preset-form">
                    {presets.map((preset) => (
                        <label key={preset.id} className="radio-label">
                          <input
                            type="radio"
                            name="theme-preset"
                            value={preset.id}
                            checked={activePresetId === preset.id}
                            onChange={() => applyPreset(preset.id)}
                            className="radio-input"
                          />
                          <span>{preset.name}</span>
                        </label>
                      ))}
                    </form>
                  </div>

                </div>



                {/* Colors Section */}

                <CollapsibleSection 

                  title="رنگ‌ها" 

                  icon={Palette} 

                  helpText="تنظیم رنگ پس‌زمینه و رنگ اصلی"

                  onOpen={() => setActiveSection('colors')}

                  isOpen={openSection === 'colors'}

                  onToggle={() => setOpenSection(openSection === 'colors' ? null : 'colors')}

                >

                  <div className="pt-4 space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <PopupColorPicker
                        label="پس‌زمینه"
                        value={currentTheme.colors.background}
                        onChange={(value) => updateColors({ background: value })}
                      />

                      <PopupColorPicker
                        label="رنگ اصلی"
                        value={currentTheme.colors.primary}
                        onChange={(value) => updateColors({ primary: value })}
                      />
                    </div>

                    {/* Menu Item Font Colors */}
                    <div 
                      className="space-y-3 pt-2 border-t"
                      style={{ borderColor: borderColor }}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h4 
                          className="text-sm font-semibold" 
                          style={{ color: textColor }}
                        >
                          رنگ فونت آیتم‌های منو
                        </h4>
                        <div className="flex items-center gap-2">
                          <span 
                            className="text-xs" 
                            style={{ color: textColor }}
                          >
                            روشن
                          </span>
                          <label className="switch">
                            <input 
                              type="checkbox" 
                              checked={isDarkMode}
                              onChange={(e) => handleModeToggle(e.target.checked)}
                            />
                            <span className="slider"></span>
                          </label>
                          <span 
                            className="text-xs" 
                            style={{ color: textColor }}
                          >
                            تیره
                          </span>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <PopupColorPicker
                          label="رنگ نام آیتم"
                          value={currentTheme.colors.itemTitleColor || '0 0% 9%'}
                          onChange={(value) => updateColors({ itemTitleColor: value })}
                        />

                        <PopupColorPicker
                          label="رنگ توضیحات"
                          value={currentTheme.colors.itemDescriptionColor || '0 0% 40%'}
                          onChange={(value) => updateColors({ itemDescriptionColor: value })}
                        />

                        <PopupColorPicker
                          label="رنگ توضیحات اضافی"
                          value={currentTheme.colors.itemSupplementaryTextColor || '0 0% 20%'}
                          onChange={(value) => updateColors({ itemSupplementaryTextColor: value })}
                        />
                      </div>
                    </div>
                  </div>

                </CollapsibleSection>

                {/* Background Image Section - Only show when default theme is selected */}
                {activePresetId === 'default' && (
                  <CollapsibleSection 
                    title="تصویر بک‌گراند" 
                    icon={ImageIcon} 
                    helpText="آپلود تصویر برای بک‌گراند (فقط در تم پیش‌فرض)"
                    onOpen={() => setActiveSection('background-image')}
                    isOpen={openSection === 'background-image'}
                    onToggle={() => setOpenSection(openSection === 'background-image' ? null : 'background-image')}
                  >
                    <div className="space-y-4 pt-4">
                      {!isDefaultTheme ? (
                        <div className="text-center py-8" style={{ color: getDynamicTextColor(currentTheme.colors.background) }}>
                          <p className="text-sm mb-2">این بخش فقط در تم پیش‌فرض فعال است</p>
                          <p className="text-xs">لطفاً ابتدا تم پیش‌فرض را انتخاب کنید</p>
                        </div>
                      ) : (
                        <div className="space-y-4 pt-2">
                          {/* Info Box */}
                          <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 space-y-2">
                            <div className="flex items-start gap-2">
                              <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                              <div className="flex-1 space-y-1 text-sm">
                                <p className="font-medium text-blue-900 dark:text-blue-100">راهنمای آپلود تصویر بک‌گراند:</p>
                                <ul className="list-disc list-inside space-y-1 text-blue-800 dark:text-blue-200 text-xs">
                                  <li>اندازه پیشنهادی: حداقل <strong>1920x1080</strong> پیکسل (Full HD)</li>
                                  <li>برای کیفیت بهتر: <strong>3840x2160</strong> پیکسل (4K)</li>
                                  <li>فرمت‌های مجاز: JPG, PNG, WebP</li>
                                  <li>حداکثر حجم: <strong>10 مگابایت</strong> (قبل از بهینه‌سازی)</li>
                                  <li>تصویر به صورت خودکار بهینه و فشرده می‌شود</li>
                                  <li>نسبت تصویر: <strong>16:9</strong> یا <strong>21:9</strong> توصیه می‌شود</li>
                                  <li>برای بهترین نتیجه، از تصاویر با کیفیت بالا استفاده کنید</li>
                                </ul>
                              </div>
                            </div>
                          </div>

                          {/* Current Image Preview */}
                          {currentTheme.backgroundImageUrl && (
                            <div className="space-y-2">
                              <label className="block text-sm font-medium">تصویر فعلی:</label>
                              <div className="relative rounded-lg overflow-hidden border border-border">
                                <img 
                                  src={currentTheme.backgroundImageUrl} 
                                  alt="Background preview" 
                                  className="w-full h-48 object-cover"
                                />
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={async () => {
                                    // Delete image if it's from Supabase Storage
                                    if (currentTheme.backgroundImageUrl?.includes('/storage/v1/object/public/')) {
                                      try {
                                        const path = currentTheme.backgroundImageUrl.split('/menu-images/')[1]
                                        if (path) {
                                          const response = await fetch(`/api/upload-image?path=${encodeURIComponent(path)}`, {
                                            method: 'DELETE',
                                          })
                                          await response.json()
                                        }
                                      } catch (error) {
                                        console.error('Error deleting image:', error)
                                      }
                                    }
                                    updateTheme({ backgroundImageUrl: undefined })
                                  }}
                                  className="absolute top-2 left-2 bg-red-500 hover:bg-red-600 text-white"
                                >
                                  <Trash2 size={16} />
                                  <span className="mr-1">حذف</span>
                                </Button>
                              </div>
                            </div>
                          )}

                          {/* Upload Section */}
                          <div className="space-y-2">
                            <label className="block text-sm font-medium">آپلود تصویر جدید:</label>
                            <UploadButton
                              accept="image/jpeg,image/jpg,image/png,image/webp"
                              onChange={async (file) => {
                                if (!file) return
                                
                                setBackgroundImageError('')
                                setBackgroundImageUploading(true)
                                
                                try {
                                  // Validate file size (max 10MB)
                                  const maxSize = 10 * 1024 * 1024
                                  if (file.size > maxSize) {
                                    setBackgroundImageError('حجم فایل نباید بیشتر از 10 مگابایت باشد')
                                    setBackgroundImageUploading(false)
                                    return
                                  }
                                  
                                  // Validate file type
                                  if (!file.type.startsWith('image/')) {
                                    setBackgroundImageError('فقط فایل‌های تصویری مجاز هستند')
                                    setBackgroundImageUploading(false)
                                    return
                                  }
                                  
                                  // Upload image
                                  const result = await uploadImage(file, 'menu')
                                  
                                  if (result.success && result.url) {
                                    updateTheme({ backgroundImageUrl: result.url })
                                    setBackgroundImageError('')
                                  } else {
                                    setBackgroundImageError(result.error || 'خطا در آپلود تصویر')
                                  }
                                } catch (error: any) {
                                  setBackgroundImageError(error?.message || 'خطای ناشناخته در آپلود')
                                } finally {
                                  setBackgroundImageUploading(false)
                                }
                              }}
                              disabled={backgroundImageUploading}
                              className="w-full"
                            >
                              {backgroundImageUploading ? 'در حال آپلود...' : 'انتخاب و آپلود تصویر'}
                            </UploadButton>
                            
                            {backgroundImageError && (
                              <p className="text-sm text-red-600 dark:text-red-400">{backgroundImageError}</p>
                            )}
                            
                            {backgroundImageUploading && (
                              <p className="text-sm text-muted-foreground">در حال بهینه‌سازی و آپلود تصویر...</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </CollapsibleSection>
                )}

                {/* Header Section */}

                <CollapsibleSection 

                  title="سربرگ" 

                  icon={Type}

                  helpText="تغییر اسم و لوگو"

                  onOpen={() => setActiveSection('header')}

                  isOpen={openSection === 'header'}

                  onToggle={() => setOpenSection(openSection === 'header' ? null : 'header')}

                >

                  <div className="space-y-4 pt-4">

                    {/* Header Type Selection */}

                      <div>

                        <label className="block text-lg font-semibold mb-3 text-center">نوع سربرگ</label>

                        <div className="flex justify-center">
                          <div 
                            className="glass-radio-group"
                            data-gradient-theme={currentTheme.gradientBackground ? "true" : "false"}
                          >
                            <input 
                              type="radio" 
                              id="glass-silver" 
                              name="header-type" 
                              value="text"
                              checked={currentTheme.header.type === 'text'}
                              onChange={(e) => updateHeader({ type: e.target.value as 'text' | 'logo' | 'textAndLogo' })}
                            />
                            <label 
                              htmlFor="glass-silver"
                              style={currentTheme.gradientBackground ? { 
                                color: currentTheme.header.type === 'text' ? '#34C759' : '#080702'
                              } : undefined}
                            >
                              فقط متن
                            </label>
                            
                            <input 
                              type="radio" 
                              id="glass-gold" 
                              name="header-type" 
                              value="logo"
                              checked={currentTheme.header.type === 'logo'}
                              onChange={(e) => updateHeader({ type: e.target.value as 'text' | 'logo' | 'textAndLogo' })}
                            />
                            <label 
                              htmlFor="glass-gold"
                              style={currentTheme.gradientBackground ? { 
                                color: currentTheme.header.type === 'logo' ? '#34C759' : '#080702'
                              } : undefined}
                            >
                              فقط لوگو
                            </label>
                            
                            <input 
                              type="radio" 
                              id="glass-platinum" 
                              name="header-type" 
                              value="textAndLogo"
                              checked={currentTheme.header.type === 'textAndLogo'}
                              onChange={(e) => updateHeader({ type: e.target.value as 'text' | 'logo' | 'textAndLogo' })}
                            />
                            <label 
                              htmlFor="glass-platinum"
                              style={currentTheme.gradientBackground ? { 
                                color: currentTheme.header.type === 'textAndLogo' ? '#34C759' : '#080702'
                              } : undefined}
                            >
                              متن و لوگو
                            </label>
                          </div>
                        </div>

                      </div>

                    {/* Header Title */}

                    <div>

                      <label className="block text-sm font-medium mb-2">متن سربرگ</label>

                      <StyledInput

                        type="text"

                        value={currentTheme.header.title}

                        onChange={(e) => updateHeader({ title: e.target.value })}

                        placeholder="متن سربرگ را وارد کنید"

                      />

                    </div>



                    {/* Header Title Color */}

                    <div>

                      <PopupColorPicker

                        label="رنگ متن سربرگ"

                        value={currentTheme.header.titleColor || currentTheme.colors.foreground}

                        onChange={(value) => updateHeader({ titleColor: value })}

                      />

                    </div>



                    {/* Header Font Size */}

                    <div className="space-y-2">

                      <label className="block text-sm font-medium mb-2">اندازه فونت سربرگ</label>

                      <div className="flex items-center justify-between gap-4">

                        <span className="text-xs w-28 text-right">اندازه</span>

                        <div className="flex-1 relative">

                          <input

                            type="range"

                            min={0.8}

                            max={4.0}

                            step={0.1}

                            value={(() => {

                              if (!currentTheme.header.fontSize) return 2.25; // مقدار پیش‌فرض (مطابق با CSS)

                              // استخراج عدد از fontSize (مثلاً "2rem" -> 2.0)

                              const match = currentTheme.header.fontSize.match(/^([\d.]+)/);

                              if (match) {

                                const num = parseFloat(match[1]);

                                // اگر واحد px است، به rem تبدیل کن (فرض: 16px = 1rem)

                                if (currentTheme.header.fontSize.includes('px')) {

                                  return Math.max(0.8, Math.min(4.0, num / 16));

                                }

                                return Math.max(0.8, Math.min(4.0, num));

                              }

                              return 2.25;

                            })()}

                            onChange={(e) => {

                              const value = parseFloat(e.target.value);

                              updateHeader({ fontSize: `${value.toFixed(1)}rem` });

                            }}

                            className="spectrum-slider"

                          />

                        </div>

                        <span className="text-xs w-16 text-left">

                          {(() => {

                            if (!currentTheme.header.fontSize) return 'پیش‌فرض';

                            const match = currentTheme.header.fontSize.match(/^([\d.]+)/);

                            if (match) {

                              const num = parseFloat(match[1]);

                              if (currentTheme.header.fontSize.includes('px')) {

                                return `${num}px`;

                              }

                              return `${num}rem`;

                            }

                            return currentTheme.header.fontSize;

                          })()}

                        </span>

                      </div>

                    </div>



                    {/* Header Custom Font Upload */}

                    <div>

                      <div className="space-y-2">

                        <UploadButton

                          accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"

                          onChange={async (file) => {

                            if (file) {

                              // نگه‌داری فونت قبلی برای امکان بازگشت
                              if (!previousFont) {
                                setPreviousFont({
                                  customFontUrl: currentTheme.header.customFontUrl,
                                  customFontName: currentTheme.header.customFontName
                                })
                              }

                              // Upload font to Supabase Storage

                              const result = await uploadFont(file)

                              

                              if (result.success && result.url) {

                                // Extract font name from filename

                                const fontName = file.name.substring(0, file.name.lastIndexOf('.')) || 'CustomFont'

                                updateHeader({ 

                                  customFontUrl: result.url,

                                  customFontName: fontName

                                })

                              } else {

                                alert(result.error || 'خطا در آپلود فونت')

                              }

                            }

                          }}

                          className="flex justify-start"

                        >

                          آپلود فونت سربرگ

                        </UploadButton>



                        {currentTheme.header.customFontUrl && (

                          <div className="flex items-center gap-2">

                            <span className="text-xs">

                              فونت فعلی: {currentTheme.header.customFontName || 'فونت سفارشی'}

                            </span>

                            <Button

                              variant="destructive"

                              size="sm"

                              onClick={() => {
                                // نگه‌داری فونت قبلی برای امکان بازگشت
                                if (!previousFont) {
                                  setPreviousFont({
                                    customFontUrl: currentTheme.header.customFontUrl,
                                    customFontName: currentTheme.header.customFontName
                                  })
                                }
                                
                                updateHeader({ customFontUrl: undefined, customFontName: undefined })
                              }}

                            >

                              حذف فونت

                            </Button>

                          </div>

                        )}



                        <div 

                          className="text-xs space-y-1"

                          style={{ 

                            color: getDynamicTextColor(currentTheme.colors.background)

                          }}

                        >

                          <p>• فرمت‌های مجاز: TTF, OTF, WOFF, WOFF2</p>

                          <p>• حداکثر حجم: 5 مگابایت</p>

                          <p>• فونت‌های WOFF2 توصیه می‌شود (بهترین فشرده‌سازی)</p>

                        </div>

                      </div>

                    </div>



                                         {/* Header Logo Upload */}

                     <div>

                    <div className="space-y-2">

                      <UploadButton
                        accept="image/*"
                        onChange={async (file) => {
                          if (file) {
                            // Upload to Supabase Storage
                            const result = await uploadImage(file, 'logo')
                            
                            if (result.success && result.url) {
                              updateHeader({ logoUrl: result.url })
                            } else {
                              alert(result.error || 'خطا در آپلود لوگو')
                            }
                          }
                        }}
                        className="flex justify-start"
                      >
                        آپلود لوگو
                      </UploadButton>

                         <div 
                           className="text-xs space-y-1"
                           style={{ 
                             color: getDynamicTextColor(currentTheme.colors.background)
                           }}
                         >

                           <p>• فرمت فایل: PNG</p>

                           <p>• حداکثر حجم: 2 مگابایت</p>

                           <p>• اندازه پیشنهادی: 200×80 پیکسل</p>

                           <p>• پس‌زمینه شفاف برای بهترین نتیجه</p>


                         </div>

                      </div>

                    </div>



                    











                    










                    
                  </div>

                </CollapsibleSection>











                {/* Spectrum Background Section - Only show when spectrum (طیفی) theme is selected */}
                {activePresetId === 'spectrum' && (
                  <CollapsibleSection 
                    title="بک‌گراند طیفی (Spectrum)" 
                    icon={Sparkles} 
                    helpText="تنظیمات بک‌گراند طیفی با کنترل‌های پیشرفته"
                    onOpen={() => setActiveSection('spectrum')}
                    isOpen={openSection === 'spectrum'}
                    onToggle={() => setOpenSection(openSection === 'spectrum' ? null : 'spectrum')}
                  >
                    <div className="space-y-4 pt-4">
                      {!currentTheme.spectrumBackground ? (
                        <div className="text-center py-8" style={{ color: getDynamicTextColor(currentTheme.colors.background) }}>
                          <p className="text-sm">اول بک‌گراند طیفی را انتخاب کنید</p>
                    </div>
                      ) : (
                        <div className="space-y-4 pt-2">
                          {/* Colors Selection */}
                          <div>
                            <label className="block text-sm font-medium mb-2">رنگ‌ها</label>
                            <div className="space-y-3">
                              {currentTheme.spectrumConfig?.colors?.map((color, index) => {
                                const hslValue = hexToHsl(color) || '0 0% 50%'
                                return (
                              <div key={index} className="flex items-center gap-2">
                                  <div className="flex-1">
                                    <PopupColorPicker
                                      label={`رنگ ${index + 1}`}
                                      value={hslValue}
                                      onChange={(hsl) => {
                                        const hex = hslToHex(hsl)
                                    const newColors = [...(currentTheme.spectrumConfig?.colors || [])]
                                        newColors[index] = hex
                                    updateTheme({
                                      spectrumConfig: {
                                        ...currentTheme.spectrumConfig,
                                        colors: newColors
                                      }
                                    })
                                  }}
                                />
                                  </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    const newColors = [...(currentTheme.spectrumConfig?.colors || [])]
                                    newColors.splice(index, 1)
                                    updateTheme({
                                      spectrumConfig: {
                                        ...currentTheme.spectrumConfig,
                                          colors: newColors.length > 0 ? newColors : ['#ff6b9d', '#c084fc', '#60a5fa', '#34d399']
                                      }
                                    })
                                  }}
                                >
                                  <Trash2 size={14} />
                                </Button>
                              </div>
                              )
                            })}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const newColors = [...(currentTheme.spectrumConfig?.colors || ['#ff6b9d', '#c084fc', '#60a5fa', '#34d399']), '#ff0000']
                                updateTheme({
                                  spectrumConfig: {
                                    ...currentTheme.spectrumConfig,
                                    colors: newColors.slice(0, 8) // Max 8 colors
                                  }
                                })
                              }}
                              disabled={(currentTheme.spectrumConfig?.colors?.length || 3) >= 8}
                            >
                              <Plus size={14} className="ml-1" />
                              افزودن رنگ
                            </Button>
                          </div>
                        </div>

                        {/* Slider Controls */}
                        <div className="space-y-3">
                          {/* Rotation */}
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-xs w-28 text-right">چرخش (درجه)</span>
                            <div className="flex-1 relative">
                              <input
                                type="range"
                                min={0}
                                max={360}
                                step={1}
                                value={currentTheme.spectrumConfig?.rotation ?? 0}
                                onChange={(e) => {
                                  updateTheme({
                                    spectrumConfig: {
                                      ...currentTheme.spectrumConfig,
                                      rotation: parseFloat(e.target.value)
                                    }
                                  })
                                }}
                                className="spectrum-slider"
                              />
                            </div>
                            <span className="text-xs w-16 text-left">{currentTheme.spectrumConfig?.rotation ?? 0}</span>
                          </div>

                          {/* Auto Rotate */}
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-xs w-28 text-right">چرخش خودکار (درجه/ثانیه)</span>
                            <div className="flex-1 relative">
                              <input
                                type="range"
                                min={0}
                                max={360}
                                step={1}
                                value={currentTheme.spectrumConfig?.autoRotate ?? 0}
                                onChange={(e) => {
                                  updateTheme({
                                    spectrumConfig: {
                                      ...currentTheme.spectrumConfig,
                                      autoRotate: parseFloat(e.target.value)
                                    }
                                  })
                                }}
                                className="spectrum-slider"
                              />
                            </div>
                            <span className="text-xs w-16 text-left">{currentTheme.spectrumConfig?.autoRotate ?? 0}</span>
                          </div>

                          {/* Speed */}
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-xs w-28 text-right">سرعت</span>
                            <div className="flex-1 relative">
                              <input
                                type="range"
                                min={0}
                                max={2}
                                step={0.01}
                                value={currentTheme.spectrumConfig?.speed ?? 0.2}
                                onChange={(e) => {
                                  updateTheme({
                                    spectrumConfig: {
                                      ...currentTheme.spectrumConfig,
                                      speed: parseFloat(e.target.value)
                                    }
                                  })
                                }}
                                className="spectrum-slider"
                              />
                            </div>
                            <span className="text-xs w-16 text-left">{(currentTheme.spectrumConfig?.speed ?? 0.2).toFixed(2)}</span>
                          </div>

                          {/* Scale */}
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-xs w-28 text-right">مقیاس</span>
                            <div className="flex-1 relative">
                              <input
                                type="range"
                                min={0}
                                max={2}
                                step={0.01}
                                value={currentTheme.spectrumConfig?.scale ?? 1}
                                onChange={(e) => {
                                  updateTheme({
                                    spectrumConfig: {
                                      ...currentTheme.spectrumConfig,
                                      scale: parseFloat(e.target.value)
                                    }
                                  })
                                }}
                                className="spectrum-slider"
                              />
                            </div>
                            <span className="text-xs w-16 text-left">{(currentTheme.spectrumConfig?.scale ?? 1).toFixed(2)}</span>
                          </div>

                          {/* Frequency */}
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-xs w-28 text-right">فرکانس</span>
                            <div className="flex-1 relative">
                              <input
                                type="range"
                                min={0}
                                max={3}
                                step={0.01}
                                value={currentTheme.spectrumConfig?.frequency ?? 1}
                                onChange={(e) => {
                                  updateTheme({
                                    spectrumConfig: {
                                      ...currentTheme.spectrumConfig,
                                      frequency: parseFloat(e.target.value)
                                    }
                                  })
                                }}
                                className="spectrum-slider"
                              />
                            </div>
                            <span className="text-xs w-16 text-left">{(currentTheme.spectrumConfig?.frequency ?? 1).toFixed(2)}</span>
                          </div>

                          {/* Warp Strength */}
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-xs w-28 text-right">قدرت اعوجاج</span>
                            <div className="flex-1 relative">
                              <input
                                type="range"
                                min={0}
                                max={2}
                                step={0.01}
                                value={currentTheme.spectrumConfig?.warpStrength ?? 1}
                                onChange={(e) => {
                                  updateTheme({
                                    spectrumConfig: {
                                      ...currentTheme.spectrumConfig,
                                      warpStrength: parseFloat(e.target.value)
                                    }
                                  })
                                }}
                                className="spectrum-slider"
                              />
                            </div>
                            <span className="text-xs w-16 text-left">{(currentTheme.spectrumConfig?.warpStrength ?? 1).toFixed(2)}</span>
                          </div>

                          {/* Parallax */}
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-xs w-28 text-right">پارالاکس</span>
                            <div className="flex-1 relative">
                              <input
                                type="range"
                                min={0}
                                max={1}
                                step={0.01}
                                value={currentTheme.spectrumConfig?.parallax ?? 0.5}
                                onChange={(e) => {
                                  updateTheme({
                                    spectrumConfig: {
                                      ...currentTheme.spectrumConfig,
                                      parallax: parseFloat(e.target.value)
                                    }
                                  })
                                }}
                                className="spectrum-slider"
                              />
                            </div>
                            <span className="text-xs w-16 text-left">{(currentTheme.spectrumConfig?.parallax ?? 0.5).toFixed(2)}</span>
                          </div>

                          {/* Noise */}
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-xs w-28 text-right">نویز</span>
                            <div className="flex-1 relative">
                              <input
                                type="range"
                                min={0}
                                max={0.5}
                                step={0.01}
                                value={currentTheme.spectrumConfig?.noise ?? 0.1}
                                onChange={(e) => {
                                  updateTheme({
                                    spectrumConfig: {
                                      ...currentTheme.spectrumConfig,
                                      noise: parseFloat(e.target.value)
                                    }
                                  })
                                }}
                                className="spectrum-slider"
                              />
                            </div>
                            <span className="text-xs w-16 text-left">{(currentTheme.spectrumConfig?.noise ?? 0.1).toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </CollapsibleSection>
                )}

                {/* Gradient Background Section - Only show when dynamic (پویا) theme is selected */}
                {activePresetId === 'dynamic' && (
                  <CollapsibleSection 
                    title="بک‌گراند پویا (Gradient)" 
                    icon={Sparkles} 
                    helpText="تنظیمات بک‌گراند گرادیان پویا با رنگ‌های قابل تنظیم"
                    onOpen={() => setActiveSection('gradient')}
                    isOpen={openSection === 'gradient'}
                    onToggle={() => setOpenSection(openSection === 'gradient' ? null : 'gradient')}
                  >
                    <div className="space-y-4 pt-4">
                      {!currentTheme.gradientBackground ? (
                        <div className="text-center py-8" style={{ color: getDynamicTextColor(currentTheme.colors.background) }}>
                          <p className="text-sm">اول بک‌گراند پویا را انتخاب کنید</p>
                        </div>
                      ) : (
                        <div className="space-y-4 pt-2">
                          {/* Background Gradient Colors */}
                          <div>
                            <label className="block text-sm font-medium mb-2">رنگ‌های گرادیان پس‌زمینه</label>
                            <div className="space-y-3">
                              <PopupColorPicker
                                label="شروع"
                                value={rgbToHsl(currentTheme.gradientConfig?.gradientBackgroundStart || 'rgb(108, 0, 162)') || '270 100% 32%'}
                                onChange={(hsl) => {
                                  const rgb = hslToRgb(hsl)
                                  updateTheme({
                                    gradientConfig: {
                                      ...currentTheme.gradientConfig,
                                      gradientBackgroundStart: rgb
                                    }
                                  })
                                }}
                              />
                              <PopupColorPicker
                                label="پایان"
                                value={rgbToHsl(currentTheme.gradientConfig?.gradientBackgroundEnd || 'rgb(0, 17, 82)') || '230 100% 16%'}
                                onChange={(hsl) => {
                                  const rgb = hslToRgb(hsl)
                                  updateTheme({
                                    gradientConfig: {
                                      ...currentTheme.gradientConfig,
                                      gradientBackgroundEnd: rgb
                                    }
                                  })
                                }}
                              />
                            </div>
                          </div>

                          {/* Number of Circles Slider */}
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-xs w-28 text-right">تعداد دایره‌ها</span>
                            <div className="flex-1 relative">
                              <input
                                type="range"
                                min={1}
                                max={5}
                                step={1}
                                value={Math.min(currentTheme.gradientConfig?.numberOfCircles ?? 3, 5)}
                                onChange={(e) => {
                                  const value = parseInt(e.target.value)
                                  if (value > 5) {
                                    return // جلوگیری از مقادیر بیشتر از 5
                                  }
                                  updateTheme({
                                    gradientConfig: {
                                      ...currentTheme.gradientConfig,
                                      numberOfCircles: value
                                    }
                                  })
                                }}
                                className="spectrum-slider"
                              />
                            </div>
                            <span className="text-xs w-16 text-left">
                              {Math.min(currentTheme.gradientConfig?.numberOfCircles ?? 3, 5)} / 5
                            </span>
                          </div>
                          {currentTheme.gradientConfig?.numberOfCircles && currentTheme.gradientConfig.numberOfCircles > 5 && (
                            <div className="text-xs mt-1" style={{ color: getDynamicTextColor(currentTheme.colors.background) }}>
                              حداکثر می‌توان 5 دایره انتخاب کرد
                            </div>
                          )}

                          {/* Gradient Circle Colors */}
                          <div>
                            <label className="block text-sm font-medium mb-2">رنگ دایره‌ها</label>
                            <div className="space-y-3">
                              {(() => {
                                const numberOfCircles = Math.min(currentTheme.gradientConfig?.numberOfCircles ?? 3, 5);
                                const colorKeys = ['firstColor', 'secondColor', 'thirdColor', 'fourthColor', 'fifthColor'].slice(0, numberOfCircles);
                                const labels = ['رنگ اول', 'رنگ دوم', 'رنگ سوم', 'رنگ چهارم', 'رنگ پنجم'].slice(0, numberOfCircles);
                                const defaultColors = ['18, 113, 255', '221, 74, 255', '100, 220, 255', '200, 50, 50', '180, 180, 50'].slice(0, numberOfCircles);
                                
                                return colorKeys.map((colorKey, index) => {
                                  const currentValue = currentTheme.gradientConfig?.[colorKey as keyof typeof currentTheme.gradientConfig] as string || defaultColors[index];
                                  const hslValue = rgbToHsl(currentValue) || '0 0% 50%'
                                  
                                  return (
                                    <PopupColorPicker
                                      key={colorKey}
                                      label={labels[index]}
                                      value={hslValue}
                                      onChange={(hsl) => {
                                        const rgbString = hslToRgbString(hsl)
                                        updateTheme({
                                          gradientConfig: {
                                            ...currentTheme.gradientConfig,
                                            [colorKey]: rgbString
                                          }
                                        })
                                      }}
                                    />
                                  );
                                });
                              })()}
                            </div>
                          </div>

                          {/* Max Distance Slider */}
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-xs w-28 text-right">حداکثر فاصله</span>
                            <div className="flex-1 relative">
                              <input
                                type="range"
                                min={200}
                                max={800}
                                step={10}
                                value={currentTheme.gradientConfig?.maxDistance ?? 400}
                                onChange={(e) => {
                                  updateTheme({
                                    gradientConfig: {
                                      ...currentTheme.gradientConfig,
                                      maxDistance: parseInt(e.target.value)
                                    }
                                  })
                                }}
                                className="spectrum-slider"
                              />
                            </div>
                            <span className="text-xs w-16 text-left">{currentTheme.gradientConfig?.maxDistance ?? 400}px</span>
                          </div>

                          {/* Size Slider */}
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-xs w-28 text-right">اندازه دایره‌ها</span>
                            <div className="flex-1 relative">
                              <input
                                type="range"
                                min={50}
                                max={150}
                                step={5}
                                value={parseInt(currentTheme.gradientConfig?.size?.replace('%', '') || '80')}
                                onChange={(e) => {
                                  updateTheme({
                                    gradientConfig: {
                                      ...currentTheme.gradientConfig,
                                      size: `${e.target.value}%`
                                    }
                                  })
                                }}
                                className="spectrum-slider"
                              />
                            </div>
                            <span className="text-xs w-16 text-left">{currentTheme.gradientConfig?.size || '80%'}</span>
                          </div>

                          {/* Speed Slider */}
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-xs w-28 text-right">سرعت دایره‌ها</span>
                            <div className="flex-1 relative">
                              <input
                                type="range"
                                min={0.5}
                                max={2.0}
                                step={0.1}
                                value={currentTheme.gradientConfig?.speed ?? 1.0}
                                onChange={(e) => {
                                  updateTheme({
                                    gradientConfig: {
                                      ...currentTheme.gradientConfig,
                                      speed: parseFloat(e.target.value)
                                    }
                                  })
                                }}
                                className="spectrum-slider"
                              />
                            </div>
                            <span className="text-xs w-16 text-left">{(currentTheme.gradientConfig?.speed ?? 1.0).toFixed(1)}</span>
                          </div>

                          {/* Blending Mode */}
                          <div>
                            <label className="block text-sm font-medium mb-2">حالت ترکیب</label>
                            <select
                              value={currentTheme.gradientConfig?.blendingValue || 'hard-light'}
                              onChange={(e) => {
                                updateTheme({
                                  gradientConfig: {
                                    ...currentTheme.gradientConfig,
                                    blendingValue: e.target.value
                                  }
                                })
                              }}
                              className="w-full p-2 rounded-md border border-border bg-background text-foreground text-sm"
                            >
                              <option value="normal">Normal</option>
                              <option value="multiply">Multiply</option>
                              <option value="screen">Screen</option>
                              <option value="overlay">Overlay</option>
                              <option value="hard-light">Hard Light</option>
                              <option value="soft-light">Soft Light</option>
                              <option value="color-dodge">Color Dodge</option>
                              <option value="color-burn">Color Burn</option>
                              <option value="darken">Darken</option>
                              <option value="lighten">Lighten</option>
                              <option value="difference">Difference</option>
                              <option value="exclusion">Exclusion</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  </CollapsibleSection>
                )}

                {/* Item & Navbar Management Section */}

                <CollapsibleSection 

                  title="مدیریت منو عمودی و نوبار" 

                  icon={Settings}

                  helpText="تغییر سبک نوبار و تغییر در ترتیب و اطلاعات آیتم‌ها"

                  onOpen={() => setActiveSection('items')}

                  isOpen={openSection === 'items'}

                  onToggle={() => setOpenSection(openSection === 'items' ? null : 'items')}

                >

                  <div className="space-y-4 pt-4">
                    {/* Navbar Style Selection */}
                    <div>
                      <label className="block text-lg font-semibold mb-3 text-center">انتخاب سبک نمایش نوبار</label>
                      <div className="flex justify-center">
                        <div 
                          className="glass-radio-group"
                          data-gradient-theme={currentTheme.gradientBackground ? "true" : "false"}
                        >
                          <input 
                            type="radio" 
                            id="glass-navbar-text" 
                            name="navbar-style" 
                            value="text-only"
                            checked={navbarStyle === 'text-only'}
                            onChange={(e) => onNavbarStyleChange?.(e.target.value as 'text-only' | 'icon-only' | 'icon-with-text')}
                          />
                          <label 
                            htmlFor="glass-navbar-text"
                            style={currentTheme.gradientBackground ? { 
                              color: navbarStyle === 'text-only' ? '#34C759' : '#080702'
                            } : undefined}
                          >
                            فقط متن
                          </label>
                          
                          <input 
                            type="radio" 
                            id="glass-navbar-icon" 
                            name="navbar-style" 
                            value="icon-only"
                            checked={navbarStyle === 'icon-only'}
                            onChange={(e) => onNavbarStyleChange?.(e.target.value as 'text-only' | 'icon-only' | 'icon-with-text')}
                          />
                          <label 
                            htmlFor="glass-navbar-icon"
                            style={currentTheme.gradientBackground ? { 
                              color: navbarStyle === 'icon-only' ? '#34C759' : '#080702'
                            } : undefined}
                          >
                            فقط آیکن
                          </label>
                          
                          <input 
                            type="radio" 
                            id="glass-navbar-icon-text" 
                            name="navbar-style" 
                            value="icon-with-text"
                            checked={navbarStyle === 'icon-with-text'}
                            onChange={(e) => onNavbarStyleChange?.(e.target.value as 'text-only' | 'icon-only' | 'icon-with-text')}
                          />
                          <label 
                            htmlFor="glass-navbar-icon-text"
                            style={currentTheme.gradientBackground ? { 
                              color: navbarStyle === 'icon-with-text' ? '#34C759' : '#080702'
                            } : undefined}
                          >
                            متن و آیکن
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                    <ItemManagement 

                      categories={categories}

                    items={menuItems.filter(item => item.category !== 'desserts')}

                    allItems={menuItems}

                    onUpdateCategories={updateCategories}

                    onUpdateItems={updateMenuItems}

                    navbarStyle={navbarStyle}

                    onNavbarStyleChange={updateNavbarStyle}

                      onEditingStateChange={setIsEditingInProgress}

                      categoryDiscounts={categoryDiscounts}

                      onUpdateCategoryDiscounts={updateCategoryDiscounts}

                    />

                </CollapsibleSection>



                {/* Horizontal Menu Management */}

                <CollapsibleSection 

                  title="مدیریت منوی افقی" 

                  icon={Menu}

                  helpText="مدیریت منو افقی و آیتم‌های آن"

                  onOpen={() => setActiveSection('desserts')}

                  isOpen={openSection === 'desserts'}

                  onToggle={() => setOpenSection(openSection === 'desserts' ? null : 'desserts')}

                >



                  <div className="space-y-6">



                    {/* Section Settings */}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">

                      <div className="space-y-3">

                        <label className="block text-sm font-medium">عنوان بخش</label>

                        <StyledInput

                          type="text"

                          placeholder="مثال: کیک و دسر"

                          value={dessertsConfig?.title || ''}

                          onChange={(e) => {

                            const newConfig = { 

                              ...dessertsConfig!, 

                              title: e.target.value 

                            }

                            updateDessertsConfig(newConfig)

                          }}

                        />

                      </div>

                      
                      
                      <div className="space-y-3">

                        <label className="block text-sm font-medium">توضیحات بخش</label>

                          <StyledInput

                          type="text"

                          placeholder="مثال: آیتم خوشمزه برای انتخاب شما"

                          value={dessertsConfig?.description || ''}

                          onChange={(e) => {

                            const newConfig = { 

                              ...dessertsConfig!, 

                              description: e.target.value 

                            }

                            updateDessertsConfig(newConfig)

                          }}

                        />

                      </div>

                    </div>







                                        {/* Visibility Toggle and Discount Configuration - Side by Side */}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                      {/* Visibility Toggle */}

                      <div className="flex items-center justify-between">

                        <div>

                          <label className="block text-sm font-medium mb-1">نمایش منو افقی</label>

                        </div>

                        <div className="flex items-center gap-2">

                      <IOSSwitch

                            id="dessertsVisibility"

                            checked={dessertsConfig?.isVisible || false}

                            onChange={(checked) => {

                              const newConfig = { 

                                ...dessertsConfig!, 

                                isVisible: checked 

                              }

                              updateDessertsConfig(newConfig)

                            }}

                          />

                      </div>

                    </div>



                      {/* Discount Configuration */}

                      <div className="space-y-3">

                        {/* Percentage Input, Toggle, and Text */}

                        <div className="flex items-center justify-between" dir="rtl">

                          {/* Right side - Text and Percentage Input close together */}
                          <div className="flex items-center gap-3">
                            <div className="text-sm font-bold text-foreground">
                              تخفیف کل
                            </div>
                            {/* Percentage Input */}
                            <input
                              type="number"
                              min="1"
                              max="99"
                              value={dessertsDiscountConfig?.percentage || 10}
                              onChange={(e) => {
                                const value = parseInt(e.target.value) || 0
                                updateDessertsDiscountConfig({ 
                                  ...dessertsDiscountConfig!, 
                                  percentage: Math.min(99, Math.max(1, value)) 
                                })
                              }}
                              className="w-20 p-4 rounded-[15px] bg-[#ccc] text-gray-800 placeholder:text-gray-600 focus:bg-white focus:outline-none"
                              style={{
                                border: 'none',
                                boxShadow: 'inset 2px 5px 10px rgba(0,0,0,0.3)',
                                transition: 'background-color 0.3s ease'
                              }}
                            />
                            <span className="text-sm text-muted-foreground">%</span>
                          </div>

                          {/* Left side - Toggle */}
                          <div className="flex items-center">
                            <IOSSwitch
                              id="dessertsDiscount"
                              checked={dessertsDiscountConfig?.isActive || false}
                              onChange={(checked) => {
                                updateDessertsDiscountConfig({ 
                                  ...dessertsDiscountConfig!, 
                                  isActive: checked 
                                })
                              }}
                            />
                          </div>

                        </div>

                      </div>

                    </div>



                    {/* Icon Selection */}

                    <div className="space-y-4">

                      <div className="mb-4">

                        <h4 className="font-semibold mb-3">آیکن ها</h4>

                        <p 
                          className="text-sm mb-4"
                          style={{ 
                            color: getDynamicTextColor(currentTheme.colors.background)
                          }}
                        >
                          انتخاب آیکن برای نمایش کنار عنوان بخش منو افقی
                        </p>

                      </div>

                      
                      
                      <div className="grid grid-cols-6 gap-3">

                        {dessertsIconOptions.map((option) => (

                          <button

                            key={option.key}

                            onClick={() => {

                              const newConfig = { 

                                ...dessertsConfig!, 

                                icon: option.key 

                              }

                              updateDessertsConfig(newConfig)

                            }}

                            className={`p-3 rounded-lg border-2 transition-all duration-200 hover:scale-105 ${

                              dessertsConfig?.icon === option.key

                                ? 'border-primary bg-primary/10 shadow-md'

                                : 'border-gray-200 '

                            }`}

                            title={option.name}

                          >

                            <div 

                              className={`flex justify-center ${

                                dessertsConfig?.icon === option.key 

                                  ? 'text-primary' 

                                  : 'text-gray-600'

                              }`}

                            >

                              {option.icon}

                            </div>

                            <div className="text-xs text-center mt-1 text-gray-600 hidden sm:block">

                              {option.name}

                            </div>

                          </button>

                        ))}

                      </div>

                    </div>



                    {/* Desserts Items Display */}

                    <div className="space-y-4">

                      <div className="flex items-center justify-between mb-4">

                        <h4 className="font-semibold">

                          آیتم ها

                        </h4>

                        <div className="flex items-center gap-2">

                          <Badge variant="itemCount" className="text-sm">

                            {menuItems.filter(item => item.category === 'desserts').length} آیتم

                          </Badge>

                          <Button

                            size="sm"

                            onClick={() => setShowAddDessertsItem(true)}

                            className="flex items-center gap-2"

                          >

                            <Plus size={16} />

                            <span>افزودن آیتم</span>

                          </Button>

                      </div>

                      </div>

                      
                      
                      {(() => {

                        const dessertsItems = menuItems.filter(item => item.category === 'desserts')

                        return dessertsItems.length > 0 ? (

                          <div className="space-y-3">

                            {dessertsItems.map((item, index) => (

                              <div

                                key={item.id}

                                className="flex items-center justify-between p-3 sm:p-4 border border-border transition-colors"
                                style={{
                                  borderRadius: '20px',
                                  background: '#c6c6c6dd'
                                }}

                              >

                                  {/* Mobile Layout */}

                                  <div className="flex items-center justify-between w-full sm:hidden">

                                    {/* Left side - Up and Down arrows stacked */}

                                    <div className="flex flex-col space-y-1">

                                      <Button

                                        size="sm"

                                        variant="outline"

                                        onClick={() => {

                                          const dessertsItems = menuItems.filter(i => i.category === 'desserts')

                                          const currentIndex = dessertsItems.findIndex(i => i.id === item.id)

                                          if (currentIndex > 0) {

                                            const allItems = [...menuItems]

                                            const currentItem = dessertsItems[currentIndex]

                                            const previousItem = dessertsItems[currentIndex - 1]

                                            const item1Index = allItems.findIndex(i => i.id === currentItem.id)

                                            const item2Index = allItems.findIndex(i => i.id === previousItem.id)

                                            if (item1Index !== -1 && item2Index !== -1) {

                                              [allItems[item1Index], allItems[item2Index]] = [allItems[item2Index], allItems[item1Index]]

                                              updateMenuItems(allItems)

                                            }

                                          }

                                        }}

                                        disabled={index === 0}

                                        title="انتقال به بالا"

                                        className="p-1.5"

                                      >

                                        <ChevronUp size={14} />

                                      </Button>

                                      <Button

                                        size="sm"

                                        variant="outline"

                                        onClick={() => {

                                          const dessertsItems = menuItems.filter(i => i.category === 'desserts')

                                          const currentIndex = dessertsItems.findIndex(i => i.id === item.id)

                                          if (currentIndex < dessertsItems.length - 1) {

                                            const allItems = [...menuItems]

                                            const currentItem = dessertsItems[currentIndex]

                                            const nextItem = dessertsItems[currentIndex + 1]

                                            const item1Index = allItems.findIndex(i => i.id === currentItem.id)

                                            const item2Index = allItems.findIndex(i => i.id === nextItem.id)

                                            if (item1Index !== -1 && item2Index !== -1) {

                                              [allItems[item1Index], allItems[item2Index]] = [allItems[item2Index], allItems[item1Index]]

                                              updateMenuItems(allItems)

                                            }

                                          }

                                        }}

                                        disabled={index === dessertsItems.length - 1}

                                        title="انتقال به پایین"

                                        className="p-1.5"

                                      >

                                        <ChevronDown size={14} />

                                      </Button>

                                    </div>

                                    
                                    
                                    {/* Center - Item info without description and image text */}

                                    <div className="flex flex-col items-center space-y-1 flex-1 px-2">

                                      <div className="font-medium text-sm text-center">{item.title}</div>

                                      <div className="text-xs">

                                        {(dessertsDiscountConfig?.isActive || item.hasIndividualDiscount) ? (

                                          <div className="flex items-center gap-1">

                                            <div className="text-xs font-medium text-green-600">

                                              {(() => {

                                                // Check if item has individual discount

                                                if (item.hasIndividualDiscount && item.discountedPrice) {

                                                  return item.discountedPrice.toLocaleString('en-US', { 

                                                    minimumFractionDigits: 0, 

                                                    maximumFractionDigits: 2 

                                                  })

                                                }

                                                
                                                
                                                // Use global discount if no individual discount

                                                if (dessertsDiscountConfig?.isActive) {

                                                  const originalPrice = Number(item.price) || 0

                                                  const discountPercentage = Number(dessertsDiscountConfig?.percentage) || 0

                                                  
                                                  
                                                  // Validate inputs

                                                  if (originalPrice <= 0 || discountPercentage <= 0 || discountPercentage >= 100) {

                                                    return originalPrice.toLocaleString()

                                                  }

                                                  
                                                  
                                                  // Calculate discounted price: originalPrice - (discountPercentage * originalPrice / 100)

                                                  const discountedPrice = originalPrice - (discountPercentage * originalPrice / 100)

                                                  
                                                  
                                                  // Final validation

                                                  if (isNaN(discountedPrice) || discountedPrice <= 0) {

                                                    return originalPrice.toLocaleString()

                                                  }

                                                  
                                                  
                                                  return discountedPrice.toLocaleString('en-US', { 

                                                    minimumFractionDigits: 0, 

                                                    maximumFractionDigits: 2 

                                                  })

                                                }

                                                
                                                
                                                // Fallback to original price

                                                return item.price.toLocaleString()

                                              })()} تومان

                                            </div>

                                            <div className="text-xs text-red-600 line-through">

                                              {item.price.toLocaleString()} تومان

                                            </div>

                                          </div>

                                        ) : (

                                          <div className="text-xs font-medium text-green-600">{item.price.toLocaleString()} تومان</div>

                                        )}

                                      </div>

                                    </div>

                                    
                                    
                                    {/* Right side - Edit and Trash icons stacked */}

                                    <div className="flex flex-col space-y-1">

                                      <Button

                                        size="sm"

                                        variant="outline"

                                        onClick={() => setEditingDessertsItem(item)}

                                        title="ویرایش"

                                        className="p-1.5"

                                      >

                                        <Edit size={14} />

                                      </Button>

                                      <Button

                                        size="sm"

                                        variant="outline"

                                        onClick={() => {

                                          if (confirm(`آیا از حذف آیتم "${item.title}" اطمینان دارید؟`)) {

                                            const updatedItems = menuItems.filter(i => i.id !== item.id)

                                            updateMenuItems(updatedItems)

                                          }

                                        }}

                                        className="text-destructive  p-1.5"

                                        title="حذف"

                                      >

                                        <Trash2 size={14} />

                                      </Button>

                                    </div>

                                  </div>



                                {/* Desktop Layout */}

                                <div className="hidden sm:flex items-center space-x-3 flex-1">

                                  <Badge variant="itemCount">{index + 1}</Badge>

                                  <div className="space-y-1">

                                    <div className="font-medium">{item.title}</div>

                                    <div className="text-sm text-muted-foreground">{item.description}</div>

                                    {(dessertsDiscountConfig?.isActive || item.hasIndividualDiscount) ? (

                      <div className="flex items-center gap-2">

                                        <div className="text-sm font-medium text-green-600">

                                          {(() => {

                                            // Check if item has individual discount

                                            if (item.hasIndividualDiscount && item.discountedPrice) {

                                              return item.discountedPrice.toLocaleString('en-US', { 

                                                minimumFractionDigits: 0, 

                                                maximumFractionDigits: 2 

                                              })

                                            }

                                            
                                            
                                            // Use global discount if no individual discount

                                            if (dessertsDiscountConfig?.isActive) {

                                              const originalPrice = Number(item.price) || 0

                                              const discountPercentage = Number(dessertsDiscountConfig?.percentage) || 0

                                              
                                              
                                              // Validate inputs

                                              if (originalPrice <= 0 || discountPercentage <= 0 || discountPercentage >= 100) {

                                                return originalPrice.toLocaleString()

                                              }

                                              
                                              
                                              // Calculate discounted price: originalPrice - (discountPercentage * originalPrice / 100)

                                              const discountedPrice = originalPrice - (discountPercentage * originalPrice / 100)

                                              
                                              
                                              // Final validation

                                              if (isNaN(discountedPrice) || discountedPrice <= 0) {

                                                return originalPrice.toLocaleString()

                                              }

                                              
                                              
                                              return discountedPrice.toLocaleString('en-US', { 

                                                minimumFractionDigits: 0, 

                                                maximumFractionDigits: 2 

                                              })

                                            }

                                            
                                            
                                            // Fallback to original price

                                            return item.price.toLocaleString()

                                          })()} تومان

                                        </div>

                                        <div className="text-xs text-red-600 line-through">

                                          {item.price.toLocaleString()} تومان

                                        </div>

                                      </div>

                                    ) : (

                                      <div className="text-sm font-medium text-green-600">{item.price.toLocaleString()} تومان</div>

                                    )}

                                    {item.image && (

                                      <div className="text-xs text-blue-600">دارای تصویر</div>

                                    )}

                      </div>

                                </div>

                                
                                
                                <div className="hidden sm:flex items-center space-x-2">

                                  <Button

                                    size="sm"

                                    variant="outline"

                                    onClick={() => {

                                      const dessertsItems = menuItems.filter(i => i.category === 'desserts')

                                      const currentIndex = dessertsItems.findIndex(i => i.id === item.id)

                                      if (currentIndex > 0) {

                                        const allItems = [...menuItems]

                                        const currentItem = dessertsItems[currentIndex]

                                        const previousItem = dessertsItems[currentIndex - 1]

                                        const item1Index = allItems.findIndex(i => i.id === currentItem.id)

                                        const item2Index = allItems.findIndex(i => i.id === previousItem.id)

                                        if (item1Index !== -1 && item2Index !== -1) {

                                          [allItems[item1Index], allItems[item2Index]] = [allItems[item2Index], allItems[item1Index]]

                                          updateMenuItems(allItems)

                                        }

                                      }

                                    }}

                                    disabled={index === 0}

                                    title="انتقال به بالا"

                                  >

                                    <ChevronUp size={16} />

                                  </Button>

                                  <Button

                                    size="sm"

                                    variant="outline"

                                    onClick={() => {

                                      const dessertsItems = menuItems.filter(i => i.category === 'desserts')

                                      const currentIndex = dessertsItems.findIndex(i => i.id === item.id)

                                      if (currentIndex < dessertsItems.length - 1) {

                                        const allItems = [...menuItems]

                                        const currentItem = dessertsItems[currentIndex]

                                        const nextItem = dessertsItems[currentIndex + 1]

                                        const item1Index = allItems.findIndex(i => i.id === currentItem.id)

                                        const item2Index = allItems.findIndex(i => i.id === nextItem.id)

                                        if (item1Index !== -1 && item2Index !== -1) {

                                          [allItems[item1Index], allItems[item2Index]] = [allItems[item2Index], allItems[item1Index]]

                                          updateMenuItems(allItems)

                                        }

                                      }

                                    }}

                                    disabled={index === dessertsItems.length - 1}

                                    title="انتقال به پایین"

                                  >

                                    <ChevronDown size={16} />

                                  </Button>

                                  <Button

                                    size="sm"

                                    variant="outline"

                                    onClick={() => setEditingDessertsItem(item)}

                                    title="ویرایش"

                                  >

                                    <Edit size={16} />

                                  </Button>

                                  <Button

                                    size="sm"

                                    variant="outline"

                                    onClick={() => {

                                      if (confirm(`آیا از حذف آیتم "${item.title}" اطمینان دارید؟`)) {

                                        const updatedItems = menuItems.filter(i => i.id !== item.id)

                                        updateMenuItems(updatedItems)

                                      }

                                    }}

                                    className="text-destructive "

                                    title="حذف"

                                  >

                                    <Trash2 size={16} />

                                  </Button>

                                </div>

                              </div>

                            ))}

                          </div>

                        ) : (

                          <div className="text-center text-muted-foreground py-8">

                            هیچ آیتمی در بخش کیک و دسر وجود ندارد

                          </div>

                        )

                      })()}

                    </div>








                    
                                    </div>

                </CollapsibleSection>







                {/* Storage Management */}





                {/* Bottom Spacing for Better Scrolling */}

                <div className="h-20"></div>



              </div>



              {/* live preview panel hidden */}
              <div className="hidden">

                <div className="space-y-4">

                  <div className="flex items-center space-x-2">

                    <h3 className="font-semibold">پیش‌نمایش زنده</h3>

                  </div>

                  {activeSection === 'colors' && (

                    <div className="space-y-4">

                      <h3 className="text-lg font-semibold">پیش‌نمایش رنگ‌ها</h3>

                      <div className="border rounded-lg overflow-hidden bg-background scale-75 origin-top">

                        {/* Header */}

                        <div className="bg-primary text-primary-foreground py-4 sm:py-6">

                          <div className="container mx-auto px-3 sm:px-4">

                            <div className="text-center">

                              <h1 className="text-2xl sm:text-3xl md:text-5xl font-bold mb-2 sm:mb-3" style={{ fontFamily: currentTheme.typography.headerTitleFontFamily }}>RETRO</h1>

                            </div>

                          </div>

                        </div>

                        
                        
                        {/* Category Navigation */}

                        <nav 
                          className="sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b shadow-sm"
                          style={{ borderColor: borderColor }}
                        >

                          <div className="container mx-auto px-3 sm:px-4">

                            <div className="flex gap-2 sm:gap-3 py-3 sm:py-4 overflow-x-auto no-scrollbar cursor-grab select-none">

                              {categories?.slice(0, 8).map((category, index) => (

                                <button

                                  key={category.id}

                                  className={index === 0 

                                    ? "inline-flex items-center justify-center whitespace-nowrap text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-accent-foreground flex-shrink-0 min-w-[80px] sm:min-w-[100px] px-3 sm:px-4 py-2.5 sm:py-3 h-auto rounded-xl border-2 transition-all duration-300 ease-in-out backdrop-blur-md font-medium font-body active:scale-95 bg-primary text-primary-foreground border-gold shadow-[0_0_12px_2px_hsl(var(--primary)/0.4)] hover:bg-primary hover:border-gold hover:scale-100"

                                    : "inline-flex items-center justify-center whitespace-nowrap text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-accent-foreground flex-shrink-0 min-w-[80px] sm:min-w-[100px] px-3 sm:px-4 py-2.5 sm:py-3 h-auto rounded-xl border-2 transition-all duration-300 ease-in-out backdrop-blur-md font-medium font-body active:scale-95 bg-transparent backdrop-blur-md border-transparent text-foreground hover:border-gold/50 hover:scale-105"

                                  }

                                  data-category={category.id}

                                  style={{ fontFamily: currentTheme.typography.navbarFontFamily }}

                                >

                                  <span className="text-sm sm:text-base font-medium">{category.name}</span>

                                </button>

                              ))}

                            </div>

                          </div>

                        </nav>



                        {/* Menu Content Sample */}

                        <div className="py-4 sm:py-6 relative bg-background">

                          <div className="container mx-auto px-3 sm:py-6 relative bg-background">

                            <div className="container mx-auto px-3 sm:px-4 relative z-10">

                              <div className="max-w-5xl mx-auto">

                                <div className="flex flex-col space-y-8 sm:space-y-12">

                                  {/* Category Header */}

                                                                  <div className="mb-6 sm:mb-8 text-center">

                                  <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold" style={{ 

                                    fontFamily: currentTheme.typography.headlineFontFamily,

                                    color: `hsl(${currentTheme.colors.foreground})`

                                  }}>قهوه</h2>

                                </div>

                                
                                
                                {/* Menu Items */}

                                <div className="flex flex-col space-y-9 sm:space-y-12">

                                  {menuItems?.slice(0, 1).map((item, index) => (

                                    <div

                                      key={item.id}

                                      className="animate-slide-up"

                                      style={{ animationDelay: `${index * 100}ms` }}

                                    >

                                      <div className="bg-card text-card-foreground group relative backdrop-blur-md shadow-xl rounded-xl border-2 border-transparent hover:border-gold/80 transition-all duration-300 ease-in-out hover:-translate-y-2 hover:shadow-2xl overflow-hidden touch-manipulation max-w-4xl mx-auto">

                                        <div className="absolute inset-0 rounded-xl" style={{ backgroundColor: `hsl(${currentTheme.colors.card})`, opacity: currentTheme.layout.opacity.card }}></div>

                                        <div className="flex flex-row-reverse relative z-10">

                                          <div className="w-[28%] flex-shrink-0 overflow-hidden rounded-l-xl">

                                            <div className="relative w-full h-full">

                                              <div className="w-full h-full bg-muted rounded-l-xl flex items-center justify-center">

                                                <span className="text-sm" style={{ 

                                                  fontFamily: currentTheme.typography.fontFamily,

                                                  color: `hsl(${currentTheme.colors.mutedForeground})`

                                                }}>تصویر</span>

                                              </div>

                                            </div>

                                          </div>

                                          <div className="w-[72%] flex flex-col text-right px-8 py-9 relative">

                                            <h3 className="text-2xl font-bold mb-3 leading-tight group-hover:text-primary transition-colors duration-300" style={{ 

                                              fontFamily: currentTheme.typography.itemTitleFontFamily,

                                              color: `hsl(${currentTheme.colors.cardForeground})`

                                            }}>{item.title}</h3>

                                            <p className="text-base leading-relaxed group-hover:text-foreground/80 transition-colors duration-300 mb-4" style={{ 

                                              fontFamily: currentTheme.typography.descriptionFontFamily,

                                              color: `hsl(${currentTheme.colors.mutedForeground})`

                                            }}>{item.description}</p>

                                            <div className="absolute bottom-6 right-8">

                                              <span className="text-lg font-bold text-blue-600 bg-blue-100 px-3 py-1 rounded-full" style={{ fontFamily: currentTheme.typography.fontFamily }}>{item.price.toLocaleString()} تومان</span>

                                            </div>

                                          </div>

                                        </div>

                                      </div>

                                    </div>

                                  ))}

                                </div>

                                </div>

                              </div>

                            </div>

                          </div>

                        </div>

                      </div>

                    </div>

                  )}

                  {activeSection === 'header' && (

                    <div className="space-y-4">

                      <h3 className="text-lg font-semibold">پیش‌نمایش سربرگ</h3>

                      <div className="border rounded-lg overflow-hidden bg-background scale-75 origin-top">

                        {/* Header Preview */}

                        <div className={`${currentTheme.header.showBackground ? 'bg-primary text-primary-foreground' : 'bg-transparent text-foreground'} py-4 sm:py-6`}>

                          <div className="container mx-auto px-3 sm:px-4">

                            <div className="text-center">

                              {currentTheme.header.type === 'text' && (

                                <h1 className="text-2xl sm:text-3xl md:text-5xl font-bold mb-2 sm:mb-3" style={{ fontFamily: currentTheme.typography.headerTitleFontFamily }}>{currentTheme.header.title}</h1>

                              )}

                              {currentTheme.header.type === 'logo' && (

                                <div className="flex justify-center">

                                  <img 

                                    src={currentTheme.header.logoUrl || '/api/placeholder/200/80/cccccc/666666?text=RETRO'} 

                                    alt="لوگو" 

                                    className="h-16 sm:h-20 md:h-24 w-auto"

                                  />

                                </div>

                              )}

                              {currentTheme.header.type === 'textAndLogo' && (

                                <div className="space-y-4">

                                  <div className="flex justify-center">

                                    <img 

                                      src={currentTheme.header.logoUrl || '/api/placeholder/200/80/cccccc/666666?text=RETRO'} 

                                      alt="لوگو" 

                                      className="h-16 sm:h-20 md:h-24 w-auto"

                                    />

                                  </div>

                                  <h1 className="text-2xl sm:text-3xl md:text-5xl font-bold mb-2 sm:mb-3" style={{ fontFamily: currentTheme.typography.headerTitleFontFamily }}>{currentTheme.header.title}</h1>

                    </div>

                  )}

                            </div>

                          </div>

                        </div>

                      </div>

                    </div>

                  )}

                  {activeSection === 'typography' && (

                    <div className="space-y-4">

                      <h3 className="text-lg font-semibold">پیش‌نمایش فونت</h3>

                      <div className="border rounded-lg overflow-hidden bg-background scale-75 origin-top">

                        {/* Header */}

                        <div className="bg-primary text-primary-foreground py-4 sm:py-6">

                          <div className="container mx-auto px-3 sm:px-4">

                            <div className="text-center">

                              <h1 className="text-2xl sm:text-3xl md:text-5xl font-bold mb-2 sm:mb-3" style={{ fontFamily: currentTheme.typography.headerTitleFontFamily }}>RETRO</h1>

                            </div>

                          </div>

                        </div>

                        
                        
                        {/* Category Navigation */}

                        <nav 
                          className="sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b shadow-sm"
                          style={{ borderColor: borderColor }}
                        >

                          <div className="container mx-auto px-3 sm:px-4">

                            <div className="flex gap-2 sm:gap-3 py-3 sm:py-4 overflow-x-auto no-scrollbar cursor-grab select-none">

                              {categories?.slice(0, 8).map((category, index) => (

                                <button

                                  key={category.id}

                                  className={index === 0 

                                    ? "inline-flex items-center justify-center whitespace-nowrap text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-accent-foreground flex-shrink-0 min-w-[80px] sm:min-w-[100px] px-3 sm:px-4 py-2.5 sm:py-3 h-auto rounded-xl border-2 transition-all duration-300 ease-in-out backdrop-blur-md font-medium font-body active:scale-95 bg-primary text-primary-foreground border-gold shadow-[0_0_12px_2px_hsl(var(--primary)/0.4)] hover:bg-primary hover:border-gold hover:scale-100"

                                    : "inline-flex items-center justify-center whitespace-nowrap text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-accent-foreground flex-shrink-0 min-w-[80px] sm:min-w-[100px] px-3 sm:px-4 py-2.5 sm:py-3 h-auto rounded-xl border-2 transition-all duration-300 ease-in-out backdrop-blur-md font-medium font-body active:scale-95 bg-transparent backdrop-blur-md border-transparent text-foreground hover:border-gold/50 hover:scale-105"

                                  }

                                  data-category={category.id}

                                  style={{ fontFamily: currentTheme.typography.navbarFontFamily }}

                                >

                                  <span className="text-sm sm:text-base font-medium">{category.name}</span>

                                </button>

                              ))}

                            </div>

                          </div>

                        </nav>



                        {/* Menu Content Sample */}

                        <div className="py-4 sm:py-6 relative bg-background">

                          <div className="container mx-auto px-3 sm:px-4 relative z-10">

                            <div className="max-w-5xl mx-auto">

                              <div className="flex flex-col space-y-8 sm:space-y-12">

                                {/* Category Header */}

                                <div className="mb-6 sm:mb-8 text-center">

                                  <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold" style={{ 

                                    fontFamily: currentTheme.typography.headlineFontFamily,

                                    color: `hsl(${currentTheme.colors.foreground})`

                                  }}>قهوه</h2>

                                </div>

                                
                                
                                {/* Menu Items */}

                                <div className="flex flex-col space-y-9 sm:space-y-12">

                                  {menuItems?.slice(0, 1).map((item, index) => (

                                    <div

                                      key={item.id}

                                      className="animate-slide-up"

                                      style={{ animationDelay: `${index * 100}ms` }}

                                    >

                                      <div className="bg-card text-card-foreground group relative backdrop-blur-md shadow-xl rounded-xl border-2 border-transparent hover:border-gold/80 transition-all duration-300 ease-in-out hover:-translate-y-2 hover:shadow-2xl overflow-hidden touch-manipulation max-w-4xl mx-auto">

                                        <div className="absolute inset-0 rounded-xl" style={{ backgroundColor: `hsl(${currentTheme.colors.card})`, opacity: currentTheme.layout.opacity.card }}></div>

                                        <div className="flex flex-row-reverse relative z-10">

                                          <div className="w-[28%] flex-shrink-0 overflow-hidden rounded-l-xl">

                                            <div className="relative w-full h-32 sm:h-36">

                                              <div className="w-full h-full bg-muted rounded-l-xl flex items-center justify-center">

                                                <span className="text-sm" style={{ 

                                                  fontFamily: currentTheme.typography.fontFamily,

                                                  color: `hsl(${currentTheme.colors.mutedForeground})`

                                                }}>تصویر</span>

                                              </div>

                                            </div>

                                          </div>

                                          <div className="w-[72%] flex flex-col text-right px-8 py-9 relative">

                                            <h3 className="text-2xl font-bold mb-3 leading-tight group-hover:text-primary transition-colors duration-300" style={{ 

                                              fontFamily: currentTheme.typography.itemTitleFontFamily,

                                              color: `hsl(${currentTheme.colors.cardForeground})`

                                            }}>{item.title}</h3>

                                            <p className="text-base leading-relaxed group-hover:text-foreground/80 transition-colors duration-300 mb-4" style={{ 

                                              fontFamily: currentTheme.typography.descriptionFontFamily,

                                              color: `hsl(${currentTheme.colors.mutedForeground})`

                                            }}>{item.description}</p>

                                            <div className="absolute bottom-6 right-8">

                                              <span className="text-lg font-bold text-blue-600 bg-blue-100 px-3 py-1 rounded-full" style={{ fontFamily: currentTheme.typography.fontFamily }}>{item.price.toLocaleString()} تومان</span>

                                            </div>

                                          </div>

                                        </div>

                                      </div>

                                    </div>

                                  ))}

                                </div>

                              </div>

                            </div>

                          </div>

                        </div>

                      </div>

                    </div>

                  )}









                  {activeSection === 'items' && !isEditingInProgress && (

                    <div className="space-y-4">

                      <h3 className="text-lg font-semibold">پیش‌نمایش هدر و نوبار</h3>

                      
                      
                      {/* Header and Navbar Preview */}

                      <div className="border rounded-lg overflow-hidden">

                        {/* Header Preview */}

                        <div className="bg-primary text-primary-foreground py-4 px-6">

                          <div className="flex justify-between items-center">

                            <div className="text-center flex-1">

                              <h1 className="text-2xl font-bold mb-2">RETRO</h1>

                              <p className="text-base opacity-90">منوی دیجیتال</p>

                            </div>

                          </div>

                        </div>

                        
                        
                        {/* Navbar Preview */}

                        <div 
                          className="bg-background/90 backdrop-blur-md border-b p-4"
                          style={{ borderColor: borderColor }}
                        >

                          <div className="flex gap-3 overflow-x-auto">

                            {categories?.map((category, index) => (

                              <div

                                key={category.id}

                                className="flex items-center space-x-2 px-3 py-2 bg-muted rounded-lg whitespace-nowrap"

                                style={{ order: index }}

                              >

                                {getCategoryIcon(category.icon)}

                                <span className="text-sm font-medium">{category.name}</span>

                                <span className="text-xs text-muted-foreground bg-background px-1 rounded">

                                  {index + 1}

                                </span>

                              </div>

                            ))}

                          </div>

                        </div>

                      </div>

                      
                      
                      <div 
                        className="text-sm text-center"
                        style={{ 
                          color: getDynamicTextColor(currentTheme.colors.background)
                        }}
                      >

                        ترتیب نمایش بخش‌ها در نوبار مطابق با ترتیب تنظیم شده در مدیریت بخش‌ها است

                      </div>

                    </div>

                  )}
                  
                  


                  


                  {!activeSection && (

                    <div className="space-y-4">

                      <h3 className="text-lg font-semibold">پیش‌نمایش زنده صفحه اصلی</h3>

                      <div className="border rounded-lg overflow-hidden bg-background scale-75 origin-top">

                        {/* Header */}

                        <div className="bg-primary text-primary-foreground py-4 sm:py-6">

                          <div className="container mx-auto px-3 sm:px-4">

                            <div className="text-center">

                              <h1 className="text-2xl sm:text-3xl md:text-5xl font-bold mb-2 sm:mb-3 font-headline">RETRO</h1>

                            </div>

                          </div>

                        </div>

                        
                        
                        {/* Category Navigation */}

                        <nav 
                          className="sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b shadow-sm"
                          style={{ borderColor: borderColor }}
                        >

                          <div className="container mx-auto px-3 sm:px-4">

                            <div className="flex gap-2 sm:gap-3 py-3 sm:py-4 overflow-x-auto no-scrollbar cursor-grab select-none">

                              {categories?.slice(0, 1).map((category, index) => (

                                <button

                                  key={category.id}

                                  className={index === 0 

                                    ? "inline-flex items-center justify-center whitespace-nowrap text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-accent-foreground flex-shrink-0 min-w-[80px] sm:min-w-[100px] px-3 sm:px-4 py-2.5 sm:py-3 h-auto rounded-xl border-2 transition-all duration-300 ease-in-out backdrop-blur-md font-medium font-body active:scale-95 bg-primary text-primary-foreground border-gold shadow-[0_0_12px_2px_hsl(var(--primary)/0.4)] hover:bg-primary hover:border-gold hover:scale-100"

                                    : "inline-flex items-center justify-center whitespace-nowrap text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:text-accent-foreground flex-shrink-0 min-w-[80px] sm:min-w-[100px] px-3 sm:px-4 py-2.5 sm:py-3 h-auto rounded-xl border-2 transition-all duration-300 ease-in-out backdrop-blur-md font-medium font-body active:scale-95 bg-transparent backdrop-blur-md border-transparent text-foreground hover:border-gold/50 hover:scale-105"

                                  }

                                  data-category={category.id}

                                >

                                  <span className="text-sm sm:text-base font-medium">{category.name}</span>

                                </button>

                              ))}

                            </div>

                          </div>

                        </nav>






                        
                        {/* Menu Content Sample */}

                        <div className="py-4 sm:py-6 relative bg-background">

                          <div className="container mx-auto px-3 sm:px-4 relative z-10">

                            <div className="max-w-5xl mx-auto">

                              <div className="flex flex-col space-y-8 sm:space-y-12">

                                {/* Category Header */}

                                <div className="mb-6 sm:mb-8 text-center">

                                  <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold font-headline" style={{ 

                                    color: `hsl(${currentTheme.colors.foreground})`

                                  }}>قهوه</h2>

                                </div>

                                
                                
                                {/* Menu Items */}

                                <div className="flex flex-col space-y-9 sm:space-y-12">

                                  {menuItems?.slice(0, 1).map((item, index) => (

                                    <div

                                      key={item.id}

                                      className="animate-slide-up"

                                      style={{ animationDelay: `${index * 100}ms` }}

                                    >

                                      <div className="bg-card text-card-foreground group relative backdrop-blur-md shadow-xl rounded-xl border-2 border-transparent hover:border-gold/80 transition-all duration-300 ease-in-out hover:-translate-y-2 hover:shadow-2xl overflow-hidden touch-manipulation max-w-4xl mx-auto">

                                        <div className="absolute inset-0 rounded-xl" style={{ backgroundColor: `hsl(${currentTheme.colors.card})`, opacity: currentTheme.layout.opacity.card }}></div>

                                        <div className="flex flex-row-reverse relative z-10">

                                          <div className="w-[28%] flex-shrink-0 overflow-hidden rounded-l-xl">

                                            <div className="relative w-full h-60 sm:h-62">

                                              <div className="w-full h-full bg-muted rounded-l-xl flex items-center justify-center">

                                                <span className="text-sm" style={{ 

                                                  color: `hsl(${currentTheme.colors.mutedForeground})`

                                                }}>تصویر</span>

                                              </div>

                                            </div>

                                          </div>

                                          <div className="w-[72%] flex flex-col text-right px-8 py-9 relative">

                                            <h3 className="text-2xl font-bold mb-3 leading-tight font-headline group-hover:text-primary transition-colors duration-300" style={{ 

                                              color: `hsl(${currentTheme.colors.cardForeground})`

                                            }}>{item.title}</h3>

                                            <p className="text-base leading-relaxed font-body group-hover:text-foreground/80 transition-colors duration-300 mb-4" style={{ 

                                              color: `hsl(${currentTheme.colors.mutedForeground})`

                                            }}>{item.description}</p>

                                            <div className="absolute bottom-6 right-8">

                                              <span className="text-lg font-bold text-blue-600 bg-blue-100 px-3 py-1 rounded-full">{item.price.toLocaleString()} تومان</span>

                                            </div>

                                          </div>

                                        </div>

                                      </div>

                                    </div>

                                  ))}

                                </div>

                              </div>

                            </div>

                          </div>

                        </div>

                      </div>

                    </div>

                  )}

                  {/* presets preview removed */}

                </div>

              </div>

            </div>

          </CardContent>



          {/* Add/Edit Desserts Item Modal */}

          {(showAddDessertsItem || editingDessertsItem) && typeof document !== 'undefined' && createPortal(

            <div 

              className="fixed inset-0 flex items-center justify-center p-4 theme-editor-modal-overlay"

              style={{
                zIndex: Z_INDEX.THEME_EDITOR_NESTED,
                background: 'rgba(0, 0, 0, 0.5)',
                WebkitBackdropFilter: 'blur(10px)',
                backdropFilter: 'blur(10px)'
              }}

              onClick={(e) => {

                if (e.target === e.currentTarget) {

                  setShowAddDessertsItem(false)

                  setEditingDessertsItem(null)

                  setDessertsItemForm({ title: '', description: '', price: 0, image: '', discountedPrice: 0, hasIndividualDiscount: false })

                }

              }}

            >

              <div 
                className="w-[500px] max-w-[90vw] max-h-[90vh] rounded-lg shadow-2xl flex flex-col overflow-hidden"
                style={{
                  background: 'rgba(255,255,255,0.6)',
                  WebkitBackdropFilter: 'blur(50px)',
                  backdropFilter: 'blur(50px)',
                  border: '1px solid rgba(255,255,255,0.3)'
                }}
              >

                {/* Header */}

                <div 
                  className="flex-shrink-0 border-b p-4"
                  style={{
                    background: 'transparent',
                    borderColor: 'rgba(255,255,255,0.3)'
                  }}
                >

                  <div className="flex items-center justify-between">

                    <h3 className="text-xl font-bold text-gray-900">

                      {editingDessertsItem ? 'ویرایش آیتم' : 'افزودن آیتم جدید'}

                    </h3>

                    <Button

                      variant="ghost"

                      size="sm"

                      onClick={() => {

                        setShowAddDessertsItem(false)

                        setEditingDessertsItem(null)

                        setDessertsItemForm({ title: '', description: '', price: 0, image: '', discountedPrice: 0, hasIndividualDiscount: false })

                      }}

                      className="p-2 h-8 w-8 text-gray-500   rounded-full"

                    >

                      <X size={16} />

                    </Button>

                  </div>

                </div>



                {/* Scrollable Content */}

                <div className="flex-1 overflow-y-auto p-6">

                  <div className="space-y-4">

                    {/* 1. Image Section - First */}

                    <div>

                      <label className="block text-sm font-medium mb-2 text-gray-700 text-center">تصویر آیتم</label>

                      <div className="space-y-3">

                        {/* Image Preview */}

                        {(editingDessertsItem?.image || dessertsItemForm.image) && (

                          <div className="text-center">

                            <div className="w-32 h-32 mx-auto border border-gray-300 rounded-lg overflow-hidden bg-gray-100">

                              <img 

                                src={editingDessertsItem?.image || dessertsItemForm.image} 

                                alt="Image preview"

                                className="w-full h-full object-cover"

                              />

                            </div>

                            <p className="text-xs mt-2" style={{ color: '#000000' }}>پیش‌نمایش تصویر</p>

                          </div>

                        )}

                        
                        
                        {/* Image Input */}

                        <div className="space-y-3">

                          <div className="flex justify-center">

                            <UploadButton
                              accept="image/*"
                              onChange={async (file) => {
                                if (file) {
                                  // Upload to Supabase Storage
                                  const result = await uploadImage(file, 'menu')
                                  
                                  if (result.success && result.url) {
                                    if (editingDessertsItem) {
                                      setEditingDessertsItem({ ...editingDessertsItem, image: result.url })
                                    } else {
                                      setDessertsItemForm({ ...dessertsItemForm, image: result.url })
                                    }
                                  } else {
                                    alert(result.error || 'خطا در آپلود تصویر')
                                  }
                                }
                              }}
                              className="flex justify-start"
                            >
                              آپلود تصویر
                            </UploadButton>

                          </div>

                          <p className="text-xs text-center" style={{ color: '#000000' }}>

                            حداکثر حجم: 2 مگابایت • فرمت‌های مجاز: JPG, PNG, GIF

                          </p>

                        </div>

                        
                        
                        {/* Remove Image Button */}

                        {(editingDessertsItem?.image || dessertsItemForm.image) && (

                          <Button

                            variant="destructive"

                            size="sm"

                            onClick={() => {

                              if (editingDessertsItem) {

                                setEditingDessertsItem({ ...editingDessertsItem, image: '' })

                              } else {

                                setDessertsItemForm({ ...dessertsItemForm, image: '' })

                              }

                            }}

                            className="mt-3 w-full"

                            style={{ color: '#000000' }}

                          >

                            حذف تصویر

                          </Button>

                        )}

                      </div>

                    </div>



                    {/* 2. Item Name - Second */}

                    <div>

                      <label className="block text-sm font-medium mb-2 text-gray-700">نام آیتم</label>

                      <StyledInput

                        type="text"

                        value={editingDessertsItem ? editingDessertsItem.title : dessertsItemForm.title}

                        onChange={(e) => {

                          if (editingDessertsItem) {

                            setEditingDessertsItem({ ...editingDessertsItem, title: e.target.value })

                          } else {

                            setDessertsItemForm({ ...dessertsItemForm, title: e.target.value })

                          }

                        }}

                        placeholder=""

                      />

                    </div>



                    {/* 3. Description - Third */}

                    <div>

                      <label className="block text-sm font-medium mb-2 text-gray-700">توضیحات</label>

                      <StyledInput

                        value={editingDessertsItem ? editingDessertsItem.description : dessertsItemForm.description}

                        onChange={(e) => {

                          if (editingDessertsItem) {

                            setEditingDessertsItem({ ...editingDessertsItem, description: e.target.value })

                          } else {

                            setDessertsItemForm({ ...dessertsItemForm, description: e.target.value })

                          }

                        }}

                        type="textarea"

                        rows={3}

                        placeholder=""

                      />

                    </div>



                    {/* 4. Price - Fourth */}

                    <div>

                      <label className="block text-sm font-medium mb-2 text-gray-700">قیمت (تومان)</label>

                      <StyledInput

                        type="text"

                        value={editingDessertsItem ? (editingDessertsItem.price ? formatNumberWithCommas(editingDessertsItem.price) : '') : (dessertsItemForm.price ? formatNumberWithCommas(dessertsItemForm.price) : '')}

                        onChange={(e) => {

                          const numericValue = parseCommaFormattedNumber(e.target.value)

                          if (editingDessertsItem) {

                            setEditingDessertsItem({ ...editingDessertsItem, price: numericValue })

                          } else {

                            setDessertsItemForm({ ...dessertsItemForm, price: numericValue })

                          }

                        }}

                        placeholder=""

                      />

                    </div>



                    {/* 5. Individual Discount Toggle */}

                    <div>

                      <div className="flex items-center justify-between mb-2">

                        <label htmlFor="hasIndividualDiscount" className="text-sm font-medium text-gray-700">

                          تخفیف جداگانه برای این آیتم

                        </label>

                        <IOSSwitch

                          id="hasIndividualDiscount"

                          checked={editingDessertsItem ? editingDessertsItem.hasIndividualDiscount || false : dessertsItemForm.hasIndividualDiscount}

                          onChange={(checked) => {

                            if (editingDessertsItem) {

                              setEditingDessertsItem({ ...editingDessertsItem, hasIndividualDiscount: checked })

                            } else {

                              setDessertsItemForm({ ...dessertsItemForm, hasIndividualDiscount: checked })

                            }

                          }}

                        />

                      </div>

                    </div>



                    {/* 6. Discounted Price - Sixth (only show if individual discount is enabled) */}

                    {(editingDessertsItem ? editingDessertsItem.hasIndividualDiscount : dessertsItemForm.hasIndividualDiscount) && (

                      <div>

                        <label className="block text-sm font-medium mb-2 text-gray-700">قیمت بعد از تخفیف (تومان)</label>

                        <StyledInput

                          type="text"

                          value={editingDessertsItem ? (editingDessertsItem.discountedPrice ? formatNumberWithCommas(editingDessertsItem.discountedPrice) : '') : (dessertsItemForm.discountedPrice ? formatNumberWithCommas(dessertsItemForm.discountedPrice) : '')}

                          onChange={(e) => {

                            const numericValue = parseCommaFormattedNumber(e.target.value)

                            if (editingDessertsItem) {

                              setEditingDessertsItem({ ...editingDessertsItem, discountedPrice: numericValue })

                            } else {

                              setDessertsItemForm({ ...dessertsItemForm, discountedPrice: numericValue })

                            }

                          }}

                          placeholder=""

                        />

                      </div>

                    )}

                  </div>

                </div>



                {/* Fixed Footer with Buttons */}

                <div 
                  className="flex-shrink-0 border-t p-6"
                  style={{ borderColor: borderColor }}
                >

                  <div className="flex space-x-2">

                    <Button 

                      onClick={() => {

                        if (editingDessertsItem) {

                          // Update existing item

                          const updatedItems = menuItems.map(item => 

                            item.id === editingDessertsItem.id ? editingDessertsItem : item

                          )

                          updateMenuItems(updatedItems)

                          setEditingDessertsItem(null)

                        } else {

                          // Add new item

                          const newItem: MenuItem = {

                            id: Date.now(),

                            category: 'desserts',

                            title: dessertsItemForm.title,

                            description: dessertsItemForm.description,

                            price: dessertsItemForm.price,

                            image: dessertsItemForm.image,

                            discountedPrice: dessertsItemForm.hasIndividualDiscount ? dessertsItemForm.discountedPrice : undefined,

                            hasIndividualDiscount: dessertsItemForm.hasIndividualDiscount

                          }

                          const updatedItems = [...menuItems, newItem]

                          updateMenuItems(updatedItems)

                          setShowAddDessertsItem(false)

                          setDessertsItemForm({ title: '', description: '', price: 0, image: '', discountedPrice: 0, hasIndividualDiscount: false })

                        }

                      }}

                      disabled={editingDessertsItem ? (!editingDessertsItem.title.trim() || editingDessertsItem.price <= 0) : (!dessertsItemForm.title.trim() || dessertsItemForm.price <= 0)}

                      className="flex-1 h-12 text-base font-medium"

                    >

                      <Save size={18} className="ml-2" />

                      <span>{editingDessertsItem ? 'ذخیره' : 'افزودن'}</span>

                    </Button>

                    <Button 

                      variant="outline" 

                      onClick={() => {

                        setShowAddDessertsItem(false)

                        setEditingDessertsItem(null)

                        setDessertsItemForm({ title: '', description: '', price: 0, image: '', discountedPrice: 0, hasIndividualDiscount: false })

                      }}

                      className="flex-1 h-12 text-base font-medium"

                    >

                      <X size={18} className="ml-2" />

                      <span>لغو</span>

                    </Button>

                  </div>

                </div>

              </div>

            </div>,

            document.body

          )}



          {/* Footer Actions */}

          <div 
            className="border-t p-4 flex items-center justify-between bg-background/50"
            style={{ borderColor: borderColor }}
          >

            <div className="flex items-center space-x-2">

              <Button

                variant="outline"

                size="sm"

                onClick={resetToDefault}

                className="flex items-center space-x-2"

              >

                <RotateCcw size={16} />

                <span>بازگشت به پیش‌فرض</span>

              </Button>

            </div>



            <div className="flex items-center space-x-2">

              <Button

                variant="outline"

                onClick={onClose}

              >

                لغو

              </Button>

              <Button

                onClick={async () => {

                  await saveTheme()

                  onClose()

                }}

                className="flex items-center space-x-2"

                disabled={!hasUnsavedChanges}

              >

                <Save size={16} />

                <span>ذخیره و اعمال</span>

              </Button>

            </div>

          </div>

        </Card>

      </div>

    </div>,

    document.body

  ) : null

}