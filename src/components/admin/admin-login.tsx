'use client'

import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { MenuItem, Category, NavbarStyle, TemplateType, TemplateConfig, DessertsSectionConfig } from '@/types/menu'
import { LogIn, LogOut, Settings, X, Palette, Menu, Lock, Info, User, Layout, Square, Trash2 } from 'lucide-react'
import { ThemeEditor } from './theme-editor'
import { cn } from '@/lib/utils'
import { useMenuData } from '@/contexts/MenuDataContext'

// Template configurations
const templates: TemplateConfig[] = [
  {
    id: 'default',
    name: 'قالب عریض',
    description: '',
    icon: '📄',
    className: 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200'
  },
  {
    id: 'square',
    name: 'قالب سریع',
    description: '',
    icon: '⬛',
    className: 'bg-gradient-to-r from-orange-50 to-red-50 border-orange-200'
  }
]

const getTemplateIcon = (templateId: TemplateType) => {
  switch (templateId) {
    case 'default':
      return <Layout className="w-5 h-5" />
    case 'square':
      return <Square className="w-5 h-5" />
    default:
      return <Layout className="w-5 h-5" />
  }
}

interface AdminLoginProps {
  onLogin: (isAdmin: boolean) => void
  isLoggedIn: boolean
  onLogout: () => void
  onUpdateMenuItem: (id: number, newTitle: string, newDescription: string, newImage: string) => void
  onUpdateCategories: (categories: Category[]) => void
  onUpdateItems: (items: MenuItem[]) => void
  onNavbarStyleChange?: (style: NavbarStyle) => void
  onTemplateChange?: (template: TemplateType) => void
  onDessertsConfigChange?: (config: DessertsSectionConfig) => void
}

