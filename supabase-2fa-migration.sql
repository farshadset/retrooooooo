-- =====================================================
-- Migration: Two-Factor Authentication (2FA) Support
-- اضافه کردن پشتیبانی از 2FA به جدول admins
-- =====================================================
-- 
-- ⚠️ نکات مهم قبل از اجرا:
-- 1. حتماً از backup کامل دیتابیس تهیه کن
-- 2. ابتدا این migration را در یک محیط staging تست کن
-- 3. بررسی کن که extension pgcrypto فعال است
--
-- =====================================================

-- اضافه کردن فیلدهای 2FA به جدول admins
ALTER TABLE public.admins 
ADD COLUMN IF NOT EXISTS two_factor_secret TEXT,
ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS two_factor_verified BOOLEAN DEFAULT FALSE;

-- ایجاد ایندکس برای جستجوی سریع‌تر
CREATE INDEX IF NOT EXISTS idx_admins_two_factor_enabled ON public.admins (two_factor_enabled);

-- اضافه کردن کامنت برای مستندسازی
COMMENT ON COLUMN public.admins.two_factor_secret IS 'Secret key برای TOTP (Time-Based One-Time Password)';
COMMENT ON COLUMN public.admins.two_factor_enabled IS 'وضعیت فعال/غیرفعال بودن 2FA';
COMMENT ON COLUMN public.admins.two_factor_verified IS 'وضعیت تأیید QR Code و فعال شدن 2FA';











