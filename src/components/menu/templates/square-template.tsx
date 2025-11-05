'use client'

import React, { useState, useRef } from 'react'
import Image from 'next/image'
import { createPortal } from 'react-dom'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MenuItem } from '@/types/menu'
import { cn } from '@/lib/utils'
import { useSelectedCard } from '@/contexts/SelectedCardContext'
import { Edit3, X } from 'lucide-react'

interface CategoryDiscount {
  isActive: boolean
  percentage: number
}

interface SquareTemplateProps {
  item: MenuItem
  className?: string
  isAdmin?: boolean
  onEditItem?: ((item: MenuItem) => void) | null
  categoryDiscounts?: Record<string, CategoryDiscount>
}

export function SquareTemplate({ item, className, isAdmin = false, onEditItem, categoryDiscounts = {} }: SquareTemplateProps) {
  const { selectedCardId, setSelectedCardId } = useSelectedCard()
  const [showEditModal, setShowEditModal] = useState(false)
  const [editTitle, setEditTitle] = useState(item.title)
  const [editDescription, setEditDescription] = useState(item.description)
  const [editSupplementaryText, setEditSupplementaryText] = useState(item.supplementaryText || '')
  const [editImage, setEditImage] = useState(item.image)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageError, setImageError] = useState('')
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Update editImage when item.image changes (for external updates)
  React.useEffect(() => {
    if (!showEditModal) {
      setEditImage(item.image)
      setImagePreview(null)
    }
  }, [item.image, showEditModal])

  const handleEditClick = () => {
    setEditTitle(item.title)
    setEditDescription(item.description)
    setEditSupplementaryText(item.supplementaryText || '')
    setEditImage(item.image)
    setImagePreview(null)
    setImageError('')
    setShowEditModal(true)
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setImageError('حجم فایل نباید بیشتر از ۵ مگابایت باشد')
        return
      }

      // Check file type
      if (!file.type.startsWith('image/')) {
        setImageError('لطفاً فقط فایل تصویری انتخاب کنید')
        return
      }

      setImageError('')
      const reader = new FileReader()
      reader.onload = (e) => {
        const result = e.target?.result as string
        setImagePreview(result)
        setEditImage(result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSave = () => {
    if (!editTitle.trim()) {
      alert('نام آیتم نمی‌تواند خالی باشد')
      return
    }

    const updatedItem: MenuItem = {
      ...item,
      title: editTitle.trim(),
      description: editDescription.trim(),
      supplementaryText: editSupplementaryText,
      image: imagePreview || editImage
    }

    
    if (onEditItem) {
      onEditItem(updatedItem)
    }
    
    setShowEditModal(false)
  }

  const handleCancel = () => {
    setShowEditModal(false)
    setEditTitle(item.title)
    setEditDescription(item.description)
    setEditSupplementaryText(item.supplementaryText || '')
    setEditImage(item.image)
    setImagePreview(null)
    setImageError('')
  }

  // Check if there are any changes
  const hasChanges = () => {
    return (
      editTitle !== item.title ||
      editDescription !== item.description ||
      editSupplementaryText !== (item.supplementaryText || '') ||
      editImage !== item.image ||
      imagePreview !== null
    )
  }

  // Handle card selection
  const handleCardClick = () => {
    // If this card is already selected, deselect it
    if (selectedCardId === item.id.toString()) {
      setSelectedCardId(null)
    } else {
      // Otherwise, select this card (this will automatically deselect the previous one)
      setSelectedCardId(item.id.toString())
    }
  }

  return (
    <>
      <div 
        data-item-id={item.id}
        className={cn(
          "group relative text-center p-2 sm:p-3 md:p-4 w-full max-w-[180px] sm:max-w-[200px] mx-auto cursor-pointer",
          selectedCardId === item.id.toString() && "menu-card-selected",
          className
        )}
        onClick={handleCardClick}
      >
        {/* Edit Button - Only visible when admin is logged in */}
        {isAdmin && onEditItem && (
          <div className="absolute top-1 sm:top-2 right-1 sm:right-2 z-50">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleEditClick}
              className="p-1.5 sm:p-2 bg-red-500 hover:bg-red-600 text-white border border-white shadow-lg rounded-full cursor-pointer"
              title="ویرایش آیتم"
            >
              <Edit3 size={12} className="text-white sm:w-3.5 sm:h-3.5" />
            </Button>
          </div>
        )}

        <div className="relative z-10">
          {/* Square Image - Mobile responsive */}
          <div className="w-32 h-32 sm:w-36 sm:h-36 md:w-40 md:h-40 mx-auto mb-3 sm:mb-4 overflow-hidden rounded-lg">
            <Image
              src={imagePreview || item.image}
              alt={item.title}
              width={160}
              height={160}
              className="object-cover w-full h-full"
              sizes="(max-width: 640px) 128px, (max-width: 768px) 144px, 160px"
              priority={item.id === 1}
            />
          </div>
          
          {/* Title - Mobile responsive */}
          <h3 className="menu-item-title text-sm sm:text-base md:text-lg font-bold mb-2 leading-tight font-headline line-clamp-2 text-center" style={{ color: 'hsl(var(--item-title-color))' }}>
            {item.title}
          </h3>
          
          {/* Price - Mobile responsive */}
          <div className="mt-auto text-center">
            {(() => {
              // Check for individual discount first
              if (item.hasIndividualDiscount && item.discountedPrice) {
                return (
                  <div className="flex flex-col items-center gap-1">
                      {/* Supplementary Text */}
                      {item.supplementaryText && (
                        <div className="text-sm font-bold mb-1 text-center font-headline" style={{ color: 'hsl(var(--item-supplementary-text-color))' }}>
                          {item.supplementaryText}
                        </div>
                      )}
                    {/* Discounted Price - Green Box - On Top */}
                    <span className="text-xs sm:text-sm font-bold text-green-600 bg-green-100 border border-green-300 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full min-h-[28px] sm:min-h-[32px] flex items-center">
                      {Math.round(item.discountedPrice).toLocaleString('en-US').replace(/,/g, '.')} تومان
                    </span>
                    
                    {/* Original Price with Discount Percentage inside - Below the green box */}
                    <div className="text-xs sm:text-sm text-red-600 bg-red-100 border border-red-300 px-1 sm:px-1.5 py-0.5 sm:py-1 rounded-full flex items-center gap-0.5 sm:gap-1 overflow-hidden min-h-[28px] sm:min-h-[32px]">
                      {/* Price part with strike-through */}
                      <span className="line-through">
                        {item.price.toLocaleString('en-US').replace(/,/g, '.')}
                      </span>
                      {/* Discount Percentage Badge inside price box */}
                      {(() => {
                        const originalPrice = Number(item.price) || 0
                        const discountedPrice = Number(item.discountedPrice) || 0
                        if (originalPrice > 0 && discountedPrice > 0) {
                          const discountPercentage = Math.round(((originalPrice - discountedPrice) / originalPrice) * 100)
                          if (discountPercentage > 0) {
                            return (
                              <div className="flex items-center">
                                <div className="w-0.5 sm:w-1 h-3 sm:h-4 bg-red-100"></div>
                                <span className="text-[10px] sm:text-xs font-bold text-white px-0.5 sm:px-1 py-0.5 sm:py-1 rounded-full" style={{ backgroundColor: '#D32F2F', color: '#FFFFFF' }}>
                                  {discountPercentage}%
                                </span>
                              </div>
                            )
                          }
                        }
                        return null
                      })()}
                    </div>
                  </div>
                )
              }
              
              // Check for category discount
              const categoryDiscount = categoryDiscounts[item.category]
              if (categoryDiscount?.isActive) {
                const originalPrice = Number(item.price) || 0
                const discountPercentage = Number(categoryDiscount.percentage) || 0
                
                // Validate inputs
                if (originalPrice > 0 && discountPercentage > 0 && discountPercentage < 100) {
                  // Calculate discounted price: originalPrice - (discountPercentage * originalPrice / 100)
                  const discountedPrice = originalPrice - (discountPercentage * originalPrice / 100)
                  
                  // Final validation
                  if (!isNaN(discountedPrice) && discountedPrice > 0) {
                    return (
                      <div className="flex flex-col items-center gap-1">
                        {/* Supplementary Text */}
                        {item.supplementaryText && (
                          <div className="text-sm font-bold text-auto-text mb-1 text-center font-headline">
                            {item.supplementaryText}
                          </div>
                        )}
                        {/* Category Discounted Price - Green Box - On Top */}
                        <span className="text-xs sm:text-sm font-bold text-green-600 bg-green-100 border border-green-300 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full min-h-[28px] sm:min-h-[32px] flex items-center">
                          {Math.round(discountedPrice).toLocaleString('en-US').replace(/,/g, '.')} تومان
                        </span>
                        
                        {/* Original Price with Discount Percentage inside - Below the green box */}
                        <div className="text-xs sm:text-sm text-red-600 bg-red-100 border border-red-300 px-1 sm:px-1.5 py-0.5 sm:py-1 rounded-full flex items-center gap-0.5 sm:gap-1 overflow-hidden min-h-[28px] sm:min-h-[32px]">
                          {/* Price part with strike-through */}
                          <span className="line-through">
                            {item.price.toLocaleString('en-US').replace(/,/g, '.')}
                          </span>
                          {/* Discount Percentage Badge inside price box */}
                          <div className="flex items-center">
                            <div className="w-0.5 sm:w-1 h-3 sm:h-4 bg-red-100"></div>
                            <span className="text-[10px] sm:text-xs font-bold text-white px-0.5 sm:px-1 py-0.5 sm:py-1 rounded-full" style={{ backgroundColor: '#D32F2F', color: '#FFFFFF' }}>
                              {discountPercentage}%
                            </span>
                          </div>
                        </div>
                      </div>
                    )
                  }
                }
              }
              
              // Default price display
              return (
                <div className="flex flex-col items-center gap-1">
                  {/* Supplementary Text */}
                  {item.supplementaryText && (
                    <div className="text-xs mb-1" style={{ color: 'hsl(var(--item-supplementary-text-color))' }}>
                      {item.supplementaryText}
                    </div>
                  )}
                  <span className={`text-xs sm:text-sm md:text-base font-bold px-2 sm:px-3 py-1 rounded-full ${
                    item.category === 'desserts' 
                      ? 'text-green-600 bg-green-100 border border-green-300' 
                      : 'text-blue-600 bg-blue-100'
                  }`}>
                    {item.price.toLocaleString('en-US').replace(/,/g, '.')} تومان
                  </span>
                </div>
              )
            })()}
          </div>
        </div>
      </div>

      {/* Edit Modal Popup - Rendered in Portal */}
      {typeof document !== 'undefined' && showEditModal && createPortal(
        <div 
          className="modal-overlay bg-black/50 backdrop-blur-sm z-[999999] flex items-center justify-center p-4"
          style={{ 
            position: 'fixed', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            zIndex: 999999 
          }}
          onClick={handleCancel}
        >
          <Card className="modal-content w-[600px] max-h-[90vh] overflow-y-auto bg-card/95 backdrop-blur-md border border-border shadow-2xl relative z-[999999]" style={{ zIndex: 999999 }}>
            {/* Close Button - Top Right */}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancel}
              className="absolute top-3 right-3 p-1 h-8 w-8 text-auto-text/70 hover:text-auto-text hover:bg-background/50 rounded-full"
            >
              <X size={16} />
            </Button>

            {/* Modal Header */}
            <div className="pt-6 pb-4 px-6 border-b border-border">
              <h3 className="text-xl font-bold text-auto-text text-center">ویرایش آیتم منو</h3>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4">
              {/* Image Section */}
              <div>
                <label className="block text-sm font-medium text-auto-text mb-2">
                  تصویر آیتم
                </label>
                <div className="space-y-3">
                  {/* Current Image Preview */}
                  <div className="relative w-32 h-32 mx-auto border border-border rounded-lg overflow-hidden">
                    <Image
                      src={imagePreview || editImage}
                      alt="Preview"
                      fill
                      className="object-cover"
                      sizes="128px"
                    />
                  </div>
                  
                  {/* Image Upload */}
                  <div className="text-center">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      id={`image-upload-${item.id}`}
                    />
                    <label
                      htmlFor={`image-upload-${item.id}`}
                      className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-lg cursor-pointer hover:bg-primary/90"
                    >
                      تغییر تصویر
                    </label>
                  </div>

                  {imageError && (
                    <p className="text-sm text-red-500 text-center">{imageError}</p>
                  )}
                </div>
              </div>

              {/* Title Section */}
              <div>
                <label className="block text-sm font-medium text-auto-text mb-2">
                  نام آیتم
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-auto-text focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                />
              </div>

              {/* Supplementary Text Section */}
              <div>
                <label className="block text-sm font-medium text-auto-text mb-2">
                  توضیحات تکمیلی
                  <span className="text-xs text-auto-description mr-2">(متن نمایشی بالای قیمت - مثل "تک"، "دوبل")</span>
                </label>
                <input
                  type="text"
                  value={editSupplementaryText}
                  onChange={(e) => setEditSupplementaryText(e.target.value)}
                  placeholder="مثال: تک، دوبل، ویژه، ..."
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-auto-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              
              {/* Description Section */}
              <div>
                <label className="block text-sm font-medium text-auto-text mb-2">
                  توضیحات
                </label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-auto-text focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  required
                />
              </div>

              {/* Action Buttons - Only show if there are changes */}
              {hasChanges() && (
                <div className="flex gap-3 pt-2">
                  <Button onClick={handleSave} className="flex-1">
                    ذخیره تغییرات
                  </Button>
                  <Button variant="outline" onClick={handleCancel} className="flex-1">
                    لغو
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </div>,
        document.body
      )}
    </>
  )
}
