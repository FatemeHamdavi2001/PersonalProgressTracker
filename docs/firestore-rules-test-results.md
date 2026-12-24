# نتایج تست Firestore Rules

تاریخ اجرای تست‌ها: 2026-12-24
محیط: Firebase Firestore Rules Playground پروژه `sustained-flames-kf6jr`

## تست‌های اجراشده

| سناریو | تنظیمات | نتیجه | نوع نتیجه |
|---|---|---|---|
| خواندن پروفایل بدون احراز هویت | `get /users/test-user`, unauthenticated | Deny | تست واقعی Rules Playground |
| خواندن پروفایل خود کاربر | `get /users/test-user`, authenticated, UID=`test-user` | Allow | تست واقعی Rules Playground |
| خواندن پروفایل کاربر دیگر | `get /users/another-user`, authenticated, UID=`test-user` | Deny | تست واقعی Rules Playground |

## استدلال سناریوهای باقی‌مانده

- `list /users` برای کاربر عادی باید Deny شود؛ Rule فقط `hasAdminRole()` را مجاز می‌کند.
- `get /usernames/{username}` برای کاربر احرازنشده باید Allow شود؛ Rule این خواندن را عمومی کرده است.
- `list /usernames` برای کاربر عادی باید Deny شود؛ Rule فقط `hasAdminRole()` را مجاز می‌کند.
- ساخت سند `/users/{uid}` با `role == 'admin'` از سمت client باید Deny شود؛ Rule ساخت client را صریحاً به `role == 'user'` محدود کرده است.
- دسترسی admin هنوز باید با UID واقعی admin در کنسول تست شود؛ UID در چت ثبت نمی‌شود و داده‌ای حذف یا تغییر داده نشده است.
