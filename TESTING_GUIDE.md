# راهنمای کامل تست Supabase Migration

## 🧪 روش‌های تست

### روش 1: تست با MCP-Supabase (از طریق Cursor)

### روش 2: تست با Supabase Dashboard SQL Editor

### روش 3: تست با API از کد

---

## 📋 مراحل تست (مرحله به مرحله)

### تست 1: بررسی ساختار جداول

```sql
-- بررسی وجود جداول
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'staging'
AND table_name IN ('admins', 'settings', 'pages', 'uploads', 'products', 'audit_logs')
ORDER BY table_name;
```

### تست 2: تست INSERT با Audit

```sql
-- تنظیم user context
SELECT set_config('app.current_user', 'test-admin-001', true);

-- درج یک صفحه تست
INSERT INTO staging.pages (slug, title, content, status) 
VALUES ('test-page-1', 'صفحه تست 1', '{"content": "این یک تست است"}', 'published')
RETURNING id, slug, title;

-- بررسی audit log
SELECT * FROM staging.audit_logs 
WHERE table_name = 'pages' 
ORDER BY changed_at DESC 
LIMIT 1;
```

**نتیجه مورد انتظار:**
- یک رکورد جدید در `pages` ایجاد شود
- یک رکورد در `audit_logs` با operation = 'INSERT' ثبت شود
- meta->>'user' برابر 'test-admin-001' باشد

### تست 3: تست UPDATE با Audit

```sql
-- تنظیم user context جدید
SELECT set_config('app.current_user', 'test-admin-002', true);

-- آپدیت صفحه
UPDATE staging.pages 
SET title = 'صفحه تست - آپدیت شده', status = 'draft'
WHERE slug = 'test-page-1'
RETURNING id, slug, title, status;

-- بررسی audit log برای UPDATE
SELECT 
    id,
    operation,
    meta->>'user' as user_id,
    before->>'title' as title_before,
    after->>'title' as title_after
FROM staging.audit_logs 
WHERE table_name = 'pages' 
AND operation = 'UPDATE'
ORDER BY changed_at DESC 
LIMIT 1;
```

**نتیجه مورد انتظار:**
- عنوان صفحه تغییر کند
- یک رکورد جدید در audit_logs با operation = 'UPDATE' ثبت شود
- before و after snapshots موجود باشند

### تست 4: تست DELETE با Audit

```sql
-- تنظیم user context
SELECT set_config('app.current_user', 'test-admin-003', true);

-- حذف صفحه
DELETE FROM staging.pages 
WHERE slug = 'test-page-1'
RETURNING id, slug;

-- بررسی audit log برای DELETE
SELECT 
    id,
    operation,
    meta->>'user' as user_id,
    before->>'title' as deleted_title
FROM staging.audit_logs 
WHERE table_name = 'pages' 
AND operation = 'DELETE'
ORDER BY changed_at DESC 
LIMIT 1;
```

**نتیجه مورد انتظار:**
- صفحه حذف شود
- یک رکورد در audit_logs با operation = 'DELETE' ثبت شود
- before snapshot موجود باشد، after = null

### تست 5: تست چند جدول مختلف

```sql
-- تست settings
SELECT set_config('app.current_user', 'test-admin-004', true);

INSERT INTO staging.settings (key, value) 
VALUES ('site_title', '"کافه رترو"')
RETURNING *;

-- تست products
INSERT INTO staging.products (name, description, price) 
VALUES ('کیک شکلاتی', 'یک کیک خوشمزه', 150000)
RETURNING *;

-- تست uploads
INSERT INTO staging.uploads (bucket, path, url, file_name) 
VALUES ('uploads', 'images/test.jpg', 'https://...', 'test.jpg')
RETURNING *;

-- بررسی همه audit logs
SELECT 
    table_name,
    operation,
    COUNT(*) as count
FROM staging.audit_logs 
GROUP BY table_name, operation
ORDER BY table_name, operation;
```

### تست 6: تست Performance و Indexes

```sql
-- تست سرعت جستجو با slug
EXPLAIN ANALYZE
SELECT * FROM staging.pages WHERE slug = 'test-page-1';

-- تست سرعت جستجو در audit_logs
EXPLAIN ANALYZE
SELECT * FROM staging.audit_logs 
WHERE table_name = 'pages' 
ORDER BY changed_at DESC 
LIMIT 10;
```

### تست 7: تست Foreign Keys

