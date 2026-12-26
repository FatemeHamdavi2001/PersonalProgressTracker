import type { Activity, Goal } from '../types/tracker';
import { g2j, getTehranTodayIso, toPersianDigits } from './jalali';

export type HeatmapLevel = 0 | 1 | 2 | 3 | 4;
export type GamificationLang = 'fa' | 'en';
export type BadgeIconName = 'footprints' | 'flame' | 'calendarCheck' | 'crown' | 'timer' | 'target' | 'award';

export interface LocalizedText {
  fa: string;
  en: string;
}

export interface HeatmapDay {
  iso: string;
  jalali: string;
  /** 0 = Saturday (start of the Persian week), 6 = Friday */
  weekday: number;
  minutes: number;
  activityCount: number;
  level: HeatmapLevel;
}

export interface AchievementBadge {
  id: string;
  icon: BadgeIconName;
  title: LocalizedText;
  description: LocalizedText;
  unlocked: boolean;
  progress: {
    current: number;
    target: number;
    percent: number;
  };
}

export interface GamificationInput {
  activities: Activity[];
  goals?: Goal[];
  todayIso?: string;
  days?: number;
}

export interface GamificationStats {
  todayIso: string;
  windowDays: number;
  days: HeatmapDay[];
  leadingEmptyDays: number;
  currentStreak: number;
  bestStreak: number;
  /** Active days inside the visible heatmap window. */
  activeDays: number;
  /** Active days across the whole history. */
  totalActiveDays: number;
  totalMinutes: number;
  todayMinutes: number;
  totalActivities: number;
  completedGoals: number;
  totalGoals: number;
  xp: number;
  level: number;
  levelTitle: LocalizedText;
  xpIntoLevel: number;
  xpForCurrentLevel: number;
  xpForNextLevel: number;
  xpToNextLevel: number;
  levelProgressPercent: number;
  badges: AchievementBadge[];
}

export const DEFAULT_HEATMAP_DAYS = 112;

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Normalize an activity date to YYYY-MM-DD, or null when it is not a real date. */
export function normalizeIsoDate(value: string | undefined | null): string | null {
  if (typeof value !== 'string') return null;
  const candidate = value.trim().slice(0, 10).replace(/\//g, '-');
  const match = ISO_DATE_PATTERN.exec(candidate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return candidate;
}

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

export function addDaysIso(iso: string, delta: number): string {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + delta));
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

/** Whole-day difference: a minus b. */
export function diffDaysIso(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(ay, am - 1, ad) - Date.UTC(by, bm - 1, bd)) / 86400000);
}

/** Weekday index where 0 is Saturday (Persian week start) and 6 is Friday. */
export function getWeekdayIndex(iso: string): number {
  const [year, month, day] = iso.split('-').map(Number);
  return (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 1) % 7;
}

export function isoToJalaliDisplay(iso: string, usePersianDigits = true): string {
  const [year, month, day] = iso.split('-').map(Number);
  const [jy, jm, jd] = g2j(year, month, day);
  const formatted = `${jy}/${pad2(jm)}/${pad2(jd)}`;
  return usePersianDigits ? toPersianDigits(formatted) : formatted;
}

export function getIntensityLevel(minutes: number): HeatmapLevel {
  if (!Number.isFinite(minutes) || minutes <= 0) return 0;
  if (minutes < 30) return 1;
  if (minutes < 60) return 2;
  if (minutes < 120) return 3;
  return 4;
}

/** Progress percent of a goal using the same rules as the progress summary widget. */
export function getGoalProgressPercent(goal: Goal, activities: Activity[]): number {
  const linked = activities.filter(activity => activity.goalId === goal.id);

  if (goal.trackingMethod === 'days_remaining' && goal.targetDays && goal.targetDays > 0) {
    const loggedDays = new Set(
      linked
        .map(activity => normalizeIsoDate(activity.date))
        .filter((date): date is string => Boolean(date))
    ).size;
    return Math.min(Math.round((loggedDays / goal.targetDays) * 100), 100);
  }

  const loggedHours = linked.reduce((sum, activity) => {
    const duration = Number(activity.duration);
    return sum + (Number.isFinite(duration) && duration > 0 ? duration : 0) / 60;
  }, 0);
  const baselineHours = Math.max(0, Number(goal.currentHours) || 0);
  const totalHours = Math.max(loggedHours, baselineHours);
  const target = Number(goal.targetHours) > 0 ? Number(goal.targetHours) : 1;
  return Math.min(Math.round((totalHours / target) * 100), 100);
}

/** Cumulative XP needed to reach a level. Level 1 starts at 0 XP. */
export function xpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 50 * safeLevel * (safeLevel - 1);
}

export function getLevelFromXp(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  while (xpRequiredForLevel(level + 1) <= safeXp && level < 999) {
    level += 1;
  }
  return level;
}

const LEVEL_TITLES: Array<{ minLevel: number; title: LocalizedText }> = [
  { minLevel: 6, title: { fa: 'افسانه استمرار', en: 'Consistency Legend' } },
  { minLevel: 5, title: { fa: 'قله‌نشین', en: 'Peak Performer' } },
  { minLevel: 4, title: { fa: 'متمرکز و پیگیر', en: 'Focused Achiever' } },
  { minLevel: 3, title: { fa: 'پایدار', en: 'Steady Builder' } },
  { minLevel: 2, title: { fa: 'پیگیر', en: 'Momentum Seeker' } },
  { minLevel: 1, title: { fa: 'شروع‌کننده', en: 'First Stepper' } }
];

export function getLevelTitle(level: number): LocalizedText {
  const found = LEVEL_TITLES.find(item => level >= item.minLevel);
  return found ? found.title : LEVEL_TITLES[LEVEL_TITLES.length - 1].title;
}

export function calculateXp(params: {
  totalMinutes: number;
  totalActiveDays: number;
  completedGoals: number;
}): number {
  const minutes = Math.max(0, Math.floor(params.totalMinutes));
  const activeDays = Math.max(0, Math.floor(params.totalActiveDays));
  const completedGoals = Math.max(0, Math.floor(params.completedGoals));
  return Math.floor(minutes / 5) + activeDays * 15 + completedGoals * 50;
}

function makeBadge(
  id: string,
  icon: BadgeIconName,
  title: LocalizedText,
  description: LocalizedText,
  current: number,
  target: number
): AchievementBadge {
  const safeTarget = Math.max(1, Math.floor(target));
  const clampedCurrent = Math.max(0, Math.min(Math.floor(current), safeTarget));
  return {
    id,
    icon,
    title,
    description,
    unlocked: clampedCurrent >= safeTarget,
    progress: {
      current: clampedCurrent,
      target: safeTarget,
      percent: Math.round((clampedCurrent / safeTarget) * 100)
    }
  };
}

