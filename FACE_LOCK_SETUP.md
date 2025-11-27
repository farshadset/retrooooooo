# راهنمای راه‌اندازی Face Lock

## نصب مدل‌های face-api.js

برای استفاده از قابلیت Face Lock، باید مدل‌های face-api.js را دانلود و در پوشه `public/models` قرار دهید.

### روش 1: دانلود دستی

1. به آدرس زیر بروید:
   https://github.com/justadudewhohacks/face-api.js/tree/master/weights

2. فایل‌های زیر را دانلود کنید:
   - `tiny_face_detector_model-weights_manifest.json`
   - `tiny_face_detector_model-shard1`
   - `face_landmark_68_model-weights_manifest.json`
   - `face_landmark_68_model-shard1`
   - `face_recognition_model-weights_manifest.json`
   - `face_recognition_model-shard1`

3. تمام فایل‌ها را در پوشه `public/models` قرار دهید.

### روش 2: استفاده از اسکریپت

می‌توانید از اسکریپت زیر برای دانلود خودکار مدل‌ها استفاده کنید:

```bash
# در پوشه public/models
curl -O https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/tiny_face_detector_model-weights_manifest.json
curl -O https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/tiny_face_detector_model-shard1
curl -O https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_landmark_68_model-weights_manifest.json
curl -O https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_landmark_68_model-shard1
curl -O https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_recognition_model-weights_manifest.json
curl -O https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/face_recognition_model-shard1
```

## راه‌اندازی دیتابیس

1. فایل `supabase-face-lock-migration.sql` را در Supabase اجرا کنید.
2. مطمئن شوید که جدول `face_locks` ایجاد شده است.

## استفاده

### برای کاربران:

1. **ثبت چهره:**
   - وارد منوی همبرگری شوید
   - روی "مدیریت Face Lock" کلیک کنید
   - دوربین را روشن کنید و چهره خود را ثبت کنید

2. **ورود با چهره:**
   - در پاپ‌آپ لاگین، روی "ورود به روش دیگر" کلیک کنید
   - در پاپ‌آپ Picture Password، دوباره روی "ورود به روش دیگر" کلیک کنید
   - دوربین را روشن کنید و چهره خود را اسکن کنید

### برای توسعه‌دهندگان:

- کامپوننت‌ها در `src/components/admin/face-login.tsx` و `src/components/admin/face-lock-setup.tsx` قرار دارند
- API routes در `src/app/api/admin/face-lock/` قرار دارند

