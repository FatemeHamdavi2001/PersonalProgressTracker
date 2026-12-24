export function readableFirebaseError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'این نام کاربری قبلاً ثبت شده است. نام دیگری انتخاب کنید.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'نام کاربری یا رمز ورود نادرست است.';
    case 'auth/weak-password':
      return 'رمز ورود ضعیف است. یک رمز حداقل ۶ کاراکتری انتخاب کنید.';
    case 'auth/password-does-not-meet-requirements':
      return 'رمز ورود باید شرایط امنیتی لازم را داشته باشد.';
    case 'auth/too-many-requests':
      return 'تلاش‌های ناموفق زیادی انجام شده است. لطفاً کمی بعد دوباره امتحان کنید.';
    case 'auth/operation-not-allowed':
      return 'ثبت‌نام با ایمیل و رمز عبور در Firebase فعال نیست. لطفاً با مدیر سیستم تماس بگیرید.';
    case 'auth/popup-closed-by-user':
      return 'پنجره ورود Google بسته شد. برای ادامه دوباره تلاش کنید.';
    case 'auth/popup-blocked':
      return 'مرورگر پنجره ورود Google را مسدود کرد. اجازه pop-up را برای این دامنه فعال کنید.';
    case 'auth/google-popup-timeout':
      return 'پنجره ورود Google پاسخی نداد. pop-up را ببندید و دوباره تلاش کنید.';
    case 'auth/account-exists-with-different-credential':
      return 'برای این ایمیل قبلاً حساب دیگری وجود دارد. با روش ورود قبلی وارد شوید.';
    case 'auth/network-request-failed':
    case 'unavailable':
    case 'deadline-exceeded':
      return 'ارتباط با سرویس احراز هویت برقرار نشد. اتصال اینترنت را بررسی و دوباره تلاش کنید.';
    case 'permission-denied':
      return 'دسترسی به اطلاعات حساب مجاز نیست. تنظیمات دسترسی Firebase باید بررسی شود.';
    case 'failed-precondition':
      return 'پیکربندی دیتابیس کامل نیست. لطفاً کمی بعد دوباره تلاش کنید.';
    case 'resource-exhausted':
      return 'ظرفیت موقت سرویس تکمیل شده است. لطفاً بعداً دوباره تلاش کنید.';
    case 'app/google-profile-sync-timeout':
      return 'ورود Google انجام شد، اما همگام‌سازی پروفایل زمان‌بر شد. لطفاً دوباره تلاش کنید.';
    case 'app/google-profile-sync-failed':
      return 'حساب Google ساخته شد، اما ذخیره پروفایل انجام نشد. اتصال و دسترسی Firestore باید بررسی شود.';
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
    case 'auth/unauthorized-domain':
      return 'تنظیمات اتصال برنامه به Firebase صحیح نیست. لطفاً با مدیر سیستم تماس بگیرید.';
    case 'auth/requires-recent-login':
      return 'برای این تغییر امنیتی، ابتدا دوباره وارد حساب شوید.';
    case 'auth/user-disabled':
      return 'این حساب غیرفعال شده است. لطفاً با مدیر سیستم تماس بگیرید.';
    case 'auth/invalid-email':
      return 'اطلاعات ورود معتبر نیست. نام کاربری را بررسی کنید.';
    case 'auth/internal-error':
      return 'Firebase با یک خطای داخلی مواجه شد. لطفاً دوباره تلاش کنید.';
    default:
      return 'عملیات احراز هویت انجام نشد. لطفاً دوباره تلاش کنید؛ اگر مشکل ادامه داشت با مدیر سیستم تماس بگیرید.';
  }
}
