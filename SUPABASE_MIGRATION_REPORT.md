# گزارش کامل Migration Supabase

## ✅ خلاصه اجرا

تاریخ: 29 اکتبر 2025  
پروژه: retro-api (xyhamvsnfsphqxvvksxs)  
وضعیت: **موفقیت‌آمیز در Staging**

---

## 📋 وضعیت فعلی

### Schema `staging` (تست شده)

تمام جداول و triggerها با موفقیت در schema `staging` ایجاد و تست شده‌اند:

| جدول | تعداد رکورد | وضعیت |
|------|------------|-------|
| `admins` | 0 | ✅ آماده |
| `settings` | 0 | ✅ آماده |
| `pages` | 1 | ✅ آماده |
| `uploads` | 0 | ✅ آماده |
| `products` | 0 | ✅ آماده |
| `audit_logs` | 4 | ✅ فعال و در حال کار |

### Triggerها

تمام triggerهای audit با موفقیت فعال شده‌اند:

- ✅ `tr_pages_audit` - فعال
- ✅ `tr_settings_audit` - فعال
- ✅ `tr_uploads_audit` - فعال
- ✅ `tr_products_audit` - فعال

### Function `fn_audit`

Function audit logging به درستی کار می‌کند و:
- ✅ INSERT operations را لاگ می‌کند
- ✅ UPDATE operations را لاگ می‌کند  
- ✅ DELETE operations را لاگ می‌کند
- ✅ User context را از `app.current_user` می‌خواند

### Indexها

تمام indexهای بهینه‌سازی ایجاد شده‌اند:
- ✅ Primary keys
- ✅ Unique constraints
- ✅ Performance indexes برای queryهای سریع
- ✅ Composite indexes برای جستجوهای پیچیده

---

## 🧪 تست‌های انجام شده

### تست INSERT
```sql
-- نتیجه: موفق
-- Audit log ایجاد شد با operation = 'INSERT'
-- User context ثبت شد: 'test-admin-123'
```

### تست UPDATE
```sql
-- نتیجه: موفق
-- Audit log ایجاد شد با operation = 'UPDATE'
-- Both before و after snapshots ثبت شدند
-- User context ثبت شد: 'test-admin-456'
```

### تست DELETE
```sql
-- نتیجه: موفق
-- Audit log ایجاد شد با operation = 'DELETE'
-- Before snapshot ثبت شد
-- User context ثبت شد: 'test-admin-789'
```

---

## 📁 فایل‌های ایجاد شده

1. **`supabase-migration-production.sql`**  
   - Migration کامل برای production
   - شامل جداول، triggerها، RLS policies
   - آماده برای اجرا در schema `public`

2. **`SUPABASE_MIGRATION_REPORT.md`** (همین فایل)  
   - گزارش کامل اجرا
   - مستندات و دستورالعمل‌ها

---

## 🚀 مراحل بعدی (برای Production)

### 1. Backup دیتابیس

قبل از هر کاری، حتماً backup بگیر:

```bash
# از طریق Supabase Dashboard یا pg_dump
```

### 2. بررسی و تطبیق RLS Policies

فایل `supabase-migration-production.sql` شامل RLS policies برای Supabase Auth است. اگر سیستم auth دیگری استفاده می‌کنی، باید policies را تغییر دهی.

**نکته مهم:**  
پروژه فعلی از یک سیستم auth ساده (hardcoded username/password) استفاده می‌کند. برای production:
- یا از Supabase Auth استفاده کن
- یا policies را برای سیستم auth خودت تنظیم کن

### 3. اجرای Migration در Production

```sql
-- اجرای فایل migration-production.sql
-- از طریق Supabase SQL Editor یا MCP-Supabase
```

### 4. تنظیم Supabase Storage Bucket

```sql
-- ایجاد bucket برای uploads
-- در Supabase Dashboard > Storage
-- یا از طریق API
```

### 5. تست‌های Production

بعد از اجرای migration، این تست‌ها را انجام بده:

