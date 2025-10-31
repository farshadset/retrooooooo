# راهنمای Setup Supabase برای تست لوکال

## 📋 مراحل Setup

### 1. ایجاد فایل `.env.local`

در ریشه پروژه (هم‌تراز `package.json`) یک فایل `.env.local` بساز و این محتوا را داخلش بذار:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://xyhamvsnfsphqxvvksxs.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh5aGFtdnNuZnNwaHF4dnZrc3hzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE2ODIwODcsImV4cCI6MjA3NzI1ODA4N30.Xb5wk2ORQfcFAqr04lC_NpfMYOGfDkCvMcEGpnWoxSo

# Storage Type: برای تست Supabase از 'server' یا 'hybrid' استفاده کن
NEXT_PUBLIC_STORAGE_TYPE=server

# اگر 'hybrid' انتخاب کردی، در صورت خطا به localStorage برمی‌گردد
NEXT_PUBLIC_STORAGE_PREFIX=retro-cafe-dev
NEXT_PUBLIC_FALLBACK_TO_BROWSER=true
```

### 2. اجرای Migration در Production Schema

قبل از تست، باید migration را در schema `public` اجرا کنی:

**از طریق Supabase Dashboard:**
1. برو به [Supabase Dashboard](https://supabase.com/dashboard)
2. پروژه `retro-api` را باز کن
3. SQL Editor را باز کن
4. محتوای فایل `supabase-migration-production.sql` را کپی/پیست کن
5. اجرا کن

**یا از طریق MCP (Cursor):**
از من بگو تا migration را برایت اجرا کنم!

### 3. اجرای سرور توسعه

```bash
npm run dev
```

سایت روی `http://localhost:3000` اجرا می‌شه.

---

## 🧪 تست کردن

### تست 1: بررسی اتصال

بعد از اجرای سرور:
1. به پنل مدیریت برو (لاگین کن)
2. یک تغییر کوچک بده (مثلاً نام یک آیتم را تغییر بده)
3. روی "ذخیره" کلیک کن
4. Console مرورگر را باز کن (F12) و بررسی کن که خطایی نیست

### تست 2: بررسی Supabase

**از طریق Supabase Dashboard:**
1. برو به Table Editor
2. جدول `settings` را باز کن
3. باید یک رکورد با `key = 'menu_data'` ببینی
4. رکورد را باز کن و `value` را بررسی کن - باید داده‌های منو باشه

**از طریق SQL:**
```sql
SELECT 
  key,
  updated_at,
  jsonb_pretty(value) as menu_data
FROM public.settings 
WHERE key = 'menu_data';
```

### تست 3: بررسی Audit Logs

```sql
SELECT 
  table_name,
  operation,
  changed_at,
  meta
FROM public.audit_logs 
WHERE table_name = 'settings'
ORDER BY changed_at DESC 
LIMIT 5;
```

---

## 🔍 عیب‌یابی

### مشکل: خطای "Supabase URL not configured"

**راه حل:**
- بررسی کن که فایل `.env.local` درست ساخته شده
- بعد از ساخت `.env.local`، سرور را restart کن
- بررسی کن که متغیرهای محیطی با `NEXT_PUBLIC_` شروع می‌شوند

### مشکل: خطای "relation does not exist"

**راه حل:**
- Migration را در production اجرا نکردی
- از فایل `supabase-migration-production.sql` استفاده کن

### مشکل: خطای "permission denied"

**راه حل:**
- RLS policies را بررسی کن
- ممکنه نیاز باشه policies را برای استفاده بدون auth تنظیم کنی (فقط برای تست!)

### مشکل: داده‌ها ذخیره نمی‌شوند

**راه حل:**
1. Console مرورگر را بررسی کن
2. Network tab را باز کن و ببین که درخواست به Supabase ارسال می‌شه
3. از `storageConfig.type` مطمئن شو که 'server' یا 'hybrid' است

---

## 🔄 حالت‌های مختلف Storage

### حالت Browser (پیش‌فرض)
```bash
NEXT_PUBLIC_STORAGE_TYPE=browser
```
- فقط localStorage استفاده می‌شه
- برای تست Supabase استفاده نکن

### حالت Server
```bash
NEXT_PUBLIC_STORAGE_TYPE=server
```
- فقط Supabase استفاده می‌شه
- اگر خطا بده، fallback نمی‌کنه

### حالت Hybrid (پیشنهادی برای تست)
```bash
NEXT_PUBLIC_STORAGE_TYPE=hybrid
```
- اول سعی می‌کنه در Supabase ذخیره کنه
- اگر خطا بده، به localStorage برمی‌گرده
- برای تست عالی است!

---

## 📊 بررسی وضعیت

یک کامپوننت debug می‌تونی اضافه کنی که وضعیت storage را نشان بده:

```typescript
const status = await storageService.getStatus()
console.log('Storage status:', status)
```

---

## ✅ Checklist

- [ ] `.env.local` ساخته شده و پر شده
- [ ] Migration در production اجرا شده
- [ ] سرور با `npm run dev` اجرا شده
- [ ] به پنل مدیریت لاگین کردی
- [ ] یک تغییر داده و ذخیره کردی
- [ ] در Supabase Dashboard بررسی کردی که داده ذخیره شده

---

## 🎉 تبریک!

اگر همه چیز درست کار کرد، حالا می‌تونی:
- داده‌ها را در Supabase ببینی
- Audit logs را بررسی کنی
- از localStorage به Supabase migrate کنی

---

**نیاز به کمک داری؟** فقط بگو!