export function AdminLogin({ 
  onLogin, 
  isLoggedIn, 
  onLogout, 
  onUpdateMenuItem, 
  onUpdateCategories, 
  onUpdateItems, 
  onNavbarStyleChange, 
  onTemplateChange,
  onDessertsConfigChange
}: AdminLoginProps) {
  const { 
    menuItems, 
    categories, 
    navbarStyle, 
    selectedTemplate, 
    dessertsConfig, 
    hasUnsavedChanges, 
    confirmChanges, 
    cancelChanges 
  } = useMenuData()
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [showAdminPanel, setShowAdminPanel] = useState(false)
  const [showHamburgerMenu, setShowHamburgerMenu] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editImage, setEditImage] = useState('')
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageError, setImageError] = useState('')
  const [showThemeEditor, setShowThemeEditor] = useState(false)

  const [showAboutModal, setShowAboutModal] = useState(false)
  const [showTemplateModal, setShowTemplateModal] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [originalTemplate, setOriginalTemplate] = useState<TemplateType | null>(null)

  // Load saved credentials from localStorage on component mount
  useEffect(() => {
    const savedUsername = localStorage.getItem('admin_username')
    const savedPassword = localStorage.getItem('admin_password')
    const savedRememberMe = localStorage.getItem('admin_remember_me')
    
    if (savedUsername && savedPassword && savedRememberMe === 'true') {
      setUsername(savedUsername)
      setPassword(savedPassword)
      setRememberMe(true)
    }
  }, [])

  // Save credentials to localStorage
  const saveCredentials = (username: string, password: string) => {
    if (rememberMe) {
      localStorage.setItem('admin_username', username)
      localStorage.setItem('admin_password', password)
      localStorage.setItem('admin_remember_me', 'true')
    } else {
      // Clear saved credentials if remember me is unchecked
      localStorage.removeItem('admin_username')
      localStorage.removeItem('admin_password')
      localStorage.setItem('admin_remember_me', 'false')
    }
  }

  // Clear saved credentials
  const clearSavedCredentials = () => {
    localStorage.removeItem('admin_username')
    localStorage.removeItem('admin_password')
    localStorage.removeItem('admin_remember_me')
    setUsername('')
    setPassword('')
    setRememberMe(false)
  }

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    if (username === 'retro' && password === 'majid') {
      // Save credentials if remember me is checked
      saveCredentials(username, password)
      
      onLogin(true)
      setShowLoginModal(false)
      setError('')
    } else {
      setError('نام کاربری یا رمز عبور اشتباه است')
    }
  }

  const handleLogout = () => {
    onLogout()
    setShowAdminPanel(false)
    setShowHamburgerMenu(false)
    setEditingItem(null)
  }

  const handleEditItem = (item: MenuItem) => {
    setEditingItem(item)
    setEditTitle(item.title)
    setEditDescription(item.description)
    setEditImage(item.image)
    setImagePreview(null)
    setImageError('')
    setShowAdminPanel(true)
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file size (max 2MB for website optimization)
    const maxSize = 2 * 1024 * 1024 // 2MB
    if (file.size > maxSize) {
      setImageError('حجم فایل نباید بیشتر از 2 مگابایت باشد')
      return
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setImageError('فقط فایل‌های تصویری مجاز هستند')
      return
    }

    // Create preview
    const reader = new FileReader()
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string)
      setEditImage(e.target?.result as string)
      setImageError('')
    }
    reader.readAsDataURL(file)
  }

  const handleSaveEdit = () => {
    if (editingItem) {
      onUpdateMenuItem(editingItem.id, editTitle, editDescription, editImage)
      setEditingItem(null)
      setEditTitle('')
      setEditDescription('')
      setEditImage('')
      setImagePreview(null)
      setImageError('')
    }
  }

  const handleCancelEdit = () => {
    setEditingItem(null)
    setEditTitle('')
    setEditDescription('')
    setEditImage('')
    setImagePreview(null)
    setImageError('')
  }

  const handleHamburgerMenuClick = () => {
    setShowHamburgerMenu(!showHamburgerMenu)
    setShowAdminPanel(false)
  }

  const handleThemeEditorClick = () => {
    setShowThemeEditor(true)
    setShowHamburgerMenu(false)
  }



  const handleAboutClick = () => {
    setShowAboutModal(true)
    setShowHamburgerMenu(false)
  }

  const handleTemplateClick = () => {
    setOriginalTemplate(selectedTemplate) // Store the current template as original
    setShowTemplateModal(true)
    setShowHamburgerMenu(false)
  }

  return (
    <>
      {/* Hamburger Menu Button - Always Visible */}
      <div className="relative">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleHamburgerMenuClick}
          className="group p-1.5 sm:p-2 text-primary-foreground/80 hover:text-primary-foreground hover:bg-background/20 rounded-lg sm:rounded-xl transition-all duration-300 ease-in-out hover:scale-110 active:scale-95"
          title="منو"
        >
          <div className="relative">
            {/* Animated Hamburger Icon */}
            <div className="flex flex-col justify-center items-center w-5 h-5 sm:w-6 sm:h-6">
              <span className={`bg-current block transition-all duration-300 ease-out h-0.5 w-5 sm:w-6 rounded-sm ${
                showHamburgerMenu ? 'rotate-45 translate-y-1' : '-translate-y-0.5'
              }`}></span>
              <span className={`bg-current block transition-all duration-300 ease-out h-0.5 w-5 sm:w-6 rounded-sm my-0.5 ${
                showHamburgerMenu ? 'opacity-0' : 'opacity-100'
              }`}></span>
              <span className={`bg-current block transition-all duration-300 ease-out h-0.5 w-5 sm:w-6 rounded-sm ${
                showHamburgerMenu ? '-rotate-45 -translate-y-1' : 'translate-y-0.5'
              }`}></span>
            </div>
          </div>
        </Button>
        
                 {/* Admin Panel Dropdown - Rendered in Portal */}
         {typeof document !== 'undefined' && showAdminPanel && createPortal(
           <>
             {/* Backdrop overlay */}
             <div 
               className="modal-overlay bg-black/20 backdrop-blur-sm z-[999998]" 
               style={{ zIndex: 999998 }}
               onClick={() => setShowAdminPanel(false)}
             />
             <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4" style={{ zIndex: 999999, position: 'fixed' }}>
               <Card className="modal-content w-full max-w-sm sm:max-w-md lg:w-96 max-h-96 overflow-y-auto bg-card/95 backdrop-blur-md border border-border shadow-xl relative z-[999999]" style={{ zIndex: 999999 }}>
              <CardHeader>
                <CardTitle className="text-center text-lg">پنل ادمین</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground text-center">
                    آیتم‌های منو
                  </p>
                  {menuItems.map((item) => (
                    <div key={item.id} className="border border-border rounded-lg p-3 bg-background/50">
                      {editingItem?.id === item.id ? (
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-1">
                              نام آیتم
                            </label>
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="w-full px-2 py-1 text-sm border border-border rounded bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-1">
                              توضیحات
                            </label>
                            <textarea
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              rows={2}
                              className="w-full px-2 py-1 text-sm border border-border rounded bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-1">
                              تصویر
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleImageChange}
                              className="block w-full text-sm text-foreground border border-border rounded-lg cursor-pointer bg-background file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                            />
                            {imagePreview && (
                              <div className="mt-2">
                                <img src={imagePreview} alt="Preview" className="max-w-full h-auto rounded-md" />
                              </div>
                            )}
                            {imageError && (
                              <p className="text-red-500 text-sm mt-2">{imageError}</p>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" onClick={handleSaveEdit} className="flex-1">
                              ذخیره
                            </Button>
                            <Button size="sm" variant="outline" onClick={handleCancelEdit} className="flex-1">
                              لغو
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <h4 className="font-medium text-foreground mb-1">{item.title}</h4>
                          <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
                          <p className="text-sm text-muted-foreground">قیمت: {item.price.toLocaleString('en-US').replace(/,/g, '.')} تومان</p>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditItem(item)}
                            className="w-full"
                          >
                            ویرایش
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                                 </div>
               </CardContent>
             </Card>
               </div>
             </>,
           document.body
         )}

        {/* Enhanced Hamburger Menu Dropdown */}
        {typeof document !== 'undefined' && showHamburgerMenu && createPortal(
          <div 
            className="modal-overlay z-[999999] flex items-center justify-center p-4"
            style={{ 
              position: 'fixed', 
              top: 0, 
              left: 0, 
              right: 0, 
              bottom: 0, 
              zIndex: 999999,
              background: 'transparent'
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowHamburgerMenu(false)
              }
            }}
          >
            <div 
              className="fixed top-12 sm:top-16 right-2 sm:right-4 z-[999999] shadow-2xl rounded-lg sm:rounded-xl p-3 min-w-56 sm:min-w-64 max-w-80 animate-in slide-in-from-top-2 duration-300"
              style={{
                background: 'rgba(186, 186, 186, 0.5)',
                backgroundImage: 'linear-gradient(0deg, rgba(255, 255, 255, 0.12) 0%, rgba(83, 83, 83, 0.12) 100%)',
                WebkitBackdropFilter: 'blur(40px)',
                backdropFilter: 'blur(40px)',
                border: '1px solid rgba(255,255,255,0.25)'
              }}
            >
            <div className="space-y-1">
              {/* Login/Logout Section */}
              {!isLoggedIn ? (
                <button
                  onClick={() => {
                    setShowLoginModal(true)
                    setShowHamburgerMenu(false)
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-background/60 rounded-lg transition-all duration-200 hover:scale-[1.02] group"
                >
                  <div className="p-1 bg-primary/10 rounded-md group-hover:bg-primary/20 transition-colors">
                    <LogIn size={16} className="text-primary" />
                  </div>
                  <span className="font-medium">ورود ادمین</span>
                </button>
              ) : (
                <>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-red-50 rounded-lg transition-all duration-200 hover:scale-[1.02] group"
                  >
                    <div className="p-1 bg-red-500/10 rounded-md group-hover:bg-red-500/20 transition-colors">
                      <LogOut size={16} className="text-red-600" />
                    </div>
                    <span className="font-medium text-red-600">خروج</span>
                  </button>
                  
                  {/* Divider */}
                  <div className="h-px bg-border my-2"></div>
                  
                  {/* Action Buttons - Only show when there are unsaved changes */}
                  {hasUnsavedChanges && (
                    <>
                      <button
                        onClick={confirmChanges}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-green-50 rounded-lg transition-all duration-200 hover:scale-[1.02] group border border-green-200"
                      >
                        <div className="p-1 bg-green-500/10 rounded-md group-hover:bg-green-500/20 transition-colors">
                          <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                            <span className="text-white text-xs">✓</span>
                          </div>
                        </div>
                        <span className="font-medium text-green-700">تایید تغییرات</span>
                      </button>
                      
                      <button
                        onClick={cancelChanges}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-red-50 rounded-lg transition-all duration-200 hover:scale-[1.02] group border border-red-200"
                      >
                        <div className="p-1 bg-red-500/10 rounded-md group-hover:bg-red-500/20 transition-colors">
                          <div className="w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                            <span className="text-white text-xs">✕</span>
                          </div>
                        </div>
                        <span className="font-medium text-red-700">لغو تغییرات</span>
                      </button>
                      
                      {/* Divider */}
                      <div className="h-px bg-border my-2"></div>
                    </>
                  )}
                  
              <button
                onClick={handleThemeEditorClick}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-background/60 rounded-lg transition-all duration-200 hover:scale-[1.02] group"
                  >
                    <div className="p-1 bg-primary/10 rounded-md group-hover:bg-primary/20 transition-colors">
                      <Palette size={16} className="text-primary" />
                    </div>
                    <span className="font-medium text-black">ویرایش تم</span>
              </button>
                </>
              )}
              
              {/* Divider */}
              <div className="h-px bg-border my-2"></div>
              
              {/* Templates Section - Only show for admin users */}
              {isLoggedIn && (
                <button
                  onClick={handleTemplateClick}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-background/60 rounded-lg transition-all duration-200 hover:scale-[1.02] group"
                >
                  <div className="p-1 bg-green-500/10 rounded-md group-hover:bg-green-500/20 transition-colors">
                    <Layout size={16} className="text-green-600" />
                  </div>
                  <span className="font-medium text-black">قالب‌ها</span>
                </button>
              )}
              
              {/* About Section */}
              <button
                onClick={handleAboutClick}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-background/60 rounded-lg transition-all duration-200 hover:scale-[1.02] group"
              >
                <div className="p-1 bg-blue-500/10 rounded-md group-hover:bg-blue-500/20 transition-colors">
                  <Info size={16} className="text-blue-600" />
                </div>
                <span className="font-medium text-black">درباره ما</span>
              </button>
              
              {/* Divider */}
              <div className="h-px bg-border my-2"></div>
              
              {/* Forget Admin Info Button - Last Item */}
              <button
                onClick={() => {
                  clearSavedCredentials()
                  setShowHamburgerMenu(false)
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-orange-50 rounded-lg transition-all duration-200 hover:scale-[1.02] group"
              >
                <div className="p-1 bg-orange-500/10 rounded-md group-hover:bg-orange-500/20 transition-colors">
                  <Trash2 size={16} className="text-orange-600" />
                </div>
                <span className="font-medium text-orange-600">فراموش کردن اطلاعات مدیر</span>
              </button>
            </div>
          </div>
          </div>,
          document.body
        )}
      </div>

                    {/* Centered Login Modal - Rendered in Portal */}
       {typeof document !== 'undefined' && showLoginModal && createPortal(
         <div 
           className="modal-overlay backdrop-blur-sm z-[999999] flex items-center justify-center p-4" 
           style={{ 
             zIndex: 999999, 
             position: 'fixed',
             background: 'rgba(0, 0, 0, 0.55)',
             backgroundImage: 'linear-gradient(135deg, rgba(56, 56, 56, 0.2) 0%, rgba(240, 240, 240, 0.1) 100%)'
           }}
         >
           <Card 
             className="modal-content w-80 shadow-2xl relative z-[999999] overflow-hidden"
             style={{
               background: 'rgba(255, 255, 255, 0.63)',
               backgroundImage: 'linear-gradient(0deg, rgba(133, 133, 133, 0.12) 0%, rgba(83, 83, 83, 0.12) 100%)',
               WebkitBackdropFilter: 'blur(40px)',
               backdropFilter: 'blur(40px)',
               border: '1px solid rgba(255, 255, 255, 0.25)'
             }}
           >
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowLoginModal(false)}
              className="absolute top-2 right-2 p-1 h-8 w-8 text-foreground/70 hover:text-foreground"
            >
              <X size={16} />
            </Button>
            <CardHeader>
              <CardTitle className="text-center text-lg">ورود ادمین</CardTitle>

            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    نام کاربری
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-4 py-3 border-none outline-none rounded-[15px] bg-[#ccc] shadow-[inset_2px_5px_10px_rgba(0,0,0,0.3)] transition-colors duration-300 text-[#333] focus:bg-white"
                    placeholder="نام کاربری"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    رمز عبور
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 border-none outline-none rounded-[15px] bg-[#ccc] shadow-[inset_2px_5px_10px_rgba(0,0,0,0.3)] transition-colors duration-300 text-[#333] focus:bg-white"
                    placeholder="رمز عبور"
                    required
                  />
                </div>
                
                {/* Remember Me Checkbox */}
                <div 
                  className="checkbox-wrapper" 
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '10px'
                  } as React.CSSProperties}
                >
                  <style dangerouslySetInnerHTML={{
                    __html: `
                      .checkbox-wrapper {
                        --bg: #fff;
                        --brdr: #d1d6ee;
                        --brdr-actv: #000000;
                        --brdr-hovr: #bbc1e1;
                        --dur: calc((var(--size, 2)/2) * 0.6s);
                      }
                      .checkbox-wrapper .checkbox:after {
                        content: "";
                        width: 100%;
                        padding-top: 100%;
                        display: block;
                      }
                      .checkbox-wrapper .checkbox input:hover,
                      .checkbox-wrapper .checkbox input:checked {
                        --newBrdr: calc(var(--size, 1) * 2);
                      }
                      .checkbox-wrapper .checkbox input:hover {
                        --newBrdrClr: var(--brdr-hovr);
                      }
                      .checkbox-wrapper .checkbox input:checked {
                        --newBrdrClr: var(--brdr-actv);
                        transition-delay: calc(var(--dur) /1.3);
                      }
                      .checkbox-wrapper .checkbox input:checked + svg {
                        --dashArray: 16 93;
                        --dashOffset: 109;
                      }
                    `
                  }} />
                  <label className="checkbox" htmlFor="rememberMe" style={{
                    width: 'calc(var(--size, 1) * 20px)',
                    position: 'relative'
                  }}>
                  <input
                    type="checkbox"
                    id="rememberMe"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                      style={{
                        WebkitAppearance: 'none',
                        MozAppearance: 'none',
                        WebkitTapHighlightColor: 'transparent',
                        cursor: 'pointer',
                        backgroundColor: 'var(--bg)',
                        borderRadius: 'calc(var(--size, 1) * 4px)',
                        border: 'calc(var(--newBrdr, var(--size, 1)) * 1px) solid',
                        color: 'var(--newBrdrClr, var(--brdr))',
                        outline: 'none',
                        margin: 0,
                        padding: 0,
                        transition: 'all calc(var(--dur) / 3) linear',
                        position: 'absolute',
                        height: '100%',
                        width: '100%',
                        display: 'block'
                      }}
                    />
                    <svg viewBox="0 0 22 22" style={{
                      fill: 'none',
                      left: 0,
                      pointerEvents: 'none',
                      color: '#34c759',
                      stroke: '#34c759',
                      strokeDasharray: 'var(--dashArray, 93)',
                      strokeDashoffset: 'var(--dashOffset, 94)',
                      strokeLinecap: 'round',
                      strokeLinejoin: 'round',
                      strokeWidth: '2px',
                      top: 0,
                      transition: 'stroke-dasharray var(--dur), stroke-dashoffset var(--dur)',
                      position: 'absolute',
                      height: '100%',
                      width: '100%',
                      display: 'block'
                    }}>
                      <path fill="none" stroke="currentColor" d="M5.5,11.3L9,14.8L20.2,3.3l0,0c-0.5-1-1.5-1.8-2.7-1.8h-13c-1.7,0-3,1.3-3,3v13c0,1.7,1.3,3,3,3h13 c1.7,0,3-1.3,3-3v-13c0-0.4-0.1-0.8-0.3-1.2"/>
                    </svg>
                  </label>
                  <label htmlFor="rememberMe" className="text-sm text-foreground cursor-pointer">
                    به خاطر سپردن
                  </label>
                </div>

                {error && (
                  <p className="text-red-500 text-sm text-center">{error}</p>
                )}
                <Button type="submit" className="w-full">
                  ورود
                </Button>
              </form>
              
            </CardContent>
          </Card>
        </div>,
        document.body
      )}

      {/* Theme Editor */}
      <ThemeEditor 
        isOpen={showThemeEditor} 
        onClose={() => setShowThemeEditor(false)}
        onUpdateCategories={onUpdateCategories}
        onUpdateItems={onUpdateItems}
        onNavbarStyleChange={onNavbarStyleChange}
        onDessertsConfigChange={onDessertsConfigChange}
      />



      {/* Template Selection Modal */}
      {typeof document !== 'undefined' && showTemplateModal && createPortal(
        <div 
          className="modal-overlay backdrop-blur-sm z-[999999] flex items-center justify-center p-4" 
          style={{ 
            zIndex: 999999, 
            position: 'fixed',
            background: 'rgba(0, 0, 0, 0.55)',
            backgroundImage: 'linear-gradient(135deg, rgba(56, 56, 56, 0.2) 0%, rgba(240, 240, 240, 0.1) 100%)'
          }}
          onClick={(e) => {
            // Close modal when clicking on overlay
            if (e.target === e.currentTarget) {
              setShowTemplateModal(false)
            }
          }}
        >
          <Card 
            className={`modal-content w-full shadow-2xl relative z-[999999] overflow-hidden ${
            templates.length === 1 ? 'max-w-md' :
            templates.length === 2 ? 'max-w-2xl' :
            templates.length === 3 ? 'max-w-4xl' :
            'max-w-6xl'
            }`} 
            style={{
              background: 'rgba(255, 255, 255, 0.63)',
              backgroundImage: 'linear-gradient(0deg, rgba(133, 133, 133, 0.12) 0%, rgba(83, 83, 83, 0.12) 100%)',
              WebkitBackdropFilter: 'blur(40px)',
              backdropFilter: 'blur(40px)',
              border: '1px solid rgba(255, 255, 255, 0.25)'
            }}
          >
             <Button
               variant="ghost"
               size="sm"
               onClick={() => setShowTemplateModal(false)}
               className="absolute top-2 left-2 p-1 h-8 w-8 z-10 hover:bg-transparent"
               style={{ color: '#000000' }}
             >
               <X size={16} />
             </Button>
            
            
            <CardHeader className="pb-6">
              <CardTitle className="text-center text-xl text-black">انتخاب قالب</CardTitle>
            </CardHeader>
            <CardContent className="px-6 pb-6 pt-2">
              {/* Template Type Selection */}
              <div className="mb-8">
                <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                  <div className="radio-tile-group" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
                    <style dangerouslySetInnerHTML={{
                      __html: `
                        .radio-tile-group .input-container {
                          position: relative;
                          height: 80px;
                          width: 80px;
                          margin: 0.5rem;
                        }
                        .radio-tile-group .input-container .radio-button {
                          opacity: 0;
                          position: absolute;
                          top: 0;
                          left: 0;
                          height: 100%;
                          width: 100%;
                          margin: 0;
                          cursor: pointer;
                        }
                        .radio-tile-group .input-container .radio-tile {
                          display: flex;
                          flex-direction: column;
                          align-items: center;
                          justify-content: center;
                          width: 100%;
                          height: 100%;
                          border: 2px solid #000000;
                          border-radius: 5px;
                          padding: 1rem;
                          transition: transform 300ms ease;
                        }
                        .radio-tile-group .input-container .icon svg {
                          fill: none !important;
                          stroke: #000000 !important;
                          width: 2rem;
                          height: 2rem;
                        }
                        .radio-tile-group .input-container .radio-tile-label {
                          text-align: center;
                          font-size: 0.75rem;
                          font-weight: 600;
                          text-transform: uppercase;
                          letter-spacing: 1px;
                          color: #000000 !important;
                        }
                        .radio-tile-group .input-container .radio-button:checked + .radio-tile {
                          background-color: #079ad9;
                          border: 2px solid #079ad9;
                          color: white;
                          transform: scale(1.1, 1.1);
                        }
                        .radio-tile-group .input-container .radio-button:checked + .radio-tile .icon svg {
                          fill: none !important;
                          stroke: white !important;
                        }
                        .radio-tile-group .input-container .radio-button:checked + .radio-tile .radio-tile-label {
                          color: white !important;
                          background-color: #079ad9;
                        }
                      `
                    }} />
                    <div className="input-container">
                      <input 
                        type="radio" 
                        id="template-type-default" 
                        name="template-type" 
                        value="default" 
                        className="radio-button" 
                        checked={selectedTemplate === 'default'}
                        onChange={() => onTemplateChange?.('default')}
                      />
                      <label htmlFor="template-type-default" className="radio-tile">
                        <div className="icon">
                          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M3 7V5C3 3.89543 3.89543 3 5 3H19C20.1046 3 21 3.89543 21 5V7M3 7L5 7H19L21 7M3 7V19C3 20.1046 3.89543 21 5 21H19C20.1046 21 21 20.1046 21 19V7M7 11H17M7 15H13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                      </div>
                        <div className="radio-tile-label">پیش فرض</div>
                      </label>
                      </div>
                    <div className="input-container">
                      <input 
                        type="radio" 
                        id="template-type-square" 
                        name="template-type" 
                        value="square" 
                        className="radio-button" 
                        checked={selectedTemplate === 'square'}
                        onChange={() => onTemplateChange?.('square')}
                      />
                      <label htmlFor="template-type-square" className="radio-tile">
                        <div className="icon">
                          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                    </div>
                        <div className="radio-tile-label">مربعی</div>
                      </label>
                      </div>
                  </div>
                </div>
              </div>
              
              <div className="mt-8 flex items-center justify-center gap-4">
                {/* Template Change Confirmation Buttons - Only show when there's a change */}
                {originalTemplate && selectedTemplate !== originalTemplate ? (
                  <>
                    {/* Confirm Button */}
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => {
                        // Confirm template change - save to localStorage
                        confirmChanges()
                        setShowTemplateModal(false)
                        setOriginalTemplate(null) // Clear the original template
                      }}
                      className="px-4"
                      style={{ backgroundColor: '#16a34a', color: '#ffffff' }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#15803d'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#16a34a'}
                    >
                      تأیید تغییرات
                    </Button>
                    
                    {/* Cancel Button */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // Cancel template change - revert to original
                        if (originalTemplate) {
                          onTemplateChange?.(originalTemplate)
                        }
                        cancelChanges() // Revert any other pending changes
                        setShowTemplateModal(false)
                        setOriginalTemplate(null) // Clear the original template
                      }}
                      className="px-4"
                      style={{ 
                        borderColor: '#ef4444', 
                        color: '#dc2626',
                        backgroundColor: 'transparent'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#fef2f2'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      لغو تغییرات
                    </Button>
                  </>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>,
        document.body
      )}

      {/* About Modal */}
      {typeof document !== 'undefined' && showAboutModal && createPortal(
        <div className="modal-overlay bg-black/50 backdrop-blur-sm z-[999999] flex items-center justify-center p-4" style={{ zIndex: 999999, position: 'fixed' }}>
          <Card className="modal-content w-80 bg-card/95 backdrop-blur-md border border-border shadow-2xl relative z-[999999]" style={{ zIndex: 999999 }}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAboutModal(false)}
              className="absolute top-2 right-2 p-1 h-8 w-8 text-foreground/70 hover:text-foreground"
            >
              <X size={16} />
            </Button>
            <CardHeader>
              <CardTitle className="text-center text-lg">درباره ما</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground text-center">
                  منوی دیجیتال رترو
                </p>
                <p className="text-sm text-muted-foreground text-center">
                  نسخه 1.0.0
                </p>
                <Button 
                  onClick={() => setShowAboutModal(false)} 
                  className="w-full"
                >
                  بستن
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>,
        document.body
      )}
    </>
  )
}