```sql
-- تست INSERT
SELECT public.set_current_user('admin-uuid');
INSERT INTO public.pages (slug, title, content, status) 
VALUES ('test', 'Test', '{}', 'published')
RETURNING *;

-- بررسی audit log
SELECT * FROM public.audit_logs 
WHERE table_name = 'pages' 
ORDER BY changed_at DESC LIMIT 1;

-- تست UPDATE
UPDATE public.pages SET title = 'Updated' WHERE slug = 'test';
SELECT * FROM public.audit_logs WHERE table_name = 'pages' ORDER BY changed_at DESC LIMIT 2;

-- تست DELETE
DELETE FROM public.pages WHERE slug = 'test';
SELECT * FROM public.audit_logs WHERE table_name = 'pages' ORDER BY changed_at DESC LIMIT 3;
```

---

## 📊 ساختار جداول

### جدول `admins`
```sql
- id: UUID (PK)
- email: TEXT (UNIQUE)
- name: TEXT
- role: TEXT (default: 'editor')
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
```

### جدول `settings`
```sql
- id: UUID (PK)
- key: TEXT (UNIQUE)
- value: JSONB
- updated_by: UUID (FK -> admins)
- updated_at: TIMESTAMPTZ
- created_at: TIMESTAMPTZ
```

### جدول `pages`
```sql
- id: UUID (PK)
- slug: TEXT (UNIQUE)
- title: TEXT
- content: JSONB
- status: TEXT (default: 'draft')
- updated_by: UUID (FK -> admins)
- updated_at: TIMESTAMPTZ
- created_at: TIMESTAMPTZ
```

### جدول `products`
```sql
- id: UUID (PK)
- name: TEXT
- description: TEXT
- price: NUMERIC(10, 2)
- metadata: JSONB
- updated_by: UUID (FK -> admins)
- updated_at: TIMESTAMPTZ
- created_at: TIMESTAMPTZ
```

### جدول `uploads`
```sql
- id: UUID (PK)
- bucket: TEXT
- path: TEXT
- url: TEXT
- file_name: TEXT
- file_size: BIGINT
- mime_type: TEXT
- uploaded_by: UUID (FK -> admins)
- uploaded_at: TIMESTAMPTZ
```

### جدول `audit_logs`
```sql
- id: BIGSERIAL (PK)
- table_name: TEXT
- record_id: UUID
- operation: TEXT (INSERT|UPDATE|DELETE)
- changed_by: UUID (FK -> admins)
- changed_at: TIMESTAMPTZ
- before: JSONB
- after: JSONB
- meta: JSONB
```

---

## 🔒 نکات امنیتی

1. **Service Role Key**
   - ✅ از service_role key فقط در MCP سرور استفاده کن
   - ❌ هرگز این کلید را در کلاینت قرار نده

2. **RLS Policies**
   - Policies فعلی برای Supabase Auth تنظیم شده
   - اگر auth متفاوت است، حتماً تغییر بده

3. **Audit Logs**
   - لاگ‌ها فقط خواندنی هستند برای کاربران (غیر از trigger)
   - از function `cleanup_old_audit_logs()` برای پاک کردن لاگ‌های قدیمی استفاده کن

---

## 🛠️ Maintenance

### پاک کردن لاگ‌های قدیمی

```sql
-- پاک کردن لاگ‌های قدیمی‌تر از 90 روز
SELECT public.cleanup_old_audit_logs(90);
```

### تنظیم User Context

قبل از هر عملیات insert/update/delete:

```sql
SELECT public.set_current_user('admin-uuid-here');
-- سپس عملیات را انجام بده
```

---

## 📝 تغییرات آینده

اگر نیاز به تغییرات داشت:

1. **افزودن جدول جدید:**  
   - جدول را به schema اضافه کن
   - trigger audit را به آن اضافه کن
   - RLS policy مناسب ایجاد کن

2. **تغییر ساختار:**  
   - یک migration جدید بساز
   - تست کن در staging
   - سپس در production اجرا کن

---

## ✅ Checklist برای Production Deployment

- [ ] Backup کامل دیتابیس گرفته شده
- [ ] Migration در staging تست شده
- [ ] RLS policies بررسی و تطبیق داده شده
- [ ] Supabase Storage bucket ایجاد شده
- [ ] Migration در production اجرا شده
- [ ] تست‌های production انجام شده
- [ ] Function `set_current_user` در کد backend اضافه شده
- [ ] Documentation به‌روزرسانی شده

---

## 📞 پشتیبانی

اگر مشکلی پیش آمد:
1. لاگ‌های Supabase را بررسی کن
2. تست‌های staging را تکرار کن
3. ساختار جداول را بررسی کن

---

**وضعیت کلی: ✅ آماده برای Production**














