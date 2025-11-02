# ⚠️ اضافه کردن SUPABASE_SERVICE_ROLE_KEY

Environment Variables زیر اضافه شده‌اند:
- ✅ `NEXT_PUBLIC_SUPABASE_URL`
- ✅ `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- ✅ `NEXT_PUBLIC_STORAGE_TYPE`

**اما `SUPABASE_SERVICE_ROLE_KEY` باید به صورت دستی اضافه شود.**

## 🔐 نحوه اضافه کردن SUPABASE_SERVICE_ROLE_KEY

### روش 1: از طریق Vercel Dashboard

1. برو به [Vercel Dashboard](https://vercel.com/dashboard)
2. پروژه `retro` را انتخاب کن
3. به **Settings** > **Environment Variables** برو
4. روی **Add New** کلیک کن
5. این مقادیر را وارد کن:
   - **Key**: `SUPABASE_SERVICE_ROLE_KEY`
   - **Value**: [کلید service_role از Supabase Dashboard]
   - **Environments**: همه (Production, Preview, Development) را انتخاب کن
   - **Type**: Encrypted
6. روی **Save** کلیک کن

### روش 2: از طریق Vercel CLI

```powershell
# برای Production
echo "YOUR_SERVICE_ROLE_KEY_HERE" | vercel env add SUPABASE_SERVICE_ROLE_KEY production

# برای Preview
echo "YOUR_SERVICE_ROLE_KEY_HERE" | vercel env add SUPABASE_SERVICE_ROLE_KEY preview

# برای Development
echo "YOUR_SERVICE_ROLE_KEY_HERE" | vercel env add SUPABASE_SERVICE_ROLE_KEY development
```

### 🔑 دریافت Service Role Key از Supabase

1. برو به [Supabase Dashboard](https://supabase.com/dashboard)
2. پروژه `retro-api` را انتخاب کن
3. به **Settings** > **API** برو
4. در بخش **Project API keys**
5. کلید `service_role` را کپی کن
6. ⚠️ **هشدار امنیتی**: این کلید به همه جداول دسترسی دارد! آن را محرمانه نگه دار.

## 🚀 بعد از اضافه کردن

1. به **Deployments** در Vercel برو
2. آخرین deployment را **Redeploy** کن
3. یا یک commit جدید push کن تا auto-deploy شود

## ✅ بررسی

بعد از redeploy، لاگین را تست کن. اگر خطای "خطا در پیکربندی سرور" دیدی، مطمئن شو که:
- ✅ `SUPABASE_SERVICE_ROLE_KEY` اضافه شده است
- ✅ برای همه environments (Production, Preview, Development) تنظیم شده است
- ✅ بعد از اضافه کردن، deployment را redeploy کرده‌ای

