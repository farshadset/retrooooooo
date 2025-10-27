'use client'

import React, { useEffect, useRef } from 'react'
import { TemplateRenderer } from './template-renderer'
import { MenuItem, Category, TemplateType } from '@/types/menu'
import { cn } from '@/lib/utils'

interface MenuSectionProps {
  category: Category
  items: MenuItem[]
  className?: string
  template?: TemplateType
  isAdmin?: boolean
  onEditItem?: ((item: MenuItem) => void) | null
  categoryDiscounts?: Record<string, { isActive: boolean; percentage: number }>
}

export function MenuSection({ category, items, className, template = 'default', isAdmin = false, onEditItem, categoryDiscounts = {} }: MenuSectionProps) {
  const sectionRef = useRef<HTMLElement>(null)

  if (items.length === 0) return null

  return (
    <section 
      ref={sectionRef}
      id={`category-${category.id}`}
      className={cn("py-6 sm:py-8 animate-fade-in scroll-mt-20 sm:scroll-mt-24", className)}
      data-category={category.id}
      data-section-type="category"
    >
      <div className="container mx-auto px-3 sm:px-4">
        {/* Category Header */}
        <div className="mb-6 sm:mb-8 text-center">
          <h2 className="text-3xl sm:text-2xl md:text-3xl lg:text-3xl font-headline font-semibold text-auto-title">
            {category.name}
          </h2>
        </div>
        
        {/* Menu Items - Vertical stack layout */}
        <div className="flex flex-col space-y-8 sm:space-y-12">
          {items.map((item, index) => (
            <div
              key={item.id}
              className="animate-slide-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <TemplateRenderer 
                item={item} 
                template={template}
                isAdmin={isAdmin}
                onEditItem={onEditItem}
                categoryDiscounts={categoryDiscounts}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
