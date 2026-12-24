import { useMemo, useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { Goal, GoalSubTask, GoalTier, TrackingMethod } from '../types/tracker';

interface UseGoalsOptions {
  goals: Goal[];
  setGoals: Dispatch<SetStateAction<Goal[]>>;
  todayIso: string;
}

export function useGoals({ goals, setGoals, todayIso }: UseGoalsOptions) {
  const [selectedGoalTierFilter, setSelectedGoalTierFilter] = useState<GoalTier | 'all'>('all');
  const [selectedGoalTimeFilter, setSelectedGoalTimeFilter] = useState<'all' | 'active' | 'upcoming' | 'past'>('all');
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTargetType, setNewGoalTargetType] = useState<'hours' | 'days'>('hours');
  const [newGoalTargetHours, setNewGoalTargetHours] = useState<number | ''>(50);
  const [newGoalTargetDays, setNewGoalTargetDays] = useState<number | ''>(30);
  const [newGoalDailyHours, setNewGoalDailyHours] = useState<number | ''>(2);
  const [newGoalTier, setNewGoalTier] = useState<GoalTier>('monthly');
  const [newGoalStartDate, setNewGoalStartDate] = useState(todayIso);
  const [newGoalDeadlineDate, setNewGoalDeadlineDate] = useState('');
  const [newGoalTrackingMethod, setNewGoalTrackingMethod] = useState<TrackingMethod>('hours_logged');
  const [newGoalColor, setNewGoalColor] = useState('#06B6D4');
  const [newGoalCategory, setNewGoalCategory] = useState('عمومی');
  const [newGoalSubTasks, setNewGoalSubTasks] = useState<GoalSubTask[]>([]);
  const [subTaskTitleInput, setSubTaskTitleInput] = useState('');
  const [subTaskDayInput, setSubTaskDayInput] = useState<number | ''>('');

  const handleOpenNewGoalModal = () => {
    setEditingGoalId(null);
    setNewGoalTitle('');
    setNewGoalTargetType('hours');
    setNewGoalTargetHours(50);
    setNewGoalTargetDays(30);
    setNewGoalDailyHours(2);
    setNewGoalTier('monthly');
    setNewGoalStartDate(todayIso);
    setNewGoalDeadlineDate('');
    setNewGoalTrackingMethod('hours_logged');
    setNewGoalColor('#06B6D4');
    setNewGoalCategory('عمومی');
    setNewGoalSubTasks([]);
    setIsGoalModalOpen(true);
  };

  const handleStartEditGoal = (goal: Goal) => {
    setEditingGoalId(goal.id);
    setNewGoalTitle(goal.title);
    setNewGoalTargetType(goal.targetType || 'hours');
    setNewGoalTargetHours(goal.targetHours || 50);
    setNewGoalTargetDays(goal.targetDays || 30);
    setNewGoalDailyHours(goal.dailyHours || 2);
    setNewGoalTier(goal.tier || 'monthly');
    setNewGoalStartDate(goal.startDate || todayIso);
    setNewGoalDeadlineDate(goal.deadlineDate || '');
    setNewGoalTrackingMethod(goal.trackingMethod || 'hours_logged');
    setNewGoalColor(goal.color || '#06B6D4');
    setNewGoalCategory(goal.category || 'عمومی');
    setNewGoalSubTasks(goal.subTasks || []);
    setIsGoalModalOpen(true);
  };

  const handleAddSubTaskToForm = () => {
    if (!subTaskTitleInput.trim()) return;
    setNewGoalSubTasks(previous => [...previous, {
      id: `st-${Date.now()}`,
      title: subTaskTitleInput.trim(),
      dayNumber: Number(subTaskDayInput) || undefined,
      isCompleted: false
    }]);
    setSubTaskTitleInput('');
    setSubTaskDayInput('');
  };

  const handleRemoveSubTaskFromForm = (id: string) => {
    setNewGoalSubTasks(previous => previous.filter(task => task.id !== id));
  };

  const handleAddOrUpdateGoal = (event: FormEvent) => {
    event.preventDefault();
    if (!newGoalTitle.trim()) return;

    const targetHours = newGoalTargetType === 'hours'
      ? Number(newGoalTargetHours || 50)
      : Number(newGoalTargetDays || 30) * Number(newGoalDailyHours || 2);

    if (editingGoalId) {
      setGoals(previous => previous.map(goal => goal.id === editingGoalId
        ? {
            ...goal,
            title: newGoalTitle.trim(),
            targetHours,
            targetDays: newGoalTargetType === 'days' ? Number(newGoalTargetDays) : undefined,
            dailyHours: newGoalTargetType === 'days' ? Number(newGoalDailyHours) : undefined,
            targetType: newGoalTargetType,
            tier: newGoalTier,
            startDate: newGoalStartDate,
            deadlineDate: newGoalDeadlineDate || undefined,
            trackingMethod: newGoalTrackingMethod,
            color: newGoalColor,
            category: newGoalCategory,
            subTasks: newGoalSubTasks
          }
        : goal
      ));
      setEditingGoalId(null);
    } else {
      const newGoal: Goal = {
        id: `goal-${Date.now()}`,
        title: newGoalTitle.trim(),
        targetHours,
        targetDays: newGoalTargetType === 'days' ? Number(newGoalTargetDays) : undefined,
        dailyHours: newGoalTargetType === 'days' ? Number(newGoalDailyHours) : undefined,
        targetType: newGoalTargetType,
        tier: newGoalTier,
        startDate: newGoalStartDate,
        deadlineDate: newGoalDeadlineDate || undefined,
        trackingMethod: newGoalTrackingMethod,
        color: newGoalColor,
        category: newGoalCategory,
        subTasks: newGoalSubTasks,
        currentHours: 0
      };
      setGoals(previous => [...previous, newGoal]);
    }

    setNewGoalTitle('');
    setNewGoalSubTasks([]);
    setIsGoalModalOpen(false);
  };

  const handleUpdateGoalColorDirectly = (goalId: string, color: string) => {
    setGoals(previous => previous.map(goal => goal.id === goalId ? { ...goal, color } : goal));
  };

  const handleToggleSubTask = (goalId: string, subTaskId: string) => {
    setGoals(previous => previous.map(goal => goal.id !== goalId
      ? goal
      : {
          ...goal,
          subTasks: (goal.subTasks || []).map(task => task.id === subTaskId
            ? { ...task, isCompleted: !task.isCompleted }
            : task
          )
        }
    ));
  };

  const getGoalTimeStatus = (goal: Goal): 'active' | 'upcoming' | 'past' => {
    const start = (goal.startDate || '').replace(/\//g, '-');
    const deadline = (goal.deadlineDate || goal.targetDate || '').replace(/\//g, '-');
    if (deadline && deadline < todayIso) return 'past';
    if (start && start > todayIso) return 'upcoming';
    return 'active';
  };

  const filteredAndSortedGoals = useMemo(() => {
    let list = [...goals];
    if (selectedGoalTierFilter !== 'all') list = list.filter(goal => goal.tier === selectedGoalTierFilter);
    if (selectedGoalTimeFilter !== 'all') list = list.filter(goal => getGoalTimeStatus(goal) === selectedGoalTimeFilter);
    return list.sort((a, b) => {
      const startA = a.startDate ? a.startDate.replace(/\//g, '-') : '9999-99-99';
      const startB = b.startDate ? b.startDate.replace(/\//g, '-') : '9999-99-99';
      if (startA !== startB) return startA.localeCompare(startB);
      const deadlineA = (a.deadlineDate || a.targetDate || '9999-99-99').replace(/\//g, '-');
      const deadlineB = (b.deadlineDate || b.targetDate || '9999-99-99').replace(/\//g, '-');
      return deadlineA.localeCompare(deadlineB);
    });
  }, [goals, selectedGoalTierFilter, selectedGoalTimeFilter, todayIso]);

  return {
    selectedGoalTierFilter,
    setSelectedGoalTierFilter,
    selectedGoalTimeFilter,
    setSelectedGoalTimeFilter,
    editingGoalId,
    isGoalModalOpen,
    setIsGoalModalOpen,
    newGoalTitle,
    setNewGoalTitle,
    newGoalTargetType,
    setNewGoalTargetType,
    newGoalTargetHours,
    setNewGoalTargetHours,
    newGoalTargetDays,
    setNewGoalTargetDays,
    newGoalDailyHours,
    setNewGoalDailyHours,
    newGoalTier,
    setNewGoalTier,
    newGoalStartDate,
    setNewGoalStartDate,
    newGoalDeadlineDate,
    setNewGoalDeadlineDate,
    newGoalTrackingMethod,
    setNewGoalTrackingMethod,
    newGoalColor,
    setNewGoalColor,
    newGoalCategory,
    setNewGoalCategory,
    newGoalSubTasks,
    subTaskTitleInput,
    setSubTaskTitleInput,
    subTaskDayInput,
    setSubTaskDayInput,
    filteredAndSortedGoals,
    handleOpenNewGoalModal,
    handleStartEditGoal,
    handleAddSubTaskToForm,
    handleRemoveSubTaskFromForm,
    handleAddOrUpdateGoal,
    handleUpdateGoalColorDirectly,
    handleToggleSubTask,
    getGoalTimeStatus
  };
}
