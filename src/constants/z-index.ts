/**
 * سیستم مدیریت z-index برای پاپ‌آپ‌ها و مودال‌ها
 * 
 * این فایل z-index های تمام لایه‌ها را مدیریت می‌کند تا از تداخل جلوگیری شود
 * 
 * سلسله مراتب:
 * 1. صفحه اصلی: z-index پایه (0-20)
 * 2. Admin Panel: پاپ‌آپ اصلی ادمین (30)
 * 3. Theme Editor: پاپ‌آپ اصلی (50)
 * 4. پاپ‌آپ‌های درونی Theme Editor: (60)
 * 5. ItemManagement: (70)
 * 6. پاپ‌آپ‌های درونی ItemManagement: (80)
 * 7. پاپ‌آپ‌های فوری/تأییدیه: (90)
 */

export const Z_INDEX = {
  // صفحه اصلی
  BASE: 0,
  NAVBAR: 10,
  SIDEBAR: 20,
  
  // پاپ‌آپ اصلی Admin Panel
  ADMIN_PANEL: 30,
  
  // پاپ‌آپ اصلی Theme Editor
  THEME_EDITOR: 50,
  
  // پاپ‌آپ‌های درونی Theme Editor (افزودن دسته، ویرایش آیتم و غیره)
  THEME_EDITOR_NESTED: 60,
  
  // ItemManagement (پاپ‌آپ مدیریت منو که از Theme Editor باز می‌شود)
  ITEM_MANAGEMENT: 70,
  
  // پاپ‌آپ‌های درونی ItemManagement (افزودن بخش جدید، افزودن آیتم جدید، ویرایش آیتم و غیره)
  ITEM_MANAGEMENT_NESTED: 80,
  
  // پاپ‌آپ‌های فوری و تأییدیه (بالاتر از همه)
  CONFIRMATION: 90,
  TOAST: 100,
} as const

/**
 * تبدیل z-index به کلاس Tailwind
 */
export function getZIndexClass(level: keyof typeof Z_INDEX): string {
  const value = Z_INDEX[level]
  return `z-[${value}]`
}

/**
 * دریافت مقدار inline style برای z-index
 */
export function getZIndexStyle(level: keyof typeof Z_INDEX): { zIndex: number } {
  return { zIndex: Z_INDEX[level] }
}

