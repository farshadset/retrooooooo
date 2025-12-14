-- =====================================================
-- Supabase Migration: Support Discoverable Credentials
-- پشتیبانی از Passkeys بدون نیاز به username
-- =====================================================

-- اضافه کردن ستون session_id برای حالت discoverable
-- وقتی username خالی باشد، از session_id استفاده میشه
ALTER TABLE public.biometric_challenges 
ADD COLUMN IF NOT EXISTS session_id UUID;

-- تغییر admin_id به nullable برای حالت discoverable
ALTER TABLE public.biometric_challenges 
ALTER COLUMN admin_id DROP NOT NULL;

-- حذف constraint یکتایی قدیمی روی admin_id
ALTER TABLE public.biometric_challenges 
DROP CONSTRAINT IF EXISTS biometric_challenges_admin_id_key;

-- ایجاد ایندکس روی session_id
CREATE INDEX IF NOT EXISTS idx_biometric_challenges_session_id 
ON public.biometric_challenges(session_id);

-- =====================================================
-- توضیحات:
-- - در حالت عادی (با username): admin_id پر میشه
-- - در حالت discoverable (بدون username): session_id پر میشه
-- - این تغییر به مرورگر اجازه میده credential های موجود روی دستگاه رو نشون بده
-- =====================================================








