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

// Convert HSL string (format: "H S% L%") to HEX color
export function hslToHex(hsl: string): string {
  // Parse HSL string like "0 68% 42%" or "45 56% 88%"
  const match = hsl.match(/(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%/)
  if (!match) {
    // Fallback to default orange color if parsing fails
    return '#F97316'
  }
  
  const h = parseFloat(match[1])
  const s = parseFloat(match[2]) / 100
  const l = parseFloat(match[3]) / 100
  
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase()
}