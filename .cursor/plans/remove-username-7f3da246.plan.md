<!-- 7f3da246-5eb8-43da-a709-2905caa4c153 603cb751-cdb1-4bf0-bbce-166a7f944329 -->
# Fix Price Box Heights in Horizontal Desserts Menu

## Problem

In the horizontal desserts menu, the two price boxes have different heights:

- **Price after discount box** (green, line 308): Shorter because it only contains the price text
- **Price before discount box** (red, line 311): Taller because it contains the price text + discount percentage badge

This creates a visual misalignment.

## Solution

Add a minimum height to both price boxes to ensure they have the same height regardless of content.

### File to Modify

`src/components/menu/desserts-horizontal.tsx`

### Changes Needed

1. **Line 308** - Add `min-h-[28px] sm:min-h-[32px]` to the green "price after discount" box:
```tsx
<span className="text-xs sm:text-sm font-bold text-green-600 bg-green-100 border border-green-300 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full min-h-[28px] sm:min-h-[32px] flex items-center">
```

2. **Line 311** - Add `min-h-[28px] sm:min-h-[32px]` to the red "price before discount" box:
```tsx
<div className="text-xs sm:text-sm text-red-600 bg-red-100 border border-red-300 px-1 sm:px-1.5 py-0.5 sm:py-1 rounded-full flex items-center gap-0.5 sm:gap-1 overflow-hidden min-h-[28px] sm:min-h-[32px]">
```


This ensures both boxes have the same minimum height, accounting for the discount badge in the red box, so they appear aligned and equal in height.