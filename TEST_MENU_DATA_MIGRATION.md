# راهنمای تست: ذخیره مدیریت منو در Supabase

## ✅ کارهایی که انجام شد

1. ✅ `MenuDataContext.saveToStorage` به‌روزرسانی شد - حالا در Supabase هم ذخیره می‌کند
2. ✅ `MenuDataContext.loadFromStorage` به‌روزرسانی شد - اول از Supabase لود می‌کند
3. ✅ `confirmChanges` حالا async است و Supabase را هم ذخیره می‌کند

---

## 📋 داده‌هایی که ذخیره می‌شوند

وقتی روی "ذخیره" کلیک می‌کنی، این داده‌ها در Supabase ذخیره می‌شوند:

1. **navbarStyle** - سبک نمایش navbar (text-only, icon-only, icon-with-text)
2. **menuItems** - لیست کامل آیتم‌های منو
3. **categories** - دسته‌بندی‌های منو
4. **dessertsConfig** - تنظیمات بخش منو افقی (کیک و دسر)
5. **selectedTemplate** - تمپلیت انتخاب شده

---

## 🧪 تست: مدیریت منو عمودی و navbar

### 1. باز کردن ویرایشگر تم
- به `http://localhost:3001` برو
- لاگین کن
- ویرایشگر تم را باز کن

### 2. تغییر سبک navbar
- بخش "مدیریت منو عمودی و نوبار" را باز کن
- سبک navbar را تغییر بده (مثلاً از "فقط متن" به "متن و آیکن")
- یا تغییر دیگری در منو بده (مثلاً یک آیتم را edit کن)

### 3. ذخیره کردن
- در بخش بالای ویرایشگر تم، دکمه "ذخیره" را بزن
- یا اگر تغییرات unsaved هست، دکمه "ذخیره" در action buttons را بزن

### 4. بررسی Console
Console باید نشان دهد:
```
✅ Menu data saved to Supabase successfully
```

### 5. بررسی Supabase

#### از طریق SQL:
```sql
SELECT 
  key,
  updated_at,
  jsonb_array_length(value->'menuItems') as menu_items_count,
  jsonb_array_length(value->'categories') as categories_count,
  value->>'navbarStyle' as navbar_style,
  value->>'selectedTemplate' as selected_template,
  jsonb_pretty(value->'dessertsConfig') as desserts_config
FROM public.settings 
WHERE key = 'menu_data';
```

---

## 🧪 تست: مدیریت منو افقی (Desserts)

### 1. تغییر تنظیمات منو افقی
- بخش "مدیریت منوی افقی" را باز کن
- عنوان بخش را تغییر بده (مثلاً "کیک و دسر" به "دسرهای ویژه")
- یا توضیحات بخش را تغییر بده
- یا visibility را تغییر بده
- یا تنظیمات تخفیف را تغییر بده

### 2. ذخیره کردن
- دکمه "ذخیره" را بزن

### 3. بررسی
- Console بررسی کن
- Supabase بررسی کن

---

## ✅ چک‌لیست تست کامل

### Navbar Style:
- [ ] سبک navbar را تغییر دادم (text-only/icon-only/icon-with-text)
- [ ] روی "ذخیره" کلیک کردم
- [ ] Console نشان داد "✅ Menu data saved to Supabase successfully"
- [ ] در Supabase بررسی کردم که navbarStyle جدید ذخیره شده

### Menu Items:
- [ ] یک آیتم را edit کردم
- [ ] یک آیتم را حذف/اضافه کردم
- [ ] ترتیب آیتم‌ها را تغییر دادم
- [ ] ذخیره کردم
- [ ] در Supabase بررسی کردم که menuItems به‌روزرسانی شده

### Categories:
- [ ] یک category را edit کردم
- [ ] ترتیب categories را تغییر دادم
- [ ] ذخیره کردم
- [ ] در Supabase بررسی کردم

### Desserts Config:
- [ ] عنوان بخش desserts را تغییر دادم
- [ ] توضیحات را تغییر دادم
- [ ] visibility را تغییر دادم
- [ ] ذخیره کردم
- [ ] در Supabase بررسی کردم

### Refresh & Load:
- [ ] صفحه را refresh کردم
- [ ] Console نشان داد "✅ Menu data loaded from Supabase"
- [ ] همه تغییرات همچنان اعمال شده بودند

---

## 🔍 بررسی با SQL

### بررسی کامل menu_data:
```sql
SELECT 
  key,
  updated_at,
  jsonb_pretty(value) as full_menu_data
FROM public.settings 
WHERE key = 'menu_data';
```

### بررسی فقط navbarStyle:
```sql
SELECT 
  value->>'navbarStyle' as navbar_style,
  updated_at
FROM public.settings 
WHERE key = 'menu_data';
```

### بررسی تعداد آیتم‌ها:
```sql
SELECT 
  jsonb_array_length(value->'menuItems') as items_count,
  jsonb_array_length(value->'categories') as categories_count,
  updated_at
FROM public.settings 
WHERE key = 'menu_data';
```

---

## 📝 خلاصه

**همه بخش‌ها آماده هستند:**

1. ✅ **رنگ‌ها** - در `theme_data` ذخیره می‌شوند
2. ✅ **سربرگ** - در `theme_data` ذخیره می‌شود  
3. ✅ **مدیریت منو عمودی و navbar** - در `menu_data` ذخیره می‌شود
4. ✅ **مدیریت منو افقی** - در `menu_data` ذخیره می‌شود

**دو جدول در Supabase:**
- `settings` با `key = 'theme_data'` - برای theme (رنگ‌ها، سربرگ، typography, layout, effects)
- `settings` با `key = 'menu_data'` - برای menu data (menuItems, categories, navbarStyle, dessertsConfig, selectedTemplate)

---

**همه چیز آماده است! تست کن** 🚀














