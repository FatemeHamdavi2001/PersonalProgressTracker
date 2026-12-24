import { useState } from 'react';
import type { FormEvent } from 'react';
import { Activity, Goal } from '../types/tracker';
import { auth } from '../lib/firebase';

interface UseAiChatOptions {
  goals: Goal[];
  activities: Activity[];
}

export function useAiChat({ goals, activities }: UseAiChatOptions) {
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    { role: 'assistant', text: 'سلام! من دستیار هوشمند You Can Do it هستم. چطور می‌توانم در دستیابی به اهداف به شما کمک کنم؟' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  const handleSendChatMessage = async (event: FormEvent) => {
    event.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;

    const userText = chatInput.trim();
    const updatedMessages = [...chatMessages, { role: 'user' as const, text: userText }];
    setChatMessages(updatedMessages);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        setChatMessages(previous => [...previous, { role: 'assistant', text: '⚠️ برای استفاده از دستیار ابتدا وارد حساب کاربری شوید.' }]);
        return;
      }
      const idToken = await currentUser.getIdToken();
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`
        },
        body: JSON.stringify({
          messages: updatedMessages,
          userDataContext: `تعداد اهداف فعال کاربر: ${goals.length} - تعداد فعالیت‌ها: ${activities.length}`
        })
      });
      const data = await response.json();
      if (data.text) {
        setChatMessages(previous => [...previous, { role: 'assistant', text: data.text }]);
      } else if (data.error) {
        setChatMessages(previous => [...previous, { role: 'assistant', text: `⚠️ ${data.error}` }]);
      }
    } catch {
      setChatMessages(previous => [...previous, { role: 'assistant', text: '⚠️ خطا در دریافت پاسخ از هوش مصنوعی.' }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  return {
    isAiChatOpen,
    setIsAiChatOpen,
    chatMessages,
    chatInput,
    setChatInput,
    isChatLoading,
    handleSendChatMessage
  };
}
