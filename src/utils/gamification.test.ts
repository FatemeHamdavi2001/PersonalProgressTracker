import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Activity, Goal } from '../types/tracker';
import {
  DEFAULT_HEATMAP_DAYS,
  addDaysIso,
  calculateXp,
  computeGamificationStats,
  diffDaysIso,
  getGoalProgressPercent,
  getIntensityLevel,
  getLevelFromXp,
  getLevelTitle,
  getWeekdayIndex,
  isoToJalaliDisplay,
  normalizeIsoDate,
  xpRequiredForLevel
} from './gamification';

const TODAY = '2026-12-27';

let activityCounter = 0;

function activity(date: string, duration: number, extra: Partial<Activity> = {}): Activity {
  activityCounter += 1;
  return {
    id: `act-${activityCounter}`,
    title: 'Study',
    duration,
    date,
    jalaliDate: '',
    ...extra
  };
}

function goal(extra: Partial<Goal> = {}): Goal {
  return {
    id: 'goal-1',
    title: 'Final project',
    targetHours: 50,
    currentHours: 0,
    ...extra
  };
}

describe('gamification helpers', () => {
  it('converts intensity minutes to levels 0 to 4', () => {
    assert.equal(getIntensityLevel(0), 0);
    assert.equal(getIntensityLevel(-5), 0);
    assert.equal(getIntensityLevel(1), 1);
    assert.equal(getIntensityLevel(29), 1);
    assert.equal(getIntensityLevel(30), 2);
    assert.equal(getIntensityLevel(59), 2);
    assert.equal(getIntensityLevel(60), 3);
    assert.equal(getIntensityLevel(119), 3);
    assert.equal(getIntensityLevel(120), 4);
    assert.equal(getIntensityLevel(500), 4);
  });

  it('normalizes valid ISO dates and rejects impossible ones', () => {
    assert.equal(normalizeIsoDate('2026-12-27'), '2026-12-27');
    assert.equal(normalizeIsoDate('2026/12/27'), '2026-12-27');
    assert.equal(normalizeIsoDate('2026-02-30'), null);
    assert.equal(normalizeIsoDate('not-a-date'), null);
    assert.equal(normalizeIsoDate(undefined), null);
  });

  it('does date arithmetic across month boundaries without timezone drift', () => {
    assert.equal(addDaysIso('2026-12-31', 1), '2027-01-01');
    assert.equal(addDaysIso('2026-03-01', -1), '2026-02-28');
    assert.equal(diffDaysIso('2026-12-27', '2026-12-25'), 2);
    assert.equal(diffDaysIso('2026-12-25', '2026-12-27'), -2);
  });

  it('starts the Persian week on Saturday', () => {
    // 2026-12-26 is a Saturday.
    assert.equal(getWeekdayIndex('2026-12-26'), 0);
    // 2026-12-27 is a Sunday.
    assert.equal(getWeekdayIndex('2026-12-27'), 1);
    // 2027-01-01 is a Friday.
    assert.equal(getWeekdayIndex('2027-01-01'), 6);
  });

  it('formats Jalali display dates', () => {
    assert.equal(isoToJalaliDisplay('2026-12-27', false), '1405/10/06');
    assert.match(isoToJalaliDisplay('2026-12-27'), /[۰-۹]/);
  });

  it('maps XP to levels with a growing curve', () => {
    assert.equal(xpRequiredForLevel(1), 0);
    assert.equal(xpRequiredForLevel(2), 100);
    assert.equal(xpRequiredForLevel(3), 300);
    assert.equal(xpRequiredForLevel(4), 600);
    assert.equal(xpRequiredForLevel(5), 1000);
    assert.equal(getLevelFromXp(0), 1);
    assert.equal(getLevelFromXp(99), 1);
    assert.equal(getLevelFromXp(100), 2);
    assert.equal(getLevelFromXp(299), 2);
    assert.equal(getLevelFromXp(300), 3);
    assert.equal(getLevelFromXp(599), 3);
    assert.equal(getLevelFromXp(600), 4);
    assert.equal(getLevelFromXp(999), 4);
    assert.equal(getLevelFromXp(1000), 5);
    assert.equal(getLevelFromXp(10000), 14);
  });

  it('returns bilingual level titles', () => {
    assert.equal(getLevelTitle(1).fa, 'شروع‌کننده');
    assert.equal(getLevelTitle(1).en, 'First Stepper');
    assert.equal(getLevelTitle(3).fa, 'پایدار');
    assert.equal(getLevelTitle(6).en, 'Consistency Legend');
    assert.equal(getLevelTitle(99).fa, 'افسانه استمرار');
  });

  it('calculates XP from minutes, active days, and completed goals', () => {
    assert.equal(calculateXp({ totalMinutes: 0, totalActiveDays: 0, completedGoals: 0 }), 0);
    assert.equal(calculateXp({ totalMinutes: 55, totalActiveDays: 1, completedGoals: 0 }), 26);
    assert.equal(calculateXp({ totalMinutes: 110, totalActiveDays: 3, completedGoals: 1 }), 117);
    assert.equal(calculateXp({ totalMinutes: -50, totalActiveDays: -2, completedGoals: -1 }), 0);
  });

  it('computes goal progress the same way as the summary widget', () => {
    const activities = [activity('2026-12-27', 600, { goalId: 'goal-1' })];
    assert.equal(getGoalProgressPercent(goal({ targetHours: 20 }), activities), 50);
    assert.equal(getGoalProgressPercent(goal({ targetHours: 40 }), activities), 25);
    assert.equal(getGoalProgressPercent(goal({ targetHours: 40, currentHours: 40 }), activities), 100);
    assert.equal(getGoalProgressPercent(goal({ targetHours: 0 }), activities), 100);
  });

  it('supports days_remaining goals', () => {
    const activities = [
      activity('2026-12-25', 10, { goalId: 'goal-days' }),
      activity('2026-12-26', 10, { goalId: 'goal-days' }),
      activity('2026-12-27', 10, { goalId: 'goal-days' }),
      activity('2026-12-27', 10, { goalId: 'goal-days' })
    ];
    const daysGoal = goal({ id: 'goal-days', trackingMethod: 'days_remaining', targetDays: 3, targetHours: 90 });
    assert.equal(getGoalProgressPercent(daysGoal, activities), 100);
  });
});

