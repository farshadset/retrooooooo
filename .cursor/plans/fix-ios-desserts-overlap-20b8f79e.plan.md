<!-- 20b8f79e-da54-4f9e-a180-b460735dfbbb b7724d84-12a8-4275-817e-fb265e0bc2d6 -->
# Fix iOS Navigation Bar Overlapping Desserts Section

## Problem Analysis

On iOS, the navigation bar uses `position: fixed` and stays below the RETRO header. However, the `DessertsHorizontal` component appears immediately after the navigation bar and doesn't have proper padding-top to account for the fixed navbar. This causes the navbar to overlap the desserts section title and icon.

The page structure is:

1. Header (RETRO)
2. CategoryNav (fixed on iOS with `top: headerHeight`)
3. **DessertsHorizontal** ← Missing iOS padding
4. Main content-section (has iOS padding)

## Solution

Add iOS-specific CSS class and padding to the `DessertsHorizontal` component wrapper to push it down when on iOS Safari.

## Implementation Steps

### 1. Update CSS in `src/app/globals.css`

Add a new CSS rule after the existing iOS rules (around line 1010) to handle the desserts section:

```css
/* iOS-specific padding for desserts section */
.ios-safari .desserts-horizontal-section {
  padding-top: calc(var(--ios-navbar-height, 0px) + 20px) !important;
  margin-top: 0 !important;
}
```

Also add it inside the `@supports` block (around line 1037):

```css
.ios-safari .desserts-horizontal-section {
  padding-top: calc(var(--ios-navbar-height, 0px) + 20px) !important;
  margin-top: 0 !important;
}
```

### 2. Update DessertsHorizontal component in `src/components/menu/desserts-horizontal.tsx`

Change line 143 from:

```tsx
<section ref={ref} className="py-6 border-b border-gray-200">
```

To:

```tsx
<section ref={ref} className="desserts-horizontal-section py-6 border-b border-gray-200">
```

This adds the `desserts-horizontal-section` class which will be targeted by the iOS-specific CSS.

## Expected Result

- On iOS: The desserts section will have proper top padding to appear below the fixed navbar
- On Android/Desktop: No change in behavior (padding stays as is)
- The "کیک و دسر" title and cake icon will be fully visible below the navigation bar
- Layout matches the expected screenshot provided by the user