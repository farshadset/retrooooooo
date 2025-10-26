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
  const cleanValue = value.replace(/,/g, '')
  return parseFloat(cleanValue) || 0
}