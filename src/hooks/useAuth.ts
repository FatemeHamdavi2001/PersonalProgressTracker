import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { formatJalaliDate } from '../utils/jalali';
import { AuditLog, UserAccount } from '../types/user';
import {
  changeAuthenticatedPassword,
  loginUserFromFirestore,
  loginWithGoogle,
  logoutUser,
  registerUserInFirestore,
  restoreAuthenticatedUser,
  updateUserProfile
} from '../services/userService';

interface UseAuthResult {
  users: UserAccount[];
  currentUser: UserAccount | null;
  isUnlocked: boolean;
  authTab: 'login' | 'register';
  setAuthTab: Dispatch<SetStateAction<'login' | 'register'>>;
  loginUsername: string;
  setLoginUsername: Dispatch<SetStateAction<string>>;
  loginPassword: string;
  setLoginPassword: Dispatch<SetStateAction<string>>;
  authError: string;
  setAuthError: Dispatch<SetStateAction<string>>;
  showPassword: boolean;
  setShowPassword: Dispatch<SetStateAction<boolean>>;
  regDisplayName: string;
  setRegDisplayName: Dispatch<SetStateAction<string>>;
  regUsername: string;
  setRegUsername: Dispatch<SetStateAction<string>>;
  regPassword: string;
  setRegPassword: Dispatch<SetStateAction<string>>;
  regConfirmPassword: string;
  setRegConfirmPassword: Dispatch<SetStateAction<string>>;
  regAvatarColor: string;
  setRegAvatarColor: Dispatch<SetStateAction<string>>;
  isAuthLoading: boolean;
  auditLogs: AuditLog[];
  login: (username: string, password: string) => Promise<{ success: boolean }>;
  loginWithGoogle: () => Promise<{ success: boolean }>;
  register: (data: {
    username: string;
    displayName: string;
    password: string;
    confirmPassword: string;
    avatarColor: string;
  }) => Promise<{ success: boolean }>;
  logout: () => Promise<void>;
  updateProfile: (displayName: string, avatarColor: string) => Promise<{ success: boolean; error?: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
}

export function useAuth(): UseAuthResult {
  const [users, setUsers] = useState<UserAccount[]>(() => {
    const saved = localStorage.getItem('progress_users_list');
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginUsername, setLoginUsername] = useState(() => users[0]?.username || 'admin');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regAvatarColor, setRegAvatarColor] = useState('teal');
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    const saved = localStorage.getItem('youcandoit_audit_logs');
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    restoreAuthenticatedUser()
      .then(restoredUser => {
        if (!restoredUser) return;
        setCurrentUser(restoredUser);
        setUsers(prev => [...prev.filter(user => user.id !== restoredUser.id), restoredUser]);
        setIsUnlocked(true);
        setLoginUsername(restoredUser.username);
        sessionStorage.setItem('progress_active_username', restoredUser.username);
        sessionStorage.setItem('progress_unlocked', 'true');
      })
      .catch(() => {
        // Missing or unreachable Firebase configuration must not crash the app.
      });
  }, []);

  useEffect(() => {
    const safeUsers = users.map(({ password: _password, ...safeUser }) => safeUser);
    localStorage.setItem('progress_users_list', JSON.stringify(safeUsers));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('youcandoit_audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  const logAuditEvent = (user: UserAccount, event: 'login' | 'logout') => {
    const now = new Date();
    const newLog: AuditLog = {
      id: `audit-${Date.now()}`,
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      event,
      timestamp: now.toISOString(),
      jalaliDate: formatJalaliDate(now),
      jalaliTime: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const completeLogin = (user: UserAccount) => {
    setUsers(prev => {
      const exists = prev.some(item => item.id === user.id);
      return exists ? prev.map(item => item.id === user.id ? user : item) : [...prev, user];
    });
    setCurrentUser(user);
    setIsUnlocked(true);
    setLoginUsername(user.username);
    setLoginPassword('');
    sessionStorage.setItem('progress_active_username', user.username);
    sessionStorage.setItem('progress_unlocked', 'true');
    logAuditEvent(user, 'login');
  };

  const login = async (username: string, password: string) => {
    setAuthError('');
    setIsAuthLoading(true);
    try {
      const result = await loginUserFromFirestore(username, password);
      if (!result.success || !result.user) {
        setAuthError(result.error || 'ورود انجام نشد.');
        return { success: false };
      }
      completeLogin(result.user);
      return { success: true };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const googleLogin = async () => {
    setAuthError('');
    setIsAuthLoading(true);
    try {
      const result = await loginWithGoogle();
      if (!result.success || !result.user) {
        setAuthError(result.error || 'ورود با Google انجام نشد.');
        return { success: false };
      }
      completeLogin(result.user);
      return { success: true };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const register = async ({ username, displayName, password, confirmPassword, avatarColor }: {
    username: string;
    displayName: string;
    password: string;
    confirmPassword: string;
    avatarColor: string;
  }) => {
    setAuthError('');
    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (!cleanUsername || cleanUsername.length < 3) {
      setAuthError('نام کاربری باید حداقل ۳ کاراکتر انگلیسی باشد.');
      return { success: false };
    }
    if (!displayName.trim()) {
      setAuthError('لطفاً نام یا نام نمایشی خود را وارد کنید.');
      return { success: false };
    }
    if (password.length < 6) {
      setAuthError('رمز ورود باید حداقل ۶ کاراکتر باشد.');
      return { success: false };
    }
    if (password !== confirmPassword) {
      setAuthError('تکرار رمز ورود با رمز وارد شده مطابقت ندارد.');
      return { success: false };
    }
    if (cleanUsername === 'admin' && users.some(user => user.username.toLowerCase() === 'admin')) {
      setAuthError('کاربر ادمین از قبل وجود دارد. نمی‌توانید با این نام ثبت‌نام کنید.');
      return { success: false };
    }

    setIsAuthLoading(true);
    try {
      const result = await registerUserInFirestore({
        username: cleanUsername,
        displayName: displayName.trim(),
        password,
        avatarColor: avatarColor || 'teal',
        createdAt: new Date().toISOString(),
        role: cleanUsername === 'admin' ? 'admin' : 'user'
      });
      if (!result.success || !result.user) {
        setAuthError(result.error || 'خطا در ثبت‌نام کاربر.');
        return { success: false };
      }
      completeLogin(result.user);
      setRegUsername('');
      setRegDisplayName('');
      setRegPassword('');
      setRegConfirmPassword('');
      return { success: true };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const logout = async () => {
    if (currentUser) logAuditEvent(currentUser, 'logout');
    try {
      await logoutUser();
    } finally {
      setCurrentUser(null);
      setIsUnlocked(false);
      sessionStorage.removeItem('progress_active_username');
      sessionStorage.removeItem('progress_unlocked');
    }
  };

  const updateProfile = async (displayName: string, avatarColor: string) => {
    if (!currentUser) return { success: false, error: 'نشست کاربر معتبر نیست.' };
    try {
      await updateUserProfile(currentUser.id, { displayName, avatarColor });
      const updatedUser = { ...currentUser, displayName, avatarColor };
      setCurrentUser(updatedUser);
      setUsers(prev => prev.map(user => user.id === updatedUser.id ? updatedUser : user));
      return { success: true };
    } catch {
      return { success: false, error: 'ذخیره اطلاعات پروفایل انجام نشد. اتصال را بررسی کنید.' };
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    return changeAuthenticatedPassword(currentPassword, newPassword);
  };

  return {
    users,
    currentUser,
    isUnlocked,
    authTab,
    setAuthTab,
    loginUsername,
    setLoginUsername,
    loginPassword,
    setLoginPassword,
    authError,
    setAuthError,
    showPassword,
    setShowPassword,
    regDisplayName,
    setRegDisplayName,
    regUsername,
    setRegUsername,
    regPassword,
    setRegPassword,
    regConfirmPassword,
    setRegConfirmPassword,
    regAvatarColor,
    setRegAvatarColor,
    isAuthLoading,
    auditLogs,
    login,
    loginWithGoogle: googleLogin,
    register,
    logout,
    updateProfile,
    changePassword
  };
}
