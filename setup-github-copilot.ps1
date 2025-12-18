# اسکریپت تنظیم GitHub Copilot و Git Authentication
# این اسکریپت به صورت خودکار تنظیمات لازم را انجام می‌دهد

Write-Host "🚀 شروع تنظیم GitHub Copilot و Git Authentication..." -ForegroundColor Cyan

# 1. تنظیم Git Credential Helper
Write-Host "`n📝 تنظیم Git Credential Helper..." -ForegroundColor Yellow
git config --global credential.helper manager-core
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Git Credential Helper تنظیم شد" -ForegroundColor Green
} else {
    Write-Host "❌ خطا در تنظیم Git Credential Helper" -ForegroundColor Red
}

# 2. فعال کردن GitHub Copilot در تنظیمات Cursor
Write-Host "`n📝 فعال کردن GitHub Copilot در تنظیمات Cursor..." -ForegroundColor Yellow

$settingsPath = "$env:APPDATA\Cursor\User\settings.json"
if (Test-Path $settingsPath) {
    $settings = Get-Content $settingsPath -Raw | ConvertFrom-Json
    
    # فعال کردن Copilot برای همه زبان‌ها
    if (-not $settings.'github.copilot.enable') {
        $settings | Add-Member -MemberType NoteProperty -Name 'github.copilot.enable' -Value @{
            "*" = $true
            "plaintext" = $true
            "markdown" = $true
            "scminput" = $true
        } -Force
    } else {
        $settings.'github.copilot.enable'.'*' = $true
        $settings.'github.copilot.enable'.'plaintext' = $true
        $settings.'github.copilot.enable'.'markdown' = $true
        $settings.'github.copilot.enable'.'scminput' = $true
    }
    
    # ذخیره تنظیمات
    $settings | ConvertTo-Json -Depth 10 | Set-Content $settingsPath
    Write-Host "✅ GitHub Copilot در تنظیمات Cursor فعال شد" -ForegroundColor Green
} else {
    Write-Host "⚠️ فایل تنظیمات Cursor پیدا نشد: $settingsPath" -ForegroundColor Yellow
}

# 3. نمایش توکن GitHub (که کاربر باید کپی کند)
Write-Host "`n🔑 توکن GitHub شما:" -ForegroundColor Cyan
Write-Host "ghp_GfUvIXboNWF1cQCvrvzrtuFF8JYygs3vFN1X" -ForegroundColor Yellow
Write-Host "`n⚠️ این توکن را کپی کنید - دیگر نمایش داده نمی‌شود!" -ForegroundColor Red

# 4. راهنمای نهایی
Write-Host "`n📋 مراحل بعدی:" -ForegroundColor Cyan
Write-Host "1. Cursor را باز کنید (یا اگر باز است، آن را بسته و دوباره باز کنید)" -ForegroundColor White
Write-Host "2. کلید Ctrl+Shift+P را بزنید" -ForegroundColor White
Write-Host "3. 'GitHub Copilot: Sign In' را تایپ کنید و Enter بزنید" -ForegroundColor White
Write-Host "4. در مرورگر که باز می‌شود، با حساب GitHub خود وارد شوید" -ForegroundColor White
Write-Host "5. اجازه دسترسی به GitHub Copilot را بدهید" -ForegroundColor White
Write-Host "`n✅ پس از انجام این مراحل، GitHub Copilot باید کار کند!" -ForegroundColor Green

Write-Host "`n✨ تنظیمات اولیه انجام شد!" -ForegroundColor Green