describe('computeGamificationStats', () => {
  it('returns a clean empty state for a new user', () => {
    const stats = computeGamificationStats({ activities: [], goals: [], todayIso: TODAY });

    assert.equal(stats.windowDays, DEFAULT_HEATMAP_DAYS);
    assert.equal(stats.days.length, DEFAULT_HEATMAP_DAYS);
    assert.equal(stats.days[stats.days.length - 1].iso, TODAY);
    assert.ok(stats.days.every(day => day.level === 0 && day.minutes === 0 && day.activityCount === 0));

    assert.equal(stats.currentStreak, 0);
    assert.equal(stats.bestStreak, 0);
    assert.equal(stats.activeDays, 0);
    assert.equal(stats.totalActiveDays, 0);
    assert.equal(stats.totalMinutes, 0);
    assert.equal(stats.todayMinutes, 0);
    assert.equal(stats.totalActivities, 0);
    assert.equal(stats.completedGoals, 0);
    assert.equal(stats.totalGoals, 0);

    assert.equal(stats.xp, 0);
    assert.equal(stats.level, 1);
    assert.equal(stats.levelTitle.fa, 'شروع‌کننده');
    assert.equal(stats.levelTitle.en, 'First Stepper');
    assert.equal(stats.levelProgressPercent, 0);
    assert.equal(stats.xpIntoLevel, 0);
    assert.equal(stats.xpForCurrentLevel, 0);
    assert.equal(stats.xpForNextLevel, 100);
    assert.equal(stats.xpToNextLevel, 100);

    assert.equal(stats.badges.length, 7);
    assert.ok(stats.badges.every(badge => !badge.unlocked));
    assert.ok(stats.badges.every(badge => badge.progress.current === 0));
    assert.deepEqual(stats.badges.map(badge => badge.id), [
      'first_step',
      'spark_3',
      'streak_7',
      'habit_30',
      'deep_focus',
      'goal_finisher',
      'consistent_builder'
    ]);
  });

  it('builds a chronological heatmap window with correct intensity levels', () => {
    const activities = [
      activity('2026-12-27', 30),
      activity('2026-12-26', 20),
      activity('2026-12-25', 60),
      activity('2026-12-24', 120),
      activity('2026-12-23', 5)
    ];
    const stats = computeGamificationStats({ activities, goals: [], todayIso: TODAY });
    const byDate = new Map(stats.days.map(day => [day.iso, day]));

    assert.equal(byDate.get('2026-12-27')?.level, 2);
    assert.equal(byDate.get('2026-12-26')?.level, 1);
    assert.equal(byDate.get('2026-12-25')?.level, 3);
    assert.equal(byDate.get('2026-12-24')?.level, 4);
    assert.equal(byDate.get('2026-12-23')?.level, 1);
    assert.equal(byDate.get('2026-12-22')?.level, 0);
    assert.match(byDate.get('2026-12-27')?.jalali || '', /[۰-۹]/);

    for (let index = 1; index < stats.days.length; index += 1) {
      assert.equal(diffDaysIso(stats.days[index].iso, stats.days[index - 1].iso), 1);
    }
    assert.equal(stats.leadingEmptyDays, getWeekdayIndex(stats.days[0].iso));
    assert.equal(stats.days[0].weekday, stats.leadingEmptyDays);
  });

  it('sums minutes per day from multiple activities', () => {
    const activities = [
      activity('2026-12-27', 25),
      activity('2026-12-27', 40),
      activity('2026-12-27', 30)
    ];
    const stats = computeGamificationStats({ activities, goals: [], todayIso: TODAY });
    const today = stats.days[stats.days.length - 1];

    assert.equal(today.minutes, 95);
    assert.equal(today.activityCount, 3);
    assert.equal(today.level, 3);
    assert.equal(stats.todayMinutes, 95);
    assert.equal(stats.totalMinutes, 95);
    assert.equal(stats.activeDays, 1);
  });

  it('counts consecutive streaks ending today', () => {
    const activities = [
      activity('2026-12-27', 30),
      activity('2026-12-26', 20),
      activity('2026-12-25', 60)
    ];
    const stats = computeGamificationStats({ activities, goals: [], todayIso: TODAY });

    assert.equal(stats.currentStreak, 3);
    assert.equal(stats.bestStreak, 3);
    assert.equal(stats.activeDays, 3);
    assert.equal(stats.totalMinutes, 110);
    assert.equal(stats.todayMinutes, 30);

    const firstStep = stats.badges.find(badge => badge.id === 'first_step');
    const spark = stats.badges.find(badge => badge.id === 'spark_3');
    const week = stats.badges.find(badge => badge.id === 'streak_7');
    assert.equal(firstStep?.unlocked, true);
    assert.equal(spark?.unlocked, true);
    assert.equal(week?.unlocked, false);
    assert.deepEqual(week?.progress, { current: 3, target: 7, percent: 43 });
  });

  it('keeps the current streak alive when yesterday was active and today is still open', () => {
    const activities = [
      activity('2026-12-26', 20),
      activity('2026-12-25', 20),
      activity('2026-12-24', 20)
    ];
    const stats = computeGamificationStats({ activities, goals: [], todayIso: TODAY });

    assert.equal(stats.currentStreak, 3);
    assert.equal(stats.bestStreak, 3);
    assert.equal(stats.todayMinutes, 0);
    assert.equal(stats.days[stats.days.length - 1].activityCount, 0);
  });

  it('breaks the current streak when the last active day is older than yesterday', () => {
    const activities = [activity('2026-12-25', 20)];
    const stats = computeGamificationStats({ activities, goals: [], todayIso: TODAY });

    assert.equal(stats.currentStreak, 0);
    assert.equal(stats.bestStreak, 1);
    assert.equal(stats.activeDays, 1);
  });

  it('restarts counting after a gap and reports best streak higher than current', () => {
    const activities = [
      activity('2026-12-01', 15),
      activity('2026-12-02', 15),
      activity('2026-12-03', 15),
      activity('2026-12-04', 15),
      activity('2026-12-05', 15),
      activity('2026-12-27', 45)
    ];
    const stats = computeGamificationStats({ activities, goals: [], todayIso: TODAY });

    assert.equal(stats.bestStreak, 5);
    assert.equal(stats.currentStreak, 1);
    assert.equal(stats.activeDays, 6);
  });

  it('handles activities far in the past and future outside the heatmap window', () => {
    const outsideOld = addDaysIso(TODAY, -DEFAULT_HEATMAP_DAYS);
    const firstDayInWindow = addDaysIso(TODAY, -(DEFAULT_HEATMAP_DAYS - 1));
    const activities = [
      activity(outsideOld, 100),
      activity(firstDayInWindow, 40),
      activity(addDaysIso(TODAY, 3), 70)
    ];
    const stats = computeGamificationStats({ activities, goals: [], todayIso: TODAY });

    assert.equal(stats.days[0].iso, firstDayInWindow);
    assert.equal(stats.activeDays, 1);
    assert.equal(stats.totalActiveDays, 3);
    assert.equal(stats.totalMinutes, 210);
    assert.equal(stats.bestStreak, 2);
  });

  it('ignores invalid dates for streaks while still counting their minutes', () => {
    const activities = [
      activity('bad-date', 35),
      activity('2026-02-30', 25),
      activity('2026-12-27', 20)
    ];
    const stats = computeGamificationStats({ activities, goals: [], todayIso: TODAY });

    assert.equal(stats.totalMinutes, 80);
    assert.equal(stats.activeDays, 1);
    assert.equal(stats.currentStreak, 1);
    assert.equal(stats.bestStreak, 1);
    assert.equal(stats.totalActivities, 3);
  });

  it('completes goals from linked activities and awards goal XP', () => {
    const goals = [
      goal({ id: 'g1', targetHours: 10 }),
      goal({ id: 'g2', targetHours: 100 }),
      goal({ id: 'g3', trackingMethod: 'days_remaining', targetDays: 2, targetHours: 50 })
    ];
    const activities = [
      activity('2026-12-27', 600, { goalId: 'g1' }),
      activity('2026-12-26', 600, { goalId: 'g3' }),
      activity('2026-12-25', 60, { goalId: 'g3' }),
      activity('2026-12-27', 60, { goalId: 'g2' })
    ];
    const stats = computeGamificationStats({ activities, goals, todayIso: TODAY });

    assert.equal(stats.completedGoals, 2);
    assert.equal(stats.totalGoals, 3);
    // 1320 minutes -> 264 XP; 3 active days -> 45 XP; 2 completed goals -> 100 XP.
    assert.equal(stats.xp, 409);
    assert.equal(stats.level, 3);

    const finisher = stats.badges.find(badge => badge.id === 'goal_finisher');
    assert.equal(finisher?.unlocked, true);
  });

  it('calculates level progress percentages around level boundaries', () => {
    // 10 consecutive days, 300 minutes each, plus one completed goal.
    const goals = [goal({ id: 'goal-main', targetHours: 50 })];
    const activities: Activity[] = [];
    for (let index = 0; index < 10; index += 1) {
      activities.push(activity(addDaysIso(TODAY, -index), 300, { goalId: 'goal-main' }));
    }
    const stats = computeGamificationStats({ activities, goals, todayIso: TODAY });

    assert.equal(stats.totalMinutes, 3000);
    assert.equal(stats.completedGoals, 1);
    // 3000 / 5 = 600, plus 10 active days * 15 = 150, plus 50 = 800.
    assert.equal(stats.xp, 800);
    assert.equal(stats.level, 4);
    assert.equal(stats.xpForCurrentLevel, 600);
    assert.equal(stats.xpForNextLevel, 1000);
    assert.equal(stats.xpIntoLevel, 200);
    assert.equal(stats.xpToNextLevel, 200);
    assert.equal(stats.levelProgressPercent, 50);
    assert.equal(stats.levelTitle.fa, 'متمرکز و پیگیر');
  });

  it('keeps level progress capped and accurate just below and at a threshold', () => {
    // 500 minutes on one day -> 100 XP, plus 15 active-day XP = 115 XP -> level 2 at 15%.
    const justOver = computeGamificationStats({
      activities: [activity(TODAY, 500)],
      goals: [],
      todayIso: TODAY
    });
    assert.equal(justOver.xp, 115);
    assert.equal(justOver.level, 2);
    assert.equal(justOver.levelProgressPercent, 8);

    // 5 days * 300 minutes = 1500 minutes -> 300 XP + 75 = 375 XP -> level 3 at 25%.
    const activities: Activity[] = [];
    for (let index = 0; index < 5; index += 1) {
      activities.push(activity(addDaysIso(TODAY, -index), 300));
    }
    const midLevel = computeGamificationStats({ activities, goals: [], todayIso: TODAY });
    assert.equal(midLevel.xp, 375);
    assert.equal(midLevel.level, 3);
    assert.equal(midLevel.levelProgressPercent, 25);
  });

  it('unlocks all badges for a month of consistent, deep work', () => {
    const goals = [goal({ id: 'goal-month', targetHours: 60 })];
    const activities: Activity[] = [];
    for (let index = 0; index < 30; index += 1) {
      activities.push(activity(addDaysIso(TODAY, -index), 120, { goalId: 'goal-month' }));
    }
    const stats = computeGamificationStats({ activities, goals, todayIso: TODAY });

    assert.equal(stats.currentStreak, 30);
    assert.equal(stats.bestStreak, 30);
    assert.ok(stats.badges.every(badge => badge.unlocked));
    assert.ok(stats.badges.every(badge => badge.progress.percent === 100));
  });

  it('reports partial progress for locked badges', () => {
    const activities: Activity[] = [];
    for (let index = 0; index < 6; index += 1) {
      activities.push(activity(addDaysIso(TODAY, -index), 60));
    }
    const stats = computeGamificationStats({ activities, goals: [], todayIso: TODAY });
    const byId = new Map(stats.badges.map(badge => [badge.id, badge]));

    assert.equal(byId.get('first_step')?.unlocked, true);
    assert.equal(byId.get('spark_3')?.unlocked, true);
    assert.equal(byId.get('streak_7')?.unlocked, false);
    assert.deepEqual(byId.get('streak_7')?.progress, { current: 6, target: 7, percent: 86 });
    assert.deepEqual(byId.get('habit_30')?.progress, { current: 6, target: 30, percent: 20 });
    assert.deepEqual(byId.get('deep_focus')?.progress, { current: 60, target: 120, percent: 50 });
    assert.equal(byId.get('deep_focus')?.unlocked, false);
    assert.equal(byId.get('goal_finisher')?.unlocked, false);
    assert.deepEqual(byId.get('goal_finisher')?.progress, { current: 0, target: 1, percent: 0 });
    assert.deepEqual(byId.get('consistent_builder')?.progress, { current: 6, target: 20, percent: 30 });
  });

  it('unlocks Consistent Builder on 20 non-consecutive active days', () => {
    const activities: Activity[] = [];
    for (let index = 0; index < 20; index += 1) {
      activities.push(activity(addDaysIso(TODAY, -index * 3), 10));
    }
    const stats = computeGamificationStats({ activities, goals: [], todayIso: TODAY });
    const builder = stats.badges.find(badge => badge.id === 'consistent_builder');

    assert.equal(stats.bestStreak, 1);
    assert.equal(builder?.unlocked, true);
    assert.equal(builder?.progress.percent, 100);
  });

  it('falls back to the Tehran today when todayIso is missing or invalid', () => {
    const withFallback = computeGamificationStats({ activities: [], goals: [], todayIso: 'not-a-date' });
    assert.match(withFallback.todayIso, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(withFallback.days.length, DEFAULT_HEATMAP_DAYS);
    assert.equal(withFallback.days[withFallback.days.length - 1].iso, withFallback.todayIso);
  });
});
