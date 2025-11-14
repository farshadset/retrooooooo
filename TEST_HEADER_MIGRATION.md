# راهنمای تست: ذخیره سربرگ در Supabase

## ✅ وضعیت فعلی

بخش سربرگ **از قبل کار می‌کند**! چون:
- `updateHeader` از `updateTheme` استفاده می‌کند
- `updateTheme` به `setTheme` از ThemeContext وصل است
- `saveTheme` در ThemeContext همه theme (شامل header) را ذخیره می‌کند
- وقتی روی "ذخیره و اعمال" کلیک می‌کنی، همه theme (شامل header, colors, typography) در Supabase ذخیره می‌شود

---

## 🧪 تست کردن

### 1. باز کردن ویرایشگر تم
- به `http://localhost:3001` برو
- لاگین کن
- ویرایشگر تم را باز کن

### 2. تغییر تنظیمات سربرگ
- بخش "سربرگ" را باز کن
- نوع سربرگ را تغییر بده (مثلاً از "فقط متن" به "متن و لوگو")
- متن سربرگ را تغییر بده (مثلاً "RETRO" را به "کافه رترو" تغییر بده)
- یا لوگو را آپلود کن

### 3. ذخیره کردن
- روی دکمه "ذخیره و اعمال" کلیک کن

### 4. بررسی Console
Console باید نشان دهد:
```
✅ Theme saved to Supabase successfully
```

### 5. بررسی Supabase

#### از طریق SQL:
```sql
SELECT 
  key,
  value->'header'->>'type' as header_type,
  value->'header'->>'title' as header_title,
  value->'header'->>'logoUrl' as header_logo_url,
  value->'header'->>'showBackground' as show_background,
  value->'header'->>'backgroundHeight' as background_height,
  updated_at
FROM public.settings 
WHERE key = 'theme_data';
```

#### از طریق Dashboard:
1. برو به Supabase Dashboard > Table Editor > settings
2. رکورد با `key = 'theme_data'` را باز کن
3. `value->header` را بررسی کن

---

## ✅ چک‌لیست تست سربرگ

- [ ] نوع سربرگ را تغییر دادم (text/logo/textAndLogo)
- [ ] متن سربرگ را تغییر دادم
- [ ] لوگو را آپلود کردم (یا تغییر دادم)
- [ ] روی "ذخیره و اعمال" کلیک کردم
- [ ] Console نشان داد "✅ Theme saved to Supabase successfully"
- [ ] در Supabase بررسی کردم که header config جدید ذخیره شده
- [ ] صفحه را refresh کردم و تغییرات همچنان اعمال شده بودند

---

## 📝 خلاصه

**خبر خوب:** سربرگ از قبل کار می‌کند! چون همه بخش‌های theme (colors, header, typography, layout, effects) در یک object ذخیره می‌شوند و وقتی `saveTheme` صدا زده می‌شود، همه theme کامل در Supabase ذخیره می‌شود.

**نیازی به تغییر کد نیست** - فقط تست کن و مطمئن شو که کار می‌کند!

---

## 🚀 آماده برای ادامه

بعد از تست سربرگ، می‌توانیم برویم سراغ:
1. ✅ رنگ‌ها - کامل شد
2. ✅ سربرگ - آماده تست (کد کامل است)
3. ⏭️ مدیریت منو عمودی و navbar
4. ⏭️ مدیریت منو افقی














