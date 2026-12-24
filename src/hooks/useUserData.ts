import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { Activity, Goal } from '../types/tracker';
import { UserAccount } from '../types/user';
import {
  loadUserDataFromFirestore,
  saveUserDataToFirestore
} from '../services/userService';

interface UseUserDataOptions {
  currentUser: UserAccount | null;
  initialGoals: Goal[];
  initialActivities: Activity[];
  initialCategories: string[];
}

interface UseUserDataResult {
  activities: Activity[];
  setActivities: Dispatch<SetStateAction<Activity[]>>;
  goals: Goal[];
  setGoals: Dispatch<SetStateAction<Goal[]>>;
  categories: string[];
  setCategories: Dispatch<SetStateAction<string[]>>;
}

export function useUserData({
  currentUser,
  initialGoals,
  initialActivities,
  initialCategories
}: UseUserDataOptions): UseUserDataResult {
  const [activities, setActivities] = useState<Activity[]>(initialActivities);
  const [goals, setGoals] = useState<Goal[]>(initialGoals);
  const [categories, setCategories] = useState<string[]>(initialCategories);

  useEffect(() => {
    let cancelled = false;

    if (!currentUser?.id || !currentUser.username) {
      setActivities(initialActivities);
      setGoals(initialGoals);
      setCategories(initialCategories);
      return () => {
        cancelled = true;
      };
    }

    const userKey = currentUser.username.toLowerCase();

    const loadData = async () => {
      const remoteData = await loadUserDataFromFirestore(currentUser.id);
      if (cancelled) return;

      if (remoteData) {
        setActivities(remoteData.activities || initialActivities);
        setGoals(remoteData.goals || initialGoals);
        setCategories(remoteData.categories || initialCategories);
        return;
      }

      const actSaved = localStorage.getItem(`progress_user_${userKey}_activities`);
      const goalSaved = localStorage.getItem(`progress_user_${userKey}_goals`);
      const catSaved = localStorage.getItem(`progress_user_${userKey}_categories`);

      try {
        setActivities(actSaved ? JSON.parse(actSaved) : initialActivities);
      } catch {
        setActivities(initialActivities);
      }
      try {
        setGoals(goalSaved ? JSON.parse(goalSaved) : initialGoals);
      } catch {
        setGoals(initialGoals);
      }
      try {
        setCategories(catSaved ? JSON.parse(catSaved) : initialCategories);
      } catch {
        setCategories(initialCategories);
      }
    };

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, currentUser?.username, initialActivities, initialCategories, initialGoals]);

  useEffect(() => {
    if (!currentUser?.id || !currentUser.username) return;

    const userKey = currentUser.username.toLowerCase();
    localStorage.setItem(`progress_user_${userKey}_activities`, JSON.stringify(activities));
    localStorage.setItem(`progress_user_${userKey}_goals`, JSON.stringify(goals));
    localStorage.setItem(`progress_user_${userKey}_categories`, JSON.stringify(categories));

    const saveTimer = window.setTimeout(() => {
      void saveUserDataToFirestore(currentUser.id, activities, goals, categories);
    }, 500);

    return () => window.clearTimeout(saveTimer);
  }, [activities, goals, categories, currentUser?.id, currentUser?.username]);

  return {
    activities,
    setActivities,
    goals,
    setGoals,
    categories,
    setCategories
  };
}