```sql
-- ایجاد یک admin تست
INSERT INTO staging.admins (email, name, role) 
VALUES ('admin@test.com', 'مدیر تست', 'admin')
RETURNING id;

-- استفاده از admin id در settings
SELECT set_config('app.current_user', (SELECT id::text FROM staging.admins WHERE email = 'admin@test.com' LIMIT 1), true);

UPDATE staging.settings 
SET updated_by = (SELECT id FROM staging.admins WHERE email = 'admin@test.com' LIMIT 1)
WHERE key = 'site_title'
RETURNING *;
```

### تست 8: تست Function set_current_user

```sql
-- تست function (اگر در production استفاده می‌کنی)
SELECT public.set_current_user('00000000-0000-0000-0000-000000000000');

-- بررسی که current_user تنظیم شده
SELECT current_setting('app.current_user', true);
```

---

## 🔍 بررسی نتایج

### چک‌لیست برای هر تست:

- [ ] عملیات موفقیت‌آمیز بود (بدون خطا)
- [ ] Audit log ایجاد شد
- [ ] User context در meta ثبت شد
- [ ] Before/After snapshots صحیح هستند
- [ ] Indexes برای performance کار می‌کنند

---

## 🚨 تست خطا (Error Testing)

### تست 1: تست Unique Constraint

```sql
-- این باید خطا بدهد (slug تکراری)
INSERT INTO staging.pages (slug, title) 
VALUES ('test-page-1', 'تست')
RETURNING *;

-- دوباره همان slug
INSERT INTO staging.pages (slug, title) 
VALUES ('test-page-1', 'تست دیگر');
-- باید خطا: duplicate key value violates unique constraint
```

### تست 2: تست Foreign Key

```sql
-- این باید خطا بدهد (admin_id معتبر نیست)
INSERT INTO staging.settings (key, value, updated_by) 
VALUES ('test', '{}', '00000000-0000-0000-0000-000000000000');
-- اگر FK constraint وجود داشته باشد، باید خطا بدهد
```

---

## 📊 تست‌های آماری

```sql
-- تعداد کل audit logs
SELECT COUNT(*) as total_audits FROM staging.audit_logs;

-- تعداد audit logs بر اساس operation
SELECT 
    operation,
    COUNT(*) as count
FROM staging.audit_logs 
GROUP BY operation
ORDER BY operation;

-- تعداد audit logs بر اساس جدول
SELECT 
    table_name,
    COUNT(*) as count
FROM staging.audit_logs 
GROUP BY table_name
ORDER BY table_name;

-- آخرین 10 تغییرات
SELECT 
    changed_at,
    table_name,
    operation,
    meta->>'user' as user_id
FROM staging.audit_logs 
ORDER BY changed_at DESC 
LIMIT 10;
```

---

## 🧹 پاکسازی بعد از تست

```sql
-- حذف داده‌های تست
DELETE FROM staging.pages WHERE slug LIKE 'test-%';
DELETE FROM staging.settings WHERE key LIKE 'test%';
DELETE FROM staging.products WHERE name LIKE '%تست%';
DELETE FROM staging.uploads WHERE path LIKE 'test%';
DELETE FROM staging.audit_logs WHERE meta->>'user' LIKE 'test-admin-%';

-- یا پاک کردن همه رکوردهای تست
DELETE FROM staging.audit_logs;
DELETE FROM staging.pages WHERE slug LIKE 'test%';
DELETE FROM staging.settings WHERE key LIKE 'test%';
DELETE FROM staging.products;
DELETE FROM staging.uploads;
DELETE FROM staging.admins WHERE email LIKE '%test%';
```

---

## 📝 گزارش تست

بعد از تست، یک گزارش آماده کن:

```sql
-- خلاصه کامل
SELECT 
    'pages' as table_name,
    COUNT(*) as row_count,
    MAX(updated_at) as last_updated
FROM staging.pages
UNION ALL
SELECT 
    'settings',
    COUNT(*),
    MAX(updated_at)
FROM staging.settings
UNION ALL
SELECT 
    'products',
    COUNT(*),
    MAX(updated_at)
FROM staging.products
UNION ALL
SELECT 
    'uploads',
    COUNT(*),
    MAX(uploaded_at)
FROM staging.uploads
UNION ALL
SELECT 
    'audit_logs',
    COUNT(*),
    MAX(changed_at)
FROM staging.audit_logs;
```














