# 🚀 راهنمای سریع: تست Supabase در لوکال

## مرحله 1: ساخت فایل `.env.local`

در ریشه پروژه (هم‌تراز `package.json`) یک فایل `.env.local` بساز:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xyhamvsnfsphqxvvksxs.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh5aGFtdnNuZnNwaHF4dnZrc3hzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE2ODIwODcsImV4cCI6MjA3NzI1ODA4N30.Xb5wk2ORQfcFAqr04lC_NpfMYOGfDkCvMcEGpnWoxSo
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
# یا می‌توانی از secret key استفاده کنی:
# SUPABASE_SECRET_KEY=your_secret_key_here
NEXT_PUBLIC_STORAGE_TYPE=hybrid
```

⚠️ **نکته مهم:** برای دریافت `SUPABASE_SERVICE_ROLE_KEY`:
1. برو به [Supabase Dashboard](https://supabase.com/dashboard)
2. پروژه `retro-api` را انتخاب کن
3. به بخش **Settings** > **API** برو
4. در بخش **Project API keys**، `service_role` key را کپی کن (یا یک `secret key` بساز)
5. آن را در `.env.local` به عنوان `SUPABASE_SERVICE_ROLE_KEY` اضافه کن

## مرحله 2: اجرای سرور

```bash
npm run dev
```

## مرحله 3: تست کردن

1. برو به `http://localhost:3000`
2. لاگین کن (retro / dunya)
3. یک تغییر بده و ذخیره کن
4. در Supabase Dashboard > Table Editor > settings بررسی کن

## ✅ جدول `settings` آماده است!

Migration اجرا شده و RLS policies برای تست تنظیم شده‌اند.

---

برای اطلاعات بیشتر، فایل `SETUP_SUPABASE_LOCAL.md` را ببین.

