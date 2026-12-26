import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  CalendarCheck,
  Crown,
  Flame,
  Footprints,
  Lock,
  Sparkles,
  Target,
  Timer,
  Trophy,
  Zap
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Activity, Goal } from '../types/tracker';
import { ColorThemeConfig } from '../types/theme';
import { Language, translations } from '../utils/translations';
import { BadgeIconName, computeGamificationStats } from '../utils/gamification';
import { getTehranTodayIso, toPersianDigits } from '../utils/jalali';

interface LevelProgressWidgetProps {
  activities: Activity[];
  goals: Goal[];
  activeTheme: ColorThemeConfig;
  lang?: Language;
}

const BADGE_ICONS: Record<BadgeIconName, LucideIcon> = {
  footprints: Footprints,
  flame: Flame,
  calendarCheck: CalendarCheck,
  crown: Crown,
  timer: Timer,
  target: Target,
  award: Award
};

export const LevelProgressWidget: React.FC<LevelProgressWidgetProps> = ({
  activities,
  goals,
  activeTheme,
  lang = 'fa'
}) => {
  const t = translations[lang] || translations.fa;
  const isFa = lang === 'fa';

  const stats = useMemo(() => computeGamificationStats({
    activities,
    goals,
    todayIso: getTehranTodayIso()
  }), [activities, goals]);

  const formatNumber = (value: number) => (isFa ? toPersianDigits(value) : String(value));
  const levelTitle = isFa ? stats.levelTitle.fa : stats.levelTitle.en;
  const unlockedCount = stats.badges.filter(badge => badge.unlocked).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut', delay: 0.05 }}
      className="relative flex h-full flex-col gap-4 overflow-hidden rounded-[1.35rem] border border-slate-700/60 bg-slate-900/70 p-5 shadow-xl sm:p-6"
    >
      <div className="pointer-events-none absolute inset-0 rounded-[1.35rem] bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-transparent" />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-slate-900/80 shadow-md ${activeTheme.textPrimary}`}>
            <Zap className="h-5 w-5 text-amber-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-100">{t.levelProgress}</h2>
            <p className="text-[11px] text-slate-400">{t.levelProgressSubtitle}</p>
          </div>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[10px] font-bold text-amber-300">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{formatNumber(unlockedCount)} / {formatNumber(stats.badges.length)}</span>
        </span>
      </div>

      {/* Level hero */}
      <div className="relative z-10 overflow-hidden rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-transparent p-4">
        <div className="flex items-center gap-4">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/40 bg-slate-950/60 shadow-lg">
            <span className="font-mono text-2xl font-black text-emerald-300">{formatNumber(stats.level)}</span>
            <span className="absolute -bottom-2 rounded-full border border-emerald-500/40 bg-slate-900 px-2 py-0.5 text-[9px] font-bold text-emerald-300">
              {t.level}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-bold text-slate-100">{levelTitle}</h3>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
              <span>{t.totalXp}:</span>
              <span className="font-mono text-sm font-bold text-amber-300">{formatNumber(stats.xp)}</span>
              <span className="text-slate-500">|</span>
              <span>
                {stats.xpToNextLevel > 0
                  ? `${formatNumber(stats.xpToNextLevel)} ${t.xpToNextLevel}`
                  : t.maxLevelReached}
              </span>
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
            <span>{t.level} {formatNumber(stats.level)}</span>
            <span className="font-mono text-emerald-300">{formatNumber(stats.levelProgressPercent)}٪</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full border border-slate-800 bg-slate-950/80">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${stats.levelProgressPercent}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-300"
            />
          </div>
          <div className="flex justify-between font-mono text-[9px] text-slate-500">
            <span>{formatNumber(stats.xpIntoLevel)} / {formatNumber(stats.xpForNextLevel - stats.xpForCurrentLevel)} XP</span>
            <span>{t.level} {formatNumber(stats.level + 1)}</span>
          </div>
        </div>
      </div>

      {/* Achievement badges */}
      <div className="relative z-10 flex-1">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <span>{t.achievements}</span>
          </h3>
          <span className="text-[10px] text-slate-500">
            {formatNumber(unlockedCount)} {t.unlocked} {isFa ? 'از' : 'of'} {formatNumber(stats.badges.length)}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {stats.badges.map(badge => {
            const Icon = BADGE_ICONS[badge.icon] || Award;
            const title = isFa ? badge.title.fa : badge.title.en;
            const description = isFa ? badge.description.fa : badge.description.en;
            const percent = badge.progress.percent;

            return (
              <motion.div
                key={badge.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className={`flex flex-col gap-2 rounded-xl border p-3 transition-colors ${
                  badge.unlocked
                    ? 'border-emerald-500/40 bg-emerald-500/10 shadow-[0_0_18px_rgba(16,185,129,0.12)]'
                    : 'border-slate-700/60 bg-slate-900/50 opacity-70'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      badge.unlocked
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                        : 'border-slate-700 bg-slate-800 text-slate-500'
                    }`}
                  >
                    {badge.unlocked ? <Icon className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className={`truncate text-[11px] font-bold ${badge.unlocked ? 'text-slate-100' : 'text-slate-400'}`}>
                        {title}
                      </h4>
                      {badge.unlocked && <Sparkles className="h-3 w-3 shrink-0 text-emerald-300" />}
                    </div>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">{description}</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-950/80">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        badge.unlocked ? 'bg-gradient-to-r from-emerald-400 to-teal-300' : 'bg-slate-600'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between font-mono text-[9px] text-slate-500">
                    <span>{t.badgeProgress}</span>
                    <span>{formatNumber(badge.progress.current)} / {formatNumber(badge.progress.target)}</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
