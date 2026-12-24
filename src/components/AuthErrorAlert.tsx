import { AlertTriangle, RefreshCw, ShieldAlert, WifiOff, X } from 'lucide-react';
import { Language } from '../utils/translations';

interface AuthErrorAlertProps {
  message: string;
  lang: Language;
  onDismiss: () => void;
}

type AuthErrorKind = 'network' | 'configuration' | 'permission' | 'general';

function getErrorKind(message: string): AuthErrorKind {
  if (message.includes('ارتباط با سرویس')) return 'network';
  if (message.includes('تنظیمات اتصال') || message.includes('Firebase فعال نیست') || message.includes('پیکربندی دیتابیس')) {
    return 'configuration';
  }
  if (message.includes('دسترسی به اطلاعات')) return 'permission';
  return 'general';
}

export function AuthErrorAlert({ message, lang, onDismiss }: AuthErrorAlertProps) {
  const isFa = lang === 'fa';
  const kind = getErrorKind(message);
  const Icon = kind === 'network' ? WifiOff : kind === 'permission' || kind === 'configuration' ? ShieldAlert : AlertTriangle;

  const copy = {
    network: {
      faTitle: 'ارتباط با سرویس برقرار نشد',
      enTitle: 'Service connection failed',
      faHint: 'اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.',
      enHint: 'Check your internet connection and try again.'
    },
    configuration: {
      faTitle: 'نیاز به بررسی تنظیمات سیستم',
      enTitle: 'System configuration needs attention',
      faHint: 'این مشکل معمولاً از تنظیمات Firebase است؛ با مدیر سیستم تماس بگیرید.',
      enHint: 'This usually indicates a Firebase configuration issue. Contact the system administrator.'
    },
    permission: {
      faTitle: 'دسترسی به اطلاعات مجاز نیست',
      enTitle: 'Access to account data was denied',
      faHint: 'قوانین دسترسی Firebase باید بررسی شود.',
      enHint: 'The Firebase access rules need to be reviewed.'
    },
    general: {
      faTitle: 'ورود یا ثبت‌نام انجام نشد',
      enTitle: 'Sign-in or registration failed',
      faHint: 'اطلاعات را بررسی کنید و دوباره تلاش کنید.',
      enHint: 'Check your details and try again.'
    }
  }[kind];

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="mb-4 flex items-start gap-3 rounded-2xl border border-red-400/30 bg-gradient-to-br from-red-500/15 via-rose-500/10 to-slate-900/40 p-3.5 text-red-100 shadow-lg shadow-red-950/10"
    >
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-red-300/25 bg-red-400/15 text-red-300">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-black tracking-tight text-red-100">
          {isFa ? copy.faTitle : copy.enTitle}
        </p>
        <p className="mt-1 text-xs font-medium leading-relaxed text-red-200/90">{message}</p>
        <p className="mt-2 flex items-center gap-1.5 text-[10px] leading-relaxed text-red-200/70">
          <RefreshCw className="h-3 w-3 shrink-0" aria-hidden="true" />
          {isFa ? copy.faHint : copy.enHint}
        </p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded-lg p-1 text-red-200/60 transition-colors hover:bg-red-300/10 hover:text-red-100"
        aria-label={isFa ? 'بستن پیام خطا' : 'Dismiss error'}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
