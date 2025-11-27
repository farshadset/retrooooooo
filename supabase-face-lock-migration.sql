-- =====================================================
-- Supabase Migration: WebAuthn Biometric Tables
-- برای ذخیره‌سازی credential‌های WebAuthn
-- =====================================================
-- 
-- این فایل قدیمی است و از WebAuthn استفاده می‌شود
-- برای migration جدید به biometric_credentials و biometric_challenges مراجعه کنید
--
-- =====================================================

-- جدول Biometric Credentials
CREATE TABLE IF NOT EXISTS public.biometric_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.admins(id) ON DELETE CASCADE,
  credential_id TEXT NOT NULL UNIQUE, -- Base64URL encoded credential ID
  public_key TEXT NOT NULL, -- Base64 encoded public key
  counter BIGINT NOT NULL DEFAULT 0, -- برای جلوگیری از replay attack
  device_type TEXT, -- 'singleDevice' یا 'multiDevice'
  backed_up BOOLEAN DEFAULT false, -- آیا credential پشتیبان‌گیری شده است
  transports TEXT[] DEFAULT '{}', -- روش‌های انتقال پشتیبانی شده
  device_name TEXT, -- نام دستگاه (iPhone, Android, etc.)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_used_at TIMESTAMPTZ,
  UNIQUE(admin_id) -- هر ادمین فقط یک credential
);

-- جدول Biometric Challenges
CREATE TABLE IF NOT EXISTS public.biometric_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.admins(id) ON DELETE CASCADE,
  challenge TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  UNIQUE(admin_id) -- هر ادمین فقط یک challenge فعال
);

-- ایجاد ایندکس‌ها
CREATE INDEX IF NOT EXISTS idx_biometric_credentials_admin_id ON public.biometric_credentials(admin_id);
CREATE INDEX IF NOT EXISTS idx_biometric_credentials_credential_id ON public.biometric_credentials(credential_id);
CREATE INDEX IF NOT EXISTS idx_biometric_challenges_admin_id ON public.biometric_challenges(admin_id);
CREATE INDEX IF NOT EXISTS idx_biometric_challenges_expires_at ON public.biometric_challenges(expires_at);

-- =====================================================
-- توضیحات:
-- - از WebAuthn/Passkeys برای احراز هویت بیومتریک استفاده می‌شود
-- - اطلاعات بیومتریک کاربر هرگز به سرور ارسال نمی‌شود
-- - فقط credential_id و public_key در سرور ذخیره می‌شود
-- - counter برای جلوگیری از replay attack استفاده می‌شود
-- - challenge برای امنیت بیشتر در هر درخواست تولید می‌شود
-- =====================================================

