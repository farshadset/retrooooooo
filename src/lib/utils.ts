import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Format number with commas for display
export function formatNumberWithCommas(value: number | string): string {
  const numValue = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(numValue)) return ''
  return numValue.toLocaleString('en-US')
}

// Parse comma-formatted number back to numeric value
export function parseCommaFormattedNumber(value: string): number {
  // First convert Persian digits to English
  const englishValue = convertPersianToEnglish(value)
  const cleanValue = englishValue.replace(/,/g, '')
  return parseFloat(cleanValue) || 0
}

// Convert Persian/Farsi digits to English digits
export function convertPersianToEnglish(value: string): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
  const englishDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
  
  let result = value
  for (let i = 0; i < persianDigits.length; i++) {
    result = result.replace(new RegExp(persianDigits[i], 'g'), englishDigits[i])
  }
  
  return result
}