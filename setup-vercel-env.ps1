# اسکریپت تنظیم Environment Variables در Vercel
# این اسکریپت Environment Variables لازم برای Supabase را در Vercel تنظیم می‌کند

Write-Host "🚀 تنظیم Environment Variables در Vercel" -ForegroundColor Cyan
Write-Host ""

# مقادیر ثابت (از QUICK_START.md)
$NEXT_PUBLIC_SUPABASE_URL = "https://xyhamvsnfsphqxvvksxs.supabase.co"
$NEXT_PUBLIC_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh5aGFtdnNuZnNwaHF4dnZrc3hzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE2ODIwODcsImV4cCI6MjA3NzI1ODA4N30.Xb5wk2ORQfcFAqr04lC_NpfMYOGfDkCvMcEGpnWoxSo"
$NEXT_PUBLIC_STORAGE_TYPE = "server"

# دریافت SUPABASE_SERVICE_ROLE_KEY از کاربر
Write-Host "⚠️  برای دریافت SUPABASE_SERVICE_ROLE_KEY:" -ForegroundColor Yellow
Write-Host "   1. برو به https://supabase.com/dashboard" -ForegroundColor Yellow
Write-Host "   2. پروژه 'retro-api' را انتخاب کن" -ForegroundColor Yellow
Write-Host "   3. به Settings > API برو" -ForegroundColor Yellow
Write-Host "   4. کلید 'service_role' را کپی کن" -ForegroundColor Yellow
Write-Host ""
$SUPABASE_SERVICE_ROLE_KEY = Read-Host -Prompt "لطفا SUPABASE_SERVICE_ROLE_KEY را وارد کن"

if ([string]::IsNullOrWhiteSpace($SUPABASE_SERVICE_ROLE_KEY)) {
    Write-Host "❌ SUPABASE_SERVICE_ROLE_KEY وارد نشده است!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "📝 در حال تنظیم Environment Variables..." -ForegroundColor Cyan
Write-Host ""

# تنظیم Environment Variables
$targets = @("production", "preview", "development")

# 1. NEXT_PUBLIC_SUPABASE_URL
Write-Host "➕ اضافه کردن NEXT_PUBLIC_SUPABASE_URL..." -ForegroundColor Green
foreach ($target in $targets) {
    vercel env add NEXT_PUBLIC_SUPABASE_URL $target "$NEXT_PUBLIC_SUPABASE_URL" --yes 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✓ $target" -ForegroundColor Gray
    } else {
        Write-Host "   ✗ $target (ممکن است قبلاً تنظیم شده باشد)" -ForegroundColor Yellow
    }
}

# 2. NEXT_PUBLIC_SUPABASE_ANON_KEY
Write-Host "➕ اضافه کردن NEXT_PUBLIC_SUPABASE_ANON_KEY..." -ForegroundColor Green
foreach ($target in $targets) {
    vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY $target "$NEXT_PUBLIC_SUPABASE_ANON_KEY" --yes 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✓ $target" -ForegroundColor Gray
    } else {
        Write-Host "   ✗ $target (ممکن است قبلاً تنظیم شده باشد)" -ForegroundColor Yellow
    }
}

# 3. SUPABASE_SERVICE_ROLE_KEY
Write-Host "➕ اضافه کردن SUPABASE_SERVICE_ROLE_KEY..." -ForegroundColor Green
foreach ($target in $targets) {
    vercel env add SUPABASE_SERVICE_ROLE_KEY $target "$SUPABASE_SERVICE_ROLE_KEY" --yes 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✓ $target" -ForegroundColor Gray
    } else {
        Write-Host "   ✗ $target (ممکن است قبلاً تنظیم شده باشد)" -ForegroundColor Yellow
    }
}

# 4. NEXT_PUBLIC_STORAGE_TYPE
Write-Host "➕ اضافه کردن NEXT_PUBLIC_STORAGE_TYPE..." -ForegroundColor Green
foreach ($target in $targets) {
    vercel env add NEXT_PUBLIC_STORAGE_TYPE $target "$NEXT_PUBLIC_STORAGE_TYPE" --yes 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✓ $target" -ForegroundColor Gray
    } else {
        Write-Host "   ✗ $target (ممکن است قبلاً تنظیم شده باشد)" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "✅ Environment Variables تنظیم شدند!" -ForegroundColor Green
Write-Host ""
Write-Host "📌 مرحله بعدی:" -ForegroundColor Cyan
Write-Host "   1. به Vercel Dashboard برو: https://vercel.com" -ForegroundColor White
Write-Host "   2. پروژه 'retro' را انتخاب کن" -ForegroundColor White
Write-Host "   3. به Deployments برو" -ForegroundColor White
Write-Host "   4. آخرین deployment را Redeploy کن" -ForegroundColor White
Write-Host ""
Write-Host "یا می‌توانی این دستور را اجرا کنی:" -ForegroundColor Cyan
Write-Host "   vercel --prod" -ForegroundColor Yellow
Write-Host ""

