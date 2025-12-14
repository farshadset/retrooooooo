# راهنمای Picture Password (BlackBerry Style)

این ویژگی یک روش ورود امن مشابه با Picture Password گوشی‌های BlackBerry را فراهم می‌کند.

## 📋 فهرست مطالب

- [نصب و راه‌اندازی](#نصب-و-راه‌اندازی)
- [نحوه استفاده](#نحوه-استفاده)
- [امنیت](#امنیت)
- [API Routes](#api-routes)

## 🚀 نصب و راه‌اندازی

### 1. اجرای Migration

ابتدا باید migration مربوط به Picture Password را در دیتابیس Supabase اجرا کنید:

```sql
-- فایل: supabase-picture-password-migration.sql
```

این migration جدول `picture_passwords` را ایجاد می‌کند که شامل:
- `image_url`: آدرس تصویر انتخاب شده
- `encrypted_point_x` و `encrypted_point_y`: مختصات نقطه مخفی به صورت رمزنگاری شده
- `selected_number`: عدد انتخاب شده (0-9)
- `acceptable_radius`: شعاع قابل قبول برای drop (پیش‌فرض: 30 پیکسل)
- `failed_attempts`: تعداد تلاش‌های ناموفق
- `locked_until`: زمان قفل شدن حساب (بعد از 5 تلاش ناموفق)

### 2. تنظیم Environment Variable (اختیاری)

برای امنیت بیشتر، می‌توانید یک کلید رمزنگاری جداگانه تنظیم کنید:

```env
PICTURE_PASSWORD_ENCRYPTION_KEY=your-secret-key-here
```

اگر این متغیر تنظیم نشود، از `SUPABASE_SERVICE_ROLE_KEY` استفاده می‌شود.

## 📖 نحوه استفاده

### تنظیم Picture Password (برای ادمین)

1. وارد پنل ادمین شوید
2. روی منوی همبرگری (☰) کلیک کنید
3. روی "مدیریت Picture Password" کلیک کنید
4. مراحل زیر را دنبال کنید:
   - **مرحله 1**: تصویر را انتخاب کنید
   - **مرحله 2**: روی تصویر کلیک کنید تا نقطه مخفی را تعیین کنید
   - **مرحله 3**: عددی بین 0 تا 9 را انتخاب کنید
   - **شعاع قابل قبول**: می‌توانید شعاع قابل قبول را تنظیم کنید (پیش‌فرض: 30 پیکسل)
5. روی "ذخیره" کلیک کنید

### ورود با Picture Password

1. در صفحه ورود ادمین، روی "ورود به روش دیگر" کلیک کنید
2. نام کاربری خود را وارد کنید
3. تصویر Picture Password نمایش داده می‌شود
4. یک گرید از اعداد 0-9 به صورت تصادفی نمایش داده می‌شود
5. عدد انتخاب شده را با drag & drop روی نقطه مخفی در تصویر بکشید
6. اگر عدد در شعاع قابل قبول از نقطه مخفی رها شود، ورود انجام می‌شود

### ویرایش یا حذف Picture Password

1. وارد پنل ادمین شوید
2. منوی همبرگری → "مدیریت Picture Password"
3. می‌توانید Picture Password موجود را ویرایش یا حذف کنید

## 🔒 امنیت

### ویژگی‌های امنیتی

1. **رمزنگاری مختصات**: مختصات نقطه مخفی به صورت رمزنگاری شده (AES-256-CBC) ذخیره می‌شوند
2. **Rate Limiting**: بعد از 5 تلاش ناموفق، حساب به مدت 15 دقیقه قفل می‌شود
3. **گرید تصادفی**: ترتیب اعداد در هر بار ورود تصادفی است
4. **شعاع قابل قبول**: فقط drop کردن در شعاع مشخص شده (پیش‌فرض: 30 پیکسل) پذیرفته می‌شود

### محدودیت‌ها

- حداکثر 5 تلاش ناموفق متوالی
- بعد از 5 تلاش ناموفق، حساب 15 دقیقه قفل می‌شود
- شعاع قابل قبول قابل تنظیم است (10-100 پیکسل)

## 🔌 API Routes

### POST `/api/admin/picture-password/setup`

تنظیم یا به‌روزرسانی Picture Password

**Request:**
```json
{
  "username": "admin",
  "password": "password",
  "imageUrl": "https://...",
  "pointX": 150.5,
  "pointY": 200.3,
  "selectedNumber": 7,
  "acceptableRadius": 30
}
```

**Response:**
```json
{
  "success": true,
  "message": "Picture Password با موفقیت ایجاد شد"
}
```

### POST `/api/admin/picture-password/login`

ورود با Picture Password

**Request:**
```json
{
  "username": "admin",
  "selectedNumber": 7,
  "dropX": 150.2,
  "dropY": 200.1
}
```

**Response:**
```json
{
  "success": true,
  "admin": {
    "id": "...",
    "email": "...",
    "name": "..."
  }
}
```

### POST `/api/admin/picture-password/get`

دریافت اطلاعات Picture Password

**Request:**
```json
{
  "username": "admin",
  "password": "password" // اختیاری - اگر نباشد فقط imageUrl برمی‌گردد
}
```

**Response:**
```json
{
  "success": true,
  "picturePassword": {
    "imageUrl": "https://...",
    "selectedNumber": 7,
    "enabled": true,
    "acceptableRadius": 30
  }
}
```

### POST `/api/admin/picture-password/delete`

حذف Picture Password

**Request:**
```json
{
  "username": "admin",
  "password": "password"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Picture Password با موفقیت حذف شد"
}
```

## 🐛 عیب‌یابی

### مشکل: تصویر نمایش داده نمی‌شود

- بررسی کنید که تصویر به درستی در Supabase Storage آپلود شده باشد
- بررسی کنید که `imageUrl` در دیتابیس صحیح باشد

### مشکل: ورود انجام نمی‌شود

- بررسی کنید که عدد انتخاب شده صحیح باشد
- بررسی کنید که نقطه drop شده در شعاع قابل قبول باشد
- بررسی کنید که حساب قفل نشده باشد (بعد از 5 تلاش ناموفق)

### مشکل: خطای رمزنگاری

- بررسی کنید که `PICTURE_PASSWORD_ENCRYPTION_KEY` یا `SUPABASE_SERVICE_ROLE_KEY` تنظیم شده باشد
- بررسی کنید که کلید رمزنگاری در تمام درخواست‌ها یکسان باشد

## 📝 نکات مهم

1. Picture Password یک روش ورود **اضافی** است، نه جایگزین رمز عبور
2. برای امنیت بیشتر، از یک کلید رمزنگاری قوی استفاده کنید
3. شعاع قابل قبول را بر اساس اندازه تصویر و نیاز خود تنظیم کنید
4. بعد از 5 تلاش ناموفق، حساب 15 دقیقه قفل می‌شود

## 🔄 به‌روزرسانی‌های آینده

- [ ] پشتیبانی از چندین تصویر
- [ ] تنظیم زمان قفل شدن
- [ ] لاگ تلاش‌های ورود
- [ ] اعلان‌های امنیتی











