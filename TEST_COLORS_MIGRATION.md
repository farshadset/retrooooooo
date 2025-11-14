# راهنمای تست: ذخیره رنگ‌ها در Supabase

## ✅ کارهایی که انجام شد

1. ✅ `supabase-theme-service.ts` ایجاد شد - برای ذخیره/بارگذاری theme از Supabase
2. ✅ `ThemeContext` به‌روزرسانی شد - حالا theme را در Supabase هم ذخیره می‌کند
3. ✅ Migration script اضافه شد - برای انتقال داده‌های localStorage به Supabase

---

## 🧪 مرحله 1: تست ذخیره رنگ‌ها

### 1. اجرای سرور
سرور باید در حال اجرا باشد (همان‌طور که هست).

### 2. باز کردن سایت
برو به `http://localhost:3001` (یا 3000)

### 3. لاگین
- Username: `retro`
- Password: `dunya`

### 4. باز کردن ویرایشگر تم
- روی منوی همبرگر کلیک کن
- "ویرایشگر تم" را انتخاب کن

### 5. تغییر رنگ
- بخش "رنگ‌ها" را باز کن
- رنگ پس‌زمینه یا رنگ اصلی را تغییر بده
- روی دکمه "ذخیره و اعمال" کلیک کن

### 6. بررسی Console
Console مرورگر را باز کن (F12) و بررسی کن که این پیام را ببینی:
```
✅ Theme saved to Supabase successfully
```

### 7. بررسی Supabase
1. برو به [Supabase Dashboard](https://supabase.com/dashboard)
2. پروژه `retro-api` را باز کن
3. Table Editor > `settings` را باز کن
4. باید یک رکورد با `key = 'theme_data'` ببینی
5. رکورد را باز کن و `value` را بررسی کن - باید theme کامل با رنگ‌های جدید باشد

### بررسی با SQL:
```sql
SELECT 
  key,
  updated_at,
  jsonb_pretty(value->'colors') as theme_colors
FROM public.settings 
WHERE key = 'theme_data';
```

---

## 📤 مرحله 2: Migration داده‌های موجود

اگر قبلاً theme یا menu data در localStorage داری، می‌توانی آن‌ها را به Supabase منتقل کنی.

### روش 1: از Console مرورگر

1. Console مرورگر را باز کن (F12)
2. این کد را بنویس:

```javascript
// Import migration functions
import { migrateThemeToSupabase, checkLocalStorageData } from '@/lib/migrate-local-to-supabase'

// بررسی داده‌های موجود
const check = checkLocalStorageData()
console.log('LocalStorage data check:', check)

// انتقال theme
if (check.hasTheme) {
  const result = await migrateThemeToSupabase()
  console.log('Migration result:', result)
}
```

### روش 2: ایجاد یک صفحه Migration (اختیاری)

اگر می‌خواهی یک UI برای migration داشته باشی، می‌توانم یک کامپوننت migration بسازم.

---

## 🔍 بررسی تغییرات

### 1. بررسی localStorage
اگر هنوز theme در localStorage هست:
- Console: `localStorage.getItem('retro-theme')`
- این باید theme کامل را نشان دهد

### 2. بررسی Supabase
- باید theme در `settings` table با key `theme_data` باشد
- هر بار که رنگ را تغییر دهی و ذخیره کنی، باید `updated_at` به‌روز شود

### 3. بررسی Audit Logs
```sql
SELECT 
  table_name,
  operation,
  changed_at,
  meta
FROM public.audit_logs 
WHERE table_name = 'settings'
AND record_id IN (
  SELECT id FROM public.settings WHERE key = 'theme_data'
)
ORDER BY changed_at DESC;
```

---

## ✅ چک‌لیست تست

- [ ] رنگ پس‌زمینه را تغییر دادم
- [ ] رنگ اصلی را تغییر دادم
- [ ] روی "ذخیره و اعمال" کلیک کردم
- [ ] Console نشان داد "✅ Theme saved to Supabase successfully"
- [ ] در Supabase Dashboard رکورد `theme_data` را دیدم
- [ ] رنگ‌های جدید در `value->colors` ذخیره شده بودند
- [ ] صفحه را refresh کردم و رنگ‌ها همچنان اعمال شده بودند

---

## 🐛 عیب‌یابی

### مشکل: Console نشان می‌دهد "⚠️ Supabase save failed"

**راه حل:**
1. بررسی کن که `.env.local` درست ساخته شده
2. بررسی کن که `NEXT_PUBLIC_SUPABASE_URL` و `NEXT_PUBLIC_SUPABASE_ANON_KEY` تنظیم شده‌اند
3. سرور را restart کن
4. Console را برای خطاهای دقیق‌تر بررسی کن

### مشکل: رکورد در Supabase ساخته نمی‌شود

**راه حل:**
1. RLS policies را بررسی کن:
```sql
SELECT * FROM pg_policies WHERE tablename = 'settings';
```
2. اگر policies سخت هستند، می‌توانی موقتاً آن‌ها را برای تست تغییر دهی

### مشکل: رنگ‌ها ذخیره می‌شوند اما بعد از refresh از بین می‌روند

**راه حل:**
1. بررسی کن که `loadTheme` در ThemeContext درست کار می‌کند
2. Console را برای پیام‌های "✅ Theme loaded from Supabase" بررسی کن
3. اگر localStorage اول لود می‌شود، شاید Supabase خالی باشد

---

## 📝 مراحل بعدی

بعد از اینکه مطمئن شدی رنگ‌ها درست ذخیره می‌شوند:

1. **سربرگ** - اضافه کردن ذخیره header config
2. **مدیریت منو عمودی و navbar** - ذخیره navbar settings
3. **مدیریت منو افقی** - ذخیره horizontal menu settings

---

**همه چیز آماده است! حالا تست کن** 🚀














