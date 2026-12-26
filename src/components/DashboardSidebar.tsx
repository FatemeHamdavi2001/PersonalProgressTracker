import { AnimatePresence, motion } from 'motion/react';
import { BarChart3, Compass, Flame, Home, ListTodo, Palette, Route, Target, X } from 'lucide-react';
import { Language } from '../utils/translations';
import { ColorThemeConfig } from '../types/theme';

interface DashboardSidebarProps {
  lang: Language;
  activeSection: string;
  isOpen: boolean;
  activeTheme: ColorThemeConfig;
  userName?: string;
  onNavigate: (sectionId: string) => void;
  onClose: () => void;
  onOpenThemeMenu: () => void;
}

const navItems = [
  { id: 'overview', target: 'overview', icon: Home, fa: 'نمای کلی', en: 'Overview' },
  { id: 'consistency', target: 'consistency', icon: Flame, fa: 'استمرار و سطح', en: 'Streaks & Level' },
  { id: 'focus', target: 'overview', icon: Compass, fa: 'تمرکز امروز', en: 'Today focus' },
  { id: 'goals', target: 'goals', icon: Target, fa: 'اهداف', en: 'Goals' },
  { id: 'activities', target: 'activities', icon: ListTodo, fa: 'فعالیت‌ها', en: 'Activities' },
  { id: 'insights', target: 'insights', icon: BarChart3, fa: 'گزارش پیشرفت', en: 'Insights' }
];

export function DashboardSidebar({
  lang,
  activeSection,
  isOpen,
  activeTheme,
  userName,
  onNavigate,
  onClose,
  onOpenThemeMenu
}: DashboardSidebarProps) {
  const isFa = lang === 'fa';

  const content = (
    <aside className="dashboard-sidebar flex h-full min-h-[calc(100vh-3rem)] w-[248px] shrink-0 flex-col border border-slate-700/60 bg-slate-900/80 p-4 shadow-xl backdrop-blur-xl">
      <div className="flex items-start justify-between gap-3 border-b border-slate-700/60 pb-5">
        <button type="button" onClick={() => onNavigate('overview')} className="flex items-start gap-3 text-right cursor-pointer">
          <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${activeTheme.badgeBg} ${activeTheme.textPrimary} border ${activeTheme.badgeBorder}`}>
            <Route className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-bold leading-tight text-slate-100">Personal</span>
            <span className="block text-base font-bold leading-tight text-slate-100">ProgressTracker</span>
            <span className="mt-1 block text-[10px] text-slate-400">{isFa ? 'قدم‌های کوچک، پیشرفت واقعی' : 'Small steps, meaningful progress'}</span>
          </span>
        </button>
        <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:text-slate-100 md:hidden" aria-label={isFa ? 'بستن منو' : 'Close menu'}>
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="mt-6 space-y-1.5" aria-label={isFa ? 'ناوبری اصلی' : 'Main navigation'}>
        {navItems.map(({ id, target, icon: Icon, fa, en }) => {
          const isActive = activeSection === id || (id === 'overview' && activeSection === '');
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(target)}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                isActive
                  ? `${activeTheme.badgeBg} ${activeTheme.textLight} border ${activeTheme.badgeBorder}`
                  : 'border border-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? activeTheme.textPrimary : 'text-slate-500 group-hover:text-slate-300'}`} />
              <span>{isFa ? fa : en}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3 pt-8">
        <div className="border-t border-slate-700/60 pt-4">
          <p className="text-[10px] uppercase tracking-[0.22em] text-slate-500">{isFa ? 'مسیر تو' : 'Your path'}</p>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">{isFa ? 'پیشرفت همیشه پر سر و صدا نیست؛ اما هر قدم مهم است.' : 'Progress is quiet. Every consistent step still counts.'}</p>
        </div>
        <button
          type="button"
          onClick={onOpenThemeMenu}
          className="flex w-full items-center gap-3 rounded-xl border border-slate-700/60 bg-slate-800/60 px-3 py-2.5 text-xs font-bold text-slate-300 transition-colors hover:bg-slate-800 cursor-pointer"
        >
          <Palette className={`h-4 w-4 ${activeTheme.textPrimary}`} />
          <span>{isFa ? 'تغییر ظاهر' : 'Appearance'}</span>
        </button>
        <div className="flex items-center gap-2 border-t border-slate-700/60 pt-3">
          <span className={`flex h-8 w-8 items-center justify-center rounded-full ${activeTheme.badgeBg} ${activeTheme.textPrimary} border ${activeTheme.badgeBorder} text-xs font-bold`}>
            {(userName || 'U').charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0 truncate text-xs font-bold text-slate-300">{userName || (isFa ? 'کاربر' : 'User')}</span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block">{content}</div>
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.button
              type="button"
              aria-label={isFa ? 'بستن منو' : 'Close menu'}
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.div
              className="fixed inset-y-0 start-0 z-50 p-3 lg:hidden"
              initial={{ opacity: 0, x: isFa ? 24 : -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isFa ? 24 : -24 }}
            >
              {content}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
