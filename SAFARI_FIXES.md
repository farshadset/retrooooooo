# راه‌حل‌های دائمی برای مشکلات Safari/iOS

این فایل شامل راه‌حل‌های دائمی برای مشکلات Safari/iOS است که باید همیشه رعایت شوند.

## مشکلات اصلی Safari/iOS

### 1. localStorage Blocking
**مشکل:** Safari (خصوصاً iOS) می‌تواند localStorage را block کند یا دسترسی به آن کند باشد.

**راه‌حل:**
- همیشه از `safari-safe-storage.ts` استفاده کنید
- هرگز localStorage را به صورت synchronous استفاده نکنید
- همیشه timeout داشته باشید (50ms برای localStorage)

```typescript
// ❌ بد - blocking
const data = localStorage.getItem('key')
const parsed = JSON.parse(data)

// ✅ خوب - non-blocking
const { safeGetJson } = await import('@/lib/safari-safe-storage')
const parsed = await safeGetJson('key', fallback, 50)
```

### 2. Script Blocking
**مشکل:** Scripts در `<head>` می‌توانند rendering را block کنند.

**راه‌حل:**
- همیشه از `async` یا `defer` استفاده کنید
- از `requestIdleCallback` برای non-critical code استفاده کنید
- از inline scripts بزرگ خودداری کنید

```typescript
// ❌ بد - blocking
<script dangerouslySetInnerHTML={{ __html: 'heavy code' }} />

// ✅ خوب - non-blocking
<script async dangerouslySetInnerHTML={{ __html: 'light code' }} />
```

### 3. Heavy Imports
**مشکل:** Import کردن کتابخانه‌های بزرگ (مثل Three.js) می‌تواند blocking باشد.

**راه‌حل:**
- از dynamic import استفاده کنید
- از lazy loading استفاده کنید
- از Suspense برای fallback استفاده کنید

```typescript
// ❌ بد - blocking
import * as THREE from 'three'

// ✅ خوب - non-blocking
const THREE = await import('three')
```

### 4. Synchronous Operations
**مشکل:** هر operation synchronous می‌تواند rendering را block کند.

**راه‌حل:**
- از `setTimeout(0)` یا `requestAnimationFrame` استفاده کنید
- از `requestIdleCallback` برای non-critical operations استفاده کنید
- از async/await برای همه I/O operations استفاده کنید

```typescript
// ❌ بد - blocking
localStorage.setItem('key', value)
applyTheme()

// ✅ خوب - non-blocking
setTimeout(() => {
  localStorage.setItem('key', value)
  applyTheme()
}, 0)
```

### 5. Hydration Mismatch
**مشکل:** تفاوت بین server-side و client-side rendering می‌تواند باعث crash شود.

**راه‌حل:**
- از `suppressHydrationWarning` استفاده کنید
- از inline styles به جای conditional classes استفاده کنید
- از `useEffect` برای client-only code استفاده کنید

```typescript
// ❌ بد - hydration mismatch
<div className={isClient ? 'client-class' : 'server-class'} />

// ✅ خوب - no mismatch
<div suppressHydrationWarning style={isClient ? clientStyle : serverStyle} />
```

## Best Practices

### 1. همیشه Timeout داشته باشید
```typescript
const timeout = setTimeout(() => {
  // Fallback logic
}, 3000)
```

### 2. همیشه Error Handling داشته باشید
```typescript
try {
  // Operation
} catch (error) {
  // Silent fail or fallback
  console.warn('Operation failed:', error)
}
```

### 3. همیشه Fallback داشته باشید
```typescript
const data = await loadData().catch(() => defaultData)
```

### 4. از requestIdleCallback استفاده کنید
```typescript
if (typeof requestIdleCallback !== 'undefined') {
  requestIdleCallback(callback, { timeout: 100 })
} else {
  setTimeout(callback, 0)
}
```

### 5. از async/await برای همه I/O استفاده کنید
```typescript
// ❌ بد
const data = localStorage.getItem('key')

// ✅ خوب
const data = await safeGetItem('key', 50)
```

## Checklist برای هر تغییر جدید

- [ ] آیا از localStorage استفاده می‌کنید؟ → از `safari-safe-storage` استفاده کنید
- [ ] آیا script در `<head>` دارید؟ → از `async` استفاده کنید
- [ ] آیا import سنگین دارید؟ → از dynamic import استفاده کنید
- [ ] آیا operation synchronous دارید؟ → از `setTimeout(0)` استفاده کنید
- [ ] آیا hydration mismatch ممکن است؟ → از `suppressHydrationWarning` استفاده کنید
- [ ] آیا timeout دارید؟ → همیشه timeout داشته باشید
- [ ] آیا error handling دارید؟ → همیشه try-catch داشته باشید
- [ ] آیا fallback دارید؟ → همیشه fallback داشته باشید

## فایل‌های کلیدی

- `src/lib/safari-safe-storage.ts` - Utilities برای localStorage safe
- `src/components/theme/ThemeInitializer.tsx` - Theme initialization (async)
- `src/contexts/ThemeContext.tsx` - Theme management (async)
- `src/contexts/MenuDataContext.tsx` - Menu data loading (async)
- `src/lib/storage-service.ts` - Storage service (async)

## تست در Safari

همیشه در Safari تست کنید:
1. Safari Desktop (macOS)
2. Safari Mobile (iOS)
3. Safari Private Mode
4. Safari با slow network

## منابع

- [Safari Web Content Guide](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/)
- [iOS Safari Limitations](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)
- [localStorage Best Practices](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)




