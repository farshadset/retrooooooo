# 🚀 راهنمای Deploy روی Vercel

## مشکل: خطای "خطا در پیکربندی سرور"

اگر بعد از deploy روی Vercel با این خطا مواجه شدی، باید **متغیرهای محیطی** را در Vercel تنظیم کنی.

---

## ✅ راه حل: تنظیم Environment Variables در Vercel

### مرحله 1: ورود به Vercel Dashboard

1. برو به [https://vercel.com](https://vercel.com)
2. وارد حساب کاربری‌ات شو
3. پروژه‌ات را انتخاب کن

### مرحله 2: تنظیم Environment Variables

1. در صفحه پروژه، به بخش **Settings** برو
2. از منوی سمت چپ، **Environment Variables** را انتخاب کن
3. این متغیرها را اضافه کن (یکی یکی):

#### 📋 لیست متغیرهای مورد نیاز:

#### 1️⃣ `NEXT_PUBLIC_SUPABASE_URL`
```
Key: NEXT_PUBLIC_SUPABASE_URL
Value: https://xyhamvsnfsphqxvvksxs.supabase.co
```
**نکته:** این مقدار را از فایل `.env.local` یا `QUICK_START.md` کپی کن.

#### 2️⃣ `NEXT_PUBLIC_SUPABASE_ANON_KEY`
```
Key: NEXT_PUBLIC_SUPABASE_ANON_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh5aGFtdnNuZnNwaHF4dnZrc3hzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE2ODIwODcsImV4cCI6MjA3NzI1ODA4N30.Xb5wk2ORQfcFAqr04lC_NpfMYOGfDkCvMcEGpnWoxSo
```
**نکته:** این مقدار را هم از فایل `.env.local` یا `QUICK_START.md` کپی کن.

#### 3️⃣ `SUPABASE_SERVICE_ROLE_KEY` (مهم‌ترین!)
```
Key: SUPABASE_SERVICE_ROLE_KEY
Value: [service_role_key_که از Supabase Dashboard می‌گیری]
```
**⚠️ نحوه دریافت:**
1. برو به [Supabase Dashboard](https://supabase.com/dashboard)
2. پروژه `retro-api` (یا پروژه‌ات) را انتخاب کن
3. به بخش **Settings** > **API** برو
4. در بخش **Project API keys**، کلید `service_role` را کپی کن
5. **⚠️ امنیت:** این کلید را **هرگز** در کد یا repository عمومی قرار نده!

#### 4️⃣ `NEXT_PUBLIC_STORAGE_TYPE` (اختیاری)
```
Key: NEXT_PUBLIC_STORAGE_TYPE
Value: server
```
**نکته:** برای استفاده از Supabase Storage از `server` استفاده کن.

---

### مرحله 3: انتخاب Environment

برای هر متغیر، باید Environment را انتخاب کنی:
- ✅ **Production** (برای production deployments)
- ✅ **Preview** (برای preview deployments)
- ✅ **Development** (برای development deployments)

**پیشنهاد:** همه را انتخاب کن تا در همه محیط‌ها کار کند.

---

### مرحله 4: Redeploy

بعد از اضافه کردن همه متغیرها:

1. به بخش **Deployments** برو
2. آخرین deployment را پیدا کن
3. روی **•••** (سه نقطه) کلیک کن
4. **Redeploy** را انتخاب کن
5. منتظر بمان تا deployment کامل شود

---

## ✅ بررسی

بعد از redeploy:

1. به سایت deploy شده برو
2. سعی کن لاگین کنی
3. اگر خطای "خطا در پیکربندی سرور" دیدی، این موارد را بررسی کن:
   - ✅ آیا همه متغیرها را اضافه کردی؟
   - ✅ آیا `SUPABASE_SERVICE_ROLE_KEY` درست است؟
   - ✅ آیا بعد از اضافه کردن متغیرها، **Redeploy** کردی؟
   - ✅ آیا Environment (Production/Preview/Development) را برای همه متغیرها انتخاب کردی؟

---

## 🔍 عیب‌یابی

### مشکل: هنوز خطای "خطا در پیکربندی سرور" می‌آید

**راه حل 1: بررسی Logs**
1. در Vercel Dashboard به بخش **Deployments** برو
2. آخرین deployment را باز کن
3. به بخش **Functions** > **Logs** برو
4. خطاهای مربوط به `SUPABASE_SERVICE_ROLE_KEY` یا `NEXT_PUBLIC_SUPABASE_URL` را بررسی کن

**راه حل 2: بررسی Environment Variables**
1. به **Settings** > **Environment Variables** برو
2. بررسی کن که همه متغیرها موجود هستند
3. مطمئن شو که مقادیر درست هستند (بدون فاصله اضافی در ابتدا یا انتها)

**راه حل 3: استفاده از `SUPABASE_SECRET_KEY`**
اگر `SUPABASE_SERVICE_ROLE_KEY` کار نمی‌کند، می‌توانی از `SUPABASE_SECRET_KEY` استفاده کنی (اگر در Supabase Dashboard موجود است).

---

## 📝 نکات امنیتی

⚠️ **مهم:**
- `SUPABASE_SERVICE_ROLE_KEY` را **هرگز** در کد قرار نده
- این کلید به همه جداول دسترسی دارد و باید محرمانه بماند
- فقط در Environment Variables Vercel قرار بده
- این کلید را با کسی به اشتراک نگذار

---

## 🎉 تمام!

بعد از تنظیم همه متغیرها و redeploy، باید بتوانی بدون مشکل لاگین کنی!

اگر هنوز مشکلی داری، لطفاً:
1. Logs Vercel را بررسی کن
2. Console مرورگر را بررسی کن (F12)
3. مطمئن شو که همه متغیرها درست اضافه شده‌اند

