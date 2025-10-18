<!-- f2f338dd-bd71-4934-bb3a-0acde78e5baf 4363942d-f070-41cc-aaf8-7628041e14cc -->
# اعمال استایل Glass Radio Group به انتخاب سبک نمایش نوبار

## تغییرات مورد نیاز

### فایل: `src/components/admin/theme-editor.tsx`

در بخش "انتخاب سبک نمایش نوبار" (خطوط 1319-1382):

**ساختار فعلی:**

- استفاده از inline styles با background و blur
- label ها با className شرطی برای تغییر رنگ به آبی
- رنگ انتخاب شده: `text-blue-600`
- رنگ عادی: `text-black`

**ساختار جدید (مشابه انتخاب نوع سربرگ):**

```jsx
<div className="glass-radio-group">
  <input id="glass-navbar-text" ... />
  <label htmlFor="glass-navbar-text">فقط متن</label>
  
  <input id="glass-navbar-icon" ... />
  <label htmlFor="glass-navbar-icon">فقط آیکن</label>
  
  <input id="glass-navbar-icon-text" ... />
  <label htmlFor="glass-navbar-icon-text">متن و آیکن</label>
</div>
```

**تغییرات:**

1. تغییر `<div className="flex p-3 ...">` به `<div className="glass-radio-group">`
2. حذف inline styles
3. تغییر ID ها از `radio-navbar-*` به `glass-navbar-*`
4. حذف `className="hidden"` از input ها (این در CSS glass-radio-group است)
5. حذف className شرطی از label ها
6. ترتیب: هر input بلافاصله قبل از label مربوطه‌اش

## نتیجه

- استایل یکسان برای هر دو بخش (نوع سربرگ و سبک نوبار)
- رنگ سبز برای گزینه انتخاب شده
- رنگ عادی (مشکی/سفید) برای گزینه‌های انتخاب نشده