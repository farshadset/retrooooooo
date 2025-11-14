-- =====================================================
-- Supabase Migration: Production Schema
-- برای ذخیره‌سازی کامل اطلاعات پنل مدیریت
-- =====================================================
-- 
-- ⚠️ نکات مهم قبل از اجرا:
-- 1. حتماً از backup کامل دیتابیس تهیه کن
-- 2. ابتدا این migration را در یک محیط staging تست کن
-- 3. بررسی کن که extension pgcrypto فعال است
-- 4. بعد از اجرا، RLS policies را بررسی کن
--
-- =====================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- جداول اصلی
-- =====================================================

-- جدول مدیران سیستم
CREATE TABLE IF NOT EXISTS public.admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  role TEXT NOT NULL DEFAULT 'editor',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- جدول تنظیمات سیستم
CREATE TABLE IF NOT EXISTS public.settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value JSONB,
  updated_by UUID REFERENCES public.admins(id),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- جدول صفحات (CMS-like)
CREATE TABLE IF NOT EXISTS public.pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT,
  content JSONB,
  status TEXT DEFAULT 'draft',
  updated_by UUID REFERENCES public.admins(id),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- جدول محصولات (یا هر entity دیگر)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10, 2),
  metadata JSONB,
  updated_by UUID REFERENCES public.admins(id),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- جدول اطلاعات فایل‌های آپلود شده
CREATE TABLE IF NOT EXISTS public.uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket TEXT,
  path TEXT NOT NULL,
  url TEXT,
  file_name TEXT,
  file_size BIGINT,
  mime_type TEXT,
  uploaded_by UUID REFERENCES public.admins(id),
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- جدول لاگ‌های audit
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id BIGSERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  record_id UUID,
  operation TEXT NOT NULL, -- INSERT, UPDATE, DELETE
  changed_by UUID REFERENCES public.admins(id),
  changed_at TIMESTAMPTZ DEFAULT NOW(),
  before JSONB,
  after JSONB,
  meta JSONB
);

-- =====================================================
-- ایندکس‌ها برای بهینه‌سازی کارایی
-- =====================================================

-- ایندکس‌های اصلی
CREATE INDEX IF NOT EXISTS idx_pages_slug ON public.pages (slug);
CREATE INDEX IF NOT EXISTS idx_pages_status ON public.pages (status);
CREATE INDEX IF NOT EXISTS idx_settings_key ON public.settings (key);
CREATE INDEX IF NOT EXISTS idx_admins_email ON public.admins (email);
CREATE INDEX IF NOT EXISTS idx_products_name ON public.products (name);
CREATE INDEX IF NOT EXISTS idx_uploads_bucket_path ON public.uploads (bucket, path);
CREATE INDEX IF NOT EXISTS idx_uploads_uploaded_by ON public.uploads (uploaded_by);