export function computeGamificationStats(input: GamificationInput): GamificationStats {
  const activities = Array.isArray(input.activities) ? input.activities : [];
  const goals = Array.isArray(input.goals) ? input.goals : [];
  const windowDays = Math.max(7, Math.floor(input.days || DEFAULT_HEATMAP_DAYS));
  const todayIso = normalizeIsoDate(input.todayIso) || getTehranTodayIso();

  const minutesByDate = new Map<string, number>();
  const countByDate = new Map<string, number>();
  let totalMinutes = 0;

  for (const activity of activities) {
    if (!activity) continue;
    const rawDuration = Number(activity.duration);
    const duration = Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 0;
    totalMinutes += duration;

    const iso = normalizeIsoDate(activity.date);
    if (!iso) continue;
    minutesByDate.set(iso, (minutesByDate.get(iso) || 0) + duration);
    countByDate.set(iso, (countByDate.get(iso) || 0) + 1);
  }
  totalMinutes = Math.round(totalMinutes);

  const activeDates = new Set<string>(countByDate.keys());
  const sortedActiveDates = [...activeDates].sort();

  let bestStreak = 0;
  let runningStreak = 0;
  let previousIso: string | null = null;
  for (const iso of sortedActiveDates) {
    if (previousIso && diffDaysIso(iso, previousIso) === 1) {
      runningStreak += 1;
    } else {
      runningStreak = 1;
    }
    if (runningStreak > bestStreak) bestStreak = runningStreak;
    previousIso = iso;
  }

  // Today may still be in progress, so a streak stays alive when yesterday was active.
  let currentStreak = 0;
  let cursor = activeDates.has(todayIso) ? todayIso : addDaysIso(todayIso, -1);
  while (activeDates.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysIso(cursor, -1);
  }

  const days: HeatmapDay[] = [];
  for (let index = windowDays - 1; index >= 0; index -= 1) {
    const iso = addDaysIso(todayIso, -index);
    const minutes = minutesByDate.get(iso) || 0;
    days.push({
      iso,
      jalali: isoToJalaliDisplay(iso),
      weekday: getWeekdayIndex(iso),
      minutes: Math.round(minutes),
      activityCount: countByDate.get(iso) || 0,
      level: getIntensityLevel(minutes)
    });
  }

  const leadingEmptyDays = days.length > 0 ? days[0].weekday : 0;
  const activeDays = days.filter(day => day.activityCount > 0).length;
  const todayMinutes = Math.round(minutesByDate.get(todayIso) || 0);

  let maxDayMinutes = 0;
  for (const minutes of minutesByDate.values()) {
    if (minutes > maxDayMinutes) maxDayMinutes = minutes;
  }

  const completedGoals = goals.filter(goal => getGoalProgressPercent(goal, activities) >= 100).length;

  const xp = calculateXp({
    totalMinutes,
    totalActiveDays: activeDates.size,
    completedGoals
  });
  const level = getLevelFromXp(xp);
  const xpForCurrentLevel = xpRequiredForLevel(level);
  const xpForNextLevel = xpRequiredForLevel(level + 1);
  const xpIntoLevel = xp - xpForCurrentLevel;
  const xpToNextLevel = xpForNextLevel - xp;
  const levelSpan = Math.max(1, xpForNextLevel - xpForCurrentLevel);
  const levelProgressPercent = Math.min(100, Math.round((xpIntoLevel / levelSpan) * 100));

  const badges: AchievementBadge[] = [
    makeBadge(
      'first_step',
      'footprints',
      { fa: 'اولین قدم', en: 'First Step' },
      { fa: 'اولین فعالیتت را ثبت کن و مسیر را شروع کن.', en: 'Log your first activity and start the journey.' },
      activities.length,
      1
    ),
    makeBadge(
      'spark_3',
      'flame',
      { fa: 'جرقه سه‌روزه', en: '3-Day Spark' },
      { fa: 'سه روز پیاپی فعالیت ثبت کن.', en: 'Log activity three days in a row.' },
      bestStreak,
      3
    ),
    makeBadge(
      'streak_7',
      'calendarCheck',
      { fa: 'هفته بی‌نقص', en: '7-Day Streak' },
      { fa: 'هفت روز پیاپی بدون توقف ادامه بده.', en: 'Keep going seven days in a row.' },
      bestStreak,
      7
    ),
    makeBadge(
      'habit_30',
      'crown',
      { fa: 'عادت سی‌روزه', en: '30-Day Habit' },
      { fa: 'سی روز پیاپی، عادت را برای همیشه ماندگار کن.', en: 'Thirty days in a row turns effort into habit.' },
      bestStreak,
      30
    ),
    makeBadge(
      'deep_focus',
      'timer',
      { fa: 'تمرکز عمیق', en: 'Deep Focus' },
      { fa: 'در یک روز ۱۲۰ دقیقه فعالیت ثبت کن.', en: 'Log 120 minutes of activity in a single day.' },
      maxDayMinutes,
      120
    ),
    makeBadge(
      'goal_finisher',
      'target',
      { fa: 'فاتح هدف', en: 'Goal Finisher' },
      { fa: 'حداقل یک هدف را به صد درصد برسان.', en: 'Bring at least one goal to 100 percent.' },
      completedGoals,
      1
    ),
    makeBadge(
      'consistent_builder',
      'award',
      { fa: 'سازنده پیوسته', en: 'Consistent Builder' },
      { fa: 'در ۲۰ روز مختلف فعالیت داشته باش.', en: 'Stay active on 20 different days.' },
      activeDates.size,
      20
    )
  ];

  return {
    todayIso,
    windowDays,
    days,
    leadingEmptyDays,
    currentStreak,
    bestStreak,
    activeDays,
    totalActiveDays: activeDates.size,
    totalMinutes,
    todayMinutes,
    totalActivities: activities.length,
    completedGoals,
    totalGoals: goals.length,
    xp,
    level,
    levelTitle: getLevelTitle(level),
    xpIntoLevel,
    xpForCurrentLevel,
    xpForNextLevel,
    xpToNextLevel,
    levelProgressPercent,
    badges
  };
}
