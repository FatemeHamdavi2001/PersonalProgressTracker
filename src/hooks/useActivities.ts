import { useMemo, useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { Activity } from '../types/tracker';
import { UserAccount } from '../types/user';
import { formatDisplayDate } from '../utils/jalali';

interface UseActivitiesOptions {
  activities: Activity[];
  setActivities: Dispatch<SetStateAction<Activity[]>>;
  currentUser: UserAccount | null;
  todayIso: string;
}

export function useActivities({ activities, setActivities, currentUser, todayIso }: UseActivitiesOptions) {
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [actTitle, setActTitle] = useState('');
  const [actDuration, setActDuration] = useState<number | ''>('');
  const [actGoalId, setActGoalId] = useState('');
  const [actCategory, setActCategory] = useState('عمومی');
  const [actDate, setActDate] = useState(todayIso);
  const [actDescription, setActDescription] = useState('');
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [addToChecklist, setAddToChecklist] = useState(false);
  const [activitySortOrder, setActivitySortOrder] = useState<'date_asc' | 'date_desc' | 'created'>('date_asc');

  const resetActivityForm = () => {
    setEditingActivityId(null);
    setActTitle('');
    setActDuration('');
    setActGoalId('');
    setActCategory('عمومی');
    setActDate(todayIso);
    setActDescription('');
    setAddToChecklist(false);
  };

  const handleStartEditActivity = (activity: Activity) => {
    setEditingActivityId(activity.id);
    setActTitle(activity.title);
    setActDuration(activity.duration);
    setActGoalId(activity.goalId || '');
    setActCategory(activity.category || 'عمومی');
    setActDate(activity.date || todayIso);
    setActDescription(activity.description || '');
  };

  const handleCancelEditActivity = resetActivityForm;

  const handleAddOrUpdateActivity = (event: FormEvent) => {
    event.preventDefault();
    if (!actTitle.trim() || !actDuration || Number(actDuration) <= 0) return;

    const duration = Number(actDuration);
    const date = actDate || todayIso;
    const jalaliDate = formatDisplayDate(date, 'fa');

    if (editingActivityId) {
      setActivities(previous => previous.map(activity => activity.id === editingActivityId
        ? {
            ...activity,
            title: actTitle.trim(),
            duration,
            date,
            jalaliDate,
            description: actDescription.trim(),
            goalId: actGoalId || undefined,
            category: actCategory
          }
        : activity
      ));
    } else {
      const newActivity: Activity = {
        id: `act-${Date.now()}`,
        title: actTitle.trim(),
        duration,
        date,
        jalaliDate,
        description: actDescription.trim(),
        goalId: actGoalId || undefined,
        category: actCategory
      };
      setActivities(previous => [newActivity, ...previous]);

      if (addToChecklist && currentUser) {
        const checklistKey = `daily_checklist_${currentUser.username.toLowerCase()}`;
        const existing = JSON.parse(localStorage.getItem(checklistKey) || '[]');
        const checklistItem = {
          id: `check-${Date.now()}`,
          text: actTitle.trim(),
          done: false,
          date,
          goalId: actGoalId || undefined,
          createdAt: new Date().toISOString()
        };
        localStorage.setItem(checklistKey, JSON.stringify([checklistItem, ...existing]));
        window.dispatchEvent(new Event('checklistUpdated'));
      }
    }

    resetActivityForm();
    setShowSuccessToast(true);
    window.setTimeout(() => setShowSuccessToast(false), 3000);
  };

  const handleLogPomodoroActivity = (title: string, duration: number, category: string, goalId?: string) => {
    const newActivity: Activity = {
      id: `act-pomo-${Date.now()}`,
      title,
      duration,
      date: todayIso,
      jalaliDate: formatDisplayDate(todayIso, 'fa'),
      description: 'ثبت خودکار از طریق ساعت پومودورو',
      goalId,
      category: category || 'عمومی'
    };
    setActivities(previous => [newActivity, ...previous]);
    setShowSuccessToast(true);
    window.setTimeout(() => setShowSuccessToast(false), 3000);
  };

  const handleToggleActivityDone = (activityId: string) => {
    setActivities(previous => previous.map(activity => {
      if (activity.id !== activityId) return activity;
      const done = !(activity.done || false);
      if (done && currentUser) {
        const checklistKey = `daily_checklist_${currentUser.username.toLowerCase()}`;
        const existing = JSON.parse(localStorage.getItem(checklistKey) || '[]');
        const checklistItem = {
          id: `check-${Date.now()}`,
          text: activity.title,
          done: true,
          date: activity.date,
          goalId: activity.goalId,
          createdAt: new Date().toISOString()
        };
        localStorage.setItem(checklistKey, JSON.stringify([checklistItem, ...existing]));
        window.dispatchEvent(new Event('checklistUpdated'));
      }
      return { ...activity, done };
    }));
  };

  const sortedActivities = useMemo(() => {
    const list = [...activities];
    if (activitySortOrder === 'date_asc') {
      list.sort((a, b) => (a.date || '').localeCompare(b.date || '') || b.id.localeCompare(a.id));
    } else if (activitySortOrder === 'date_desc') {
      list.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id.localeCompare(a.id));
    }
    return list;
  }, [activities, activitySortOrder]);

  const totalLoggedMinutes = useMemo(
    () => activities.reduce((sum, activity) => sum + Number(activity.duration || 0), 0),
    [activities]
  );

  return {
    editingActivityId,
    actTitle,
    setActTitle,
    actDuration,
    setActDuration,
    actGoalId,
    setActGoalId,
    actCategory,
    setActCategory,
    actDate,
    setActDate,
    actDescription,
    setActDescription,
    showSuccessToast,
    addToChecklist,
    setAddToChecklist,
    activitySortOrder,
    setActivitySortOrder,
    sortedActivities,
    totalLoggedMinutes,
    handleStartEditActivity,
    handleCancelEditActivity,
    handleAddOrUpdateActivity,
    handleLogPomodoroActivity,
    handleToggleActivityDone
  };
}
