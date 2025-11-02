# اسکریپت خودکار تنظیم Environment Variables در Vercel
# این اسکریپت Environment Variables لازم برای Supabase را در Vercel تنظیم می‌کند

Write-Host "🚀 تنظیم خودکار Environment Variables در Vercel" -ForegroundColor Cyan
Write-Host ""

# اطلاعات از Supabase
$NEXT_PUBLIC_SUPABASE_URL = "https://xyhamvsnfsphqxvvksxs.supabase.co"
$NEXT_PUBLIC_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh5aGFtdnNuZnNwaHF4dnZrc3hzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE2ODIwODcsImV4cCI6MjA3NzI1ODA4N30.Xb5wk2ORQfcFAqr04lC_NpfMYOGfDkCvMcEGpnWoxSo"
$NEXT_PUBLIC_STORAGE_TYPE = "server"

# برای SUPABASE_SERVICE_ROLE_KEY نیاز به دریافت از کاربر است
Write-Host "⚠️  برای دریافت SUPABASE_SERVICE_ROLE_KEY:" -ForegroundColor Yellow
Write-Host "   1. برو به https://supabase.com/dashboard" -ForegroundColor Yellow
Write-Host "   2. پروژه 'retro-api' را انتخاب کن" -ForegroundColor Yellow
Write-Host "   3. به Settings > API برو" -ForegroundColor Yellow
Write-Host "   4. کلید 'service_role' را کپی کن" -ForegroundColor Yellow
Write-Host ""
$SUPABASE_SERVICE_ROLE_KEY = Read-Host -Prompt "لطفا SUPABASE_SERVICE_ROLE_KEY را وارد کن (یا Enter برای رد کردن)"

$targets = @("production", "preview", "development")

# تابع برای اضافه کردن env var
function Add-VercelEnv {
    param(
        [string]$Key,
        [string]$Value,
        [string]$Target
    )
    
    Write-Host "   اضافه کردن $Key برای $Target..." -ForegroundColor Gray -NoNewline
    $output = echo $Value | vercel env add $Key $Target 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host " ✓" -ForegroundColor Green
        return $true
    } else {
        if ($output -match "already exists" -or $output -match "already set") {
            Write-Host " (قبلاً تنظیم شده)" -ForegroundColor Yellow
            return $true
        } else {
            Write-Host " ✗" -ForegroundColor Red
            Write-Host "      خطا: $output" -ForegroundColor Red
            return $false
        }
    }
}

Write-Host "📝 در حال تنظیم Environment Variables..." -ForegroundColor Cyan
Write-Host ""

# 1. NEXT_PUBLIC_SUPABASE_URL
Write-Host "1️⃣ NEXT_PUBLIC_SUPABASE_URL" -ForegroundColor Green
foreach ($target in $targets) {
    Add-VercelEnv -Key "NEXT_PUBLIC_SUPABASE_URL" -Value $NEXT_PUBLIC_SUPABASE_URL -Target $target
}

# 2. NEXT_PUBLIC_SUPABASE_ANON_KEY
Write-Host "2️⃣ NEXT_PUBLIC_SUPABASE_ANON_KEY" -ForegroundColor Green
foreach ($target in $targets) {
    Add-VercelEnv -Key "NEXT_PUBLIC_SUPABASE_ANON_KEY" -Value $NEXT_PUBLIC_SUPABASE_ANON_KEY -Target $target
}

# 3. NEXT_PUBLIC_STORAGE_TYPE
Write-Host "3️⃣ NEXT_PUBLIC_STORAGE_TYPE" -ForegroundColor Green
foreach ($target in $targets) {
    Add-VercelEnv -Key "NEXT_PUBLIC_STORAGE_TYPE" -Value $NEXT_PUBLIC_STORAGE_TYPE -Target $target
}

# 4. SUPABASE_SERVICE_ROLE_KEY (اگر داده شد)
if ($SUPABASE_SERVICE_ROLE_KEY -and $SUPABASE_SERVICE_ROLE_KEY -ne "") {
    Write-Host "4️⃣ SUPABASE_SERVICE_ROLE_KEY" -ForegroundColor Green
    foreach ($target in $targets) {
        Add-VercelEnv -Key "SUPABASE_SERVICE_ROLE_KEY" -Value $SUPABASE_SERVICE_ROLE_KEY -Target $target
    }
} else {
    Write-Host "⚠️  SUPABASE_SERVICE_ROLE_KEY رد شد - باید بعداً اضافه شود" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "✅ تنظیم Environment Variables کامل شد!" -ForegroundColor Green
Write-Host ""
Write-Host "📌 مرحله بعدی:" -ForegroundColor Cyan
Write-Host "   1. اگر SUPABASE_SERVICE_ROLE_KEY را رد کردی، آن را از Supabase Dashboard بگیر و اضافه کن" -ForegroundColor White
Write-Host "   2. به Vercel Dashboard برو و آخرین deployment را Redeploy کن" -ForegroundColor White
Write-Host ""
Write-Host "یا برای deploy جدید:" -ForegroundColor Cyan
Write-Host "   git push" -ForegroundColor Yellow
Write-Host ""