-- ایندکس‌های audit_logs برای جستجوی سریع
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_name ON public.audit_logs (table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_record_id ON public.audit_logs (record_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_changed_at ON public.audit_logs (changed_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_record ON public.audit_logs (table_name, record_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_changed_by ON public.audit_logs (changed_by);
CREATE INDEX IF NOT EXISTS idx_audit_logs_operation ON public.audit_logs (operation);

-- =====================================================
-- Function برای audit logging
-- =====================================================

CREATE OR REPLACE FUNCTION public.fn_audit() 
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    INSERT INTO public.audit_logs(
      table_name, 
      record_id, 
      operation, 
      changed_by, 
      before, 
      after, 
      meta
    )
    VALUES (
      TG_TABLE_NAME, 
      NEW.id, 
      'INSERT', 
      COALESCE(
        NEW.updated_by, 
        NEW.uploaded_by,
        (current_setting('app.current_user', true))::uuid
      ),
      NULL, 
      row_to_json(NEW), 
      json_build_object(
        'user', current_setting('app.current_user', true),
        'timestamp', NOW()
      )
    );
    RETURN NEW;
    
  ELSIF (TG_OP = 'UPDATE') THEN
    INSERT INTO public.audit_logs(
      table_name, 
      record_id, 
      operation, 
      changed_by, 
      before, 
      after, 
      meta
    )
    VALUES (
      TG_TABLE_NAME, 
      NEW.id, 
      'UPDATE', 
      COALESCE(
        NEW.updated_by,
        NEW.uploaded_by,
        (current_setting('app.current_user', true))::uuid
      ),
      row_to_json(OLD), 
      row_to_json(NEW), 
      json_build_object(
        'user', current_setting('app.current_user', true),
        'timestamp', NOW()
      )
    );
    RETURN NEW;
    
  ELSIF (TG_OP = 'DELETE') THEN
    INSERT INTO public.audit_logs(
      table_name, 
      record_id, 
      operation, 
      changed_by, 
      before, 
      after, 
      meta
    )
    VALUES (
      TG_TABLE_NAME, 
      OLD.id, 
      'DELETE', 
      COALESCE(
        OLD.updated_by,
        OLD.uploaded_by,
        (current_setting('app.current_user', true))::uuid
      ),
      row_to_json(OLD), 
      NULL, 
      json_build_object(
        'user', current_setting('app.current_user', true),
        'timestamp', NOW()
      )
    );
    RETURN OLD;
  END IF;
  
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Triggerها برای فعال‌سازی audit logging
-- =====================================================

DROP TRIGGER IF EXISTS tr_admins_audit ON public.admins;
CREATE TRIGGER tr_admins_audit 
  AFTER INSERT OR UPDATE OR DELETE ON public.admins 
  FOR EACH ROW 
  EXECUTE FUNCTION public.fn_audit();

DROP TRIGGER IF EXISTS tr_settings_audit ON public.settings;
CREATE TRIGGER tr_settings_audit 
  AFTER INSERT OR UPDATE OR DELETE ON public.settings 
  FOR EACH ROW 
  EXECUTE FUNCTION public.fn_audit();

DROP TRIGGER IF EXISTS tr_pages_audit ON public.pages;
CREATE TRIGGER tr_pages_audit 
  AFTER INSERT OR UPDATE OR DELETE ON public.pages 
  FOR EACH ROW 
  EXECUTE FUNCTION public.fn_audit();

DROP TRIGGER IF EXISTS tr_products_audit ON public.products;
CREATE TRIGGER tr_products_audit 
  AFTER INSERT OR UPDATE OR DELETE ON public.products 
  FOR EACH ROW 
  EXECUTE FUNCTION public.fn_audit();

DROP TRIGGER IF EXISTS tr_uploads_audit ON public.uploads;
CREATE TRIGGER tr_uploads_audit 
  AFTER INSERT OR UPDATE OR DELETE ON public.uploads 
  FOR EACH ROW 
  EXECUTE FUNCTION public.fn_audit();

-- =====================================================
-- Row Level Security (RLS) Policies
-- =====================================================
-- توجه: این policies بر اساس Supabase Auth است
-- اگر سیستم auth دیگری استفاده می‌کنی، باید تغییر دهی

-- فعال‌سازی RLS برای همه جداول
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploads ENABLE ROW LEVEL SECURITY;
-- audit_logs فقط خواندنی است برای کاربران authenticated
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- Policies برای جدول admins
-- =====================================================

-- همه کاربران authenticated می‌توانند خواندن کنند (برای نمایش فهرست مدیران)
CREATE POLICY "admins_select_authenticated" 
  ON public.admins 
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- فقط service_role می‌تواند insert/update/delete کند
-- در تولید، این کار از طریق MCP-Supabase با service_role key انجام می‌شود
-- برای امنیت بیشتر، می‌توانی یک custom policy بسازی

-- =====================================================
-- Policies برای جدول settings
-- =====================================================

-- همه می‌توانند settings را بخوانند (برای نمایش تنظیمات عمومی)
CREATE POLICY "settings_select_public" 
  ON public.settings 
  FOR SELECT 
  USING (true);

-- فقط کاربران authenticated می‌توانند تغییر دهند (در production باید بررسی کنی که چه کسی admin است)
CREATE POLICY "settings_modify_authenticated" 
  ON public.settings 
  FOR ALL 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- =====================================================
-- Policies برای جدول pages
-- =====================================================

-- همه می‌توانند صفحات published را بخوانند
CREATE POLICY "pages_select_published" 
  ON public.pages 
  FOR SELECT 
  USING (status = 'published' OR auth.role() = 'authenticated');

-- کاربران authenticated می‌توانند ایجاد/تغییر/حذف کنند
CREATE POLICY "pages_modify_authenticated" 
  ON public.pages 
  FOR ALL 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- =====================================================
-- Policies برای جدول products
-- =====================================================

-- همه می‌توانند محصولات را بخوانند
CREATE POLICY "products_select_public" 
  ON public.products 
  FOR SELECT 
  USING (true);

-- فقط authenticated می‌توانند تغییر دهند
CREATE POLICY "products_modify_authenticated" 
  ON public.products 
  FOR ALL 
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- =====================================================
-- Policies برای جدول uploads
-- =====================================================

-- همه می‌توانند فایل‌ها را بخوانند (برای نمایش تصاویر)
CREATE POLICY "uploads_select_public" 
  ON public.uploads 
  FOR SELECT 
  USING (true);

-- فقط authenticated می‌توانند آپلود کنند
CREATE POLICY "uploads_insert_authenticated" 
  ON public.uploads 
  FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

-- فقط authenticated می‌توانند حذف کنند
CREATE POLICY "uploads_delete_authenticated" 
  ON public.uploads 
  FOR DELETE 
  USING (auth.role() = 'authenticated');

-- =====================================================
-- Policies برای جدول audit_logs
-- =====================================================

-- فقط کاربران authenticated می‌توانند لاگ‌ها را بخوانند
CREATE POLICY "audit_logs_select_authenticated" 
  ON public.audit_logs 
  FOR SELECT 
  USING (auth.role() = 'authenticated');

-- هیچ کس نمی‌تواند دستی audit_logs را تغییر دهد (فقط trigger)
CREATE POLICY "audit_logs_no_manual_insert" 
  ON public.audit_logs 
  FOR INSERT 
  WITH CHECK (false);

-- =====================================================
-- Function برای تنظیم current user (برای audit)
-- =====================================================
-- این function را قبل از هر عملیات insert/update/delete صدا بزن

-- مثال استفاده:
-- SELECT public.set_current_user('admin-uuid-here');
-- INSERT INTO public.pages ...;

CREATE OR REPLACE FUNCTION public.set_current_user(user_id UUID DEFAULT NULL)
RETURNS VOID AS $$
BEGIN
  PERFORM set_config('app.current_user', COALESCE(user_id::text, auth.uid()::text, 'system'), true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Function برای پاک کردن لاگ‌های قدیمی (maintenance)
-- =====================================================

CREATE OR REPLACE FUNCTION public.cleanup_old_audit_logs(days_to_keep INTEGER DEFAULT 90)
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM public.audit_logs
  WHERE changed_at < NOW() - (days_to_keep || ' days')::INTERVAL;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Comments برای مستندسازی
-- =====================================================

COMMENT ON TABLE public.admins IS 'جدول مدیران سیستم';
COMMENT ON TABLE public.settings IS 'تنظیمات سیستم به صورت key-value';
COMMENT ON TABLE public.pages IS 'صفحات CMS';
COMMENT ON TABLE public.products IS 'محصولات یا آیتم‌های منو';
COMMENT ON TABLE public.uploads IS 'اطلاعات فایل‌های آپلود شده';
COMMENT ON TABLE public.audit_logs IS 'لاگ تمام تغییرات برای audit';

COMMENT ON FUNCTION public.fn_audit() IS 'Function برای ثبت خودکار تغییرات در audit_logs';
COMMENT ON FUNCTION public.set_current_user(UUID) IS 'تنظیم current user برای audit logging';
COMMENT ON FUNCTION public.cleanup_old_audit_logs(INTEGER) IS 'پاک کردن لاگ‌های قدیمی‌تر از روزهای مشخص شده';

-- =====================================================
-- پایان Migration
-- =====================================================














