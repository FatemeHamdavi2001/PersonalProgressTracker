import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CalendarDays, CalendarRange, Flame, Info, Trophy } from 'lucide-react';
import { Activity, Goal } from '../types/tracker';
import { ColorThemeConfig } from '../types/theme';
import { Language, translations } from '../utils/translations';
import { computeGamificationStats } from '../utils/gamification';
import { formatMinutesToHours, getTehranTodayIso, GREGORIAN_MONTH_NAMES, toPersianDigits } from '../utils/jalali';

interface ConsistencyHeatmapWidgetProps {
  activities: Activity[];
  goals?: Goal[];
  activeTheme: ColorThemeConfig;
  lang?: Language;
}

const FA_WEEKDAY_LABELS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
const EN_WEEKDAY_LABELS = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const HEATMAP_LEVELS = [0, 1, 2, 3, 4] as const;

function formatGregorianDisplay(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${GREGORIAN_MONTH_NAMES[month - 1]} ${day}, ${year}`;
}

export const ConsistencyHeatmapWidget: React.FC<ConsistencyHeatmapWidgetProps> = ({
  activities,
  goals = [],
  activeTheme,
  lang = 'fa'
}) => {
  const t = translations[lang] || translations.fa;
  const isFa = lang === 'fa';
  const [hoveredIso, setHoveredIso] = useState<string | null>(null);
  const [selectedIso, setSelectedIso] = useState<string | null>(null);

  const stats = useMemo(() => computeGamificationStats({
    activities,
    goals,
    todayIso: getTehranTodayIso()
  }), [activities, goals]);

  const activeIso = hoveredIso || selectedIso || stats.todayIso;
  const activeDay = stats.days.find(day => day.iso === activeIso) || stats.days[stats.days.length - 1];
  const weekdayLabels = isFa ? FA_WEEKDAY_LABELS : EN_WEEKDAY_LABELS;
  const formatNumber = (value: number) => (isFa ? toPersianDigits(value) : String(value));
  const formatMinutes = (minutes: number) => formatMinutesToHours(minutes, isFa ? 'fa' : 'en');

  const chips = [
    {
      id: 'current',
      icon: Flame,
      label: t.currentStreak,
      value: formatNumber(stats.currentStreak),
      suffix: t.dayUnit,
      accent: 'text-amber-300',
      iconBg: 'bg-amber-500/15 border-amber-500/30'
    },
    {
      id: 'best',
      icon: Trophy,
      label: t.bestStreak,
      value: formatNumber(stats.bestStreak),
      suffix: t.dayUnit,
      accent: 'text-emerald-300',
      iconBg: 'bg-emerald-500/15 border-emerald-500/30'
    },
    {
      id: 'active',
      icon: CalendarRange,
      label: t.activeDays,
      value: formatNumber(stats.activeDays),
      suffix: t.dayUnit,
      accent: 'text-teal-300',
      iconBg: 'bg-teal-500/15 border-teal-500/30'
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="relative flex h-full flex-col gap-4 overflow-hidden rounded-[1.35rem] border border-slate-700/60 bg-slate-900/70 p-5 shadow-xl sm:p-6"
    >
      <div className="pointer-events-none absolute inset-0 rounded-[1.35rem] bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent" />

      {/* Header */}
      <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-slate-900/80 shadow-md ${activeTheme.textPrimary}`}>
            <CalendarDays className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-100">{t.consistencyHeatmap}</h2>
            <p className="text-[11px] text-slate-400">{t.consistencySubtitle}</p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-bold text-emerald-300">
          <Flame className="h-3.5 w-3.5" />
          <span>{formatNumber(stats.totalActiveDays)} {t.dayUnit}</span>
        </span>
      </div>

      {/* Stat chips */}
      <div className="relative z-10 grid grid-cols-3 gap-2.5">
        {chips.map(chip => {
          const Icon = chip.icon;
          return (
            <div key={chip.id} className="flex items-center gap-2 rounded-xl border border-slate-700/50 bg-slate-900/60 p-2.5 sm:p-3">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${chip.iconBg} ${chip.accent}`}>
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[10px] text-slate-400">{chip.label}</p>
                <p className={`font-mono text-base font-bold leading-tight ${chip.accent}`}>
                  {chip.value}
                  <span className="ms-1 text-[10px] font-normal text-slate-400">{chip.suffix}</span>
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Heatmap grid */}
      <div className="relative z-10 min-w-0">
        <div className="heatmap-scroll overflow-x-auto pb-2">
          <div dir="ltr" className="inline-flex min-w-max items-start gap-1.5">
            <div className="grid grid-rows-7 gap-1">
              {weekdayLabels.map(label => (
                <span
                  key={label}
                  className="flex h-3 items-center justify-end pe-1 text-[8px] leading-none text-slate-500 sm:h-3.5"
                >
                  {label}
                </span>
              ))}
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-1">
              {Array.from({ length: stats.leadingEmptyDays }).map((_, index) => (
                <span key={`empty-${index}`} className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              ))}
              {stats.days.map(day => {
                const isActive = day.iso === activeIso;
                const isToday = day.iso === stats.todayIso;
                const dateLabel = isFa ? day.jalali : formatGregorianDisplay(day.iso);
                return (
                  <button
                    key={day.iso}
                    type="button"
                    onClick={() => setSelectedIso(day.iso)}
                    onMouseEnter={() => setHoveredIso(day.iso)}
                    onMouseLeave={() => setHoveredIso(null)}
                    onFocus={() => setHoveredIso(day.iso)}
                    onBlur={() => setHoveredIso(null)}
                    aria-label={`${dateLabel}: ${day.activityCount} ${t.activityUnit}, ${day.minutes} ${t.minutesLogged}`}
                    aria-pressed={selectedIso === day.iso}
                    className={`heatmap-cell heatmap-cell-level-${day.level} h-3 w-3 cursor-pointer rounded-[4px] transition-transform duration-150 hover:scale-125 focus:outline-none focus:ring-2 focus:ring-emerald-400/70 sm:h-3.5 sm:w-3.5 ${
                      isActive ? 'scale-110 ring-2 ring-emerald-300/90' : ''
                    } ${isToday ? 'ring-1 ring-slate-100/50' : ''}`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Legend and selected day summary */}
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/70 px-2.5 py-1.5 text-[10px]">
              <span className="font-bold text-slate-200">
                {isFa ? activeDay.jalali : formatGregorianDisplay(activeDay.iso)}
              </span>
              {activeDay.iso === stats.todayIso && (
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                  {t.today}
                </span>
              )}
              <span className="text-slate-500">|</span>
              <span className="text-slate-300">
                {activeDay.activityCount > 0
                  ? `${formatNumber(activeDay.activityCount)} ${t.activityUnit}`
                  : t.noActivityOnDay}
              </span>
              {activeDay.minutes > 0 && (
                <>
                  <span className="text-slate-500">|</span>
                  <span className={`font-mono font-bold ${activeTheme.textPrimary}`}>{formatMinutes(activeDay.minutes)}</span>
                </>
              )}
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
              <Info className="h-3 w-3" />
              {t.heatmapHint}
            </span>
          </div>

          <div className="flex items-center justify-end gap-1.5 text-[10px] text-slate-500">
            <span>{t.less}</span>
            {HEATMAP_LEVELS.map(level => (
              <span
                key={level}
                className={`heatmap-cell heatmap-cell-level-${level} h-2.5 w-2.5 rounded-[3px]`}
                aria-hidden="true"
              />
            ))}
            <span>{t.more}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
