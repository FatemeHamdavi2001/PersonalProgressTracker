# تنظیم server-side Firebase Auth در Vercel

API چت پروژه توکن Firebase را سمت سرور اعتبارسنجی می‌کند. برای فعال شدن اعتبارسنجی token در Vercel، این دو متغیر را فقط در بخش **Production** پروژه Vercel اضافه کنید:

- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

مقدارها باید از Firebase Admin SDK service account گرفته شوند و هرگز نباید در Git، فایل `.env` commit‌شده یا چت قرار بگیرند. برای `FIREBASE_PRIVATE_KEY`، خط‌های جدید باید به شکل `\\n` در مقدار Environment Variable ذخیره شوند؛ کد سرور آن‌ها را به newline واقعی تبدیل می‌کند.

تا وقتی این دو متغیر تنظیم نشده‌اند، `/api/chat` عمداً برای tokenهای Firebase پاسخ معتبر نمی‌دهد و fail-closed باقی می‌ماند. این رفتار از اجرای API بدون احراز هویت جلوگیری می‌کند.

متغیرهای عمومی `VITE_FIREBASE_*` برای frontend کافی هستند و جایگزین credentialهای server-side نیستند.
