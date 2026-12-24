import { useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';

interface UseCategoriesOptions {
  categories: string[];
  setCategories: Dispatch<SetStateAction<string[]>>;
  onMessage: (message: { text: string; type: 'success' | 'error' }) => void;
}

export function useCategories({ categories, setCategories, onMessage }: UseCategoriesOptions) {
  const [newCategoryInput, setNewCategoryInput] = useState('');

  const handleAddCategory = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;
    if (categories.includes(trimmed)) {
      onMessage({ text: 'این دسته‌بندی قبلاً اضافه شده است.', type: 'error' });
      return;
    }
    setCategories(previous => [...previous, trimmed]);
    setNewCategoryInput('');
    onMessage({ text: `دسته‌بندی "${trimmed}" اضافه شد.`, type: 'success' });
  };

  const handleDeleteCategory = (categoryToDelete: string) => {
    setCategories(previous => previous.filter(category => category !== categoryToDelete));
    onMessage({ text: `دسته‌بندی "${categoryToDelete}" حذف شد.`, type: 'success' });
  };

  return {
    newCategoryInput,
    setNewCategoryInput,
    handleAddCategory,
    handleDeleteCategory
  };
}
