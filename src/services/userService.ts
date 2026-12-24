import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { UserAccount } from '../types/user';
import { Activity, Goal } from '../types/tracker';

export interface AuthResult {
  success: boolean;
  user?: UserAccount;
  error?: string;
  migrated?: boolean;
}

const AUTH_EMAIL_DOMAIN = 'auth.personalprogresstracker.local';

function usernameToAuthEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${AUTH_EMAIL_DOMAIN}`;
}

function publicUser(data: Record<string, unknown>, id: string): UserAccount {
  const { password: _legacyPassword, ...safeData } = data;
  return { ...safeData, id } as UserAccount;
}

function readableAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'این نام کاربری قبلاً ثبت شده است. نام دیگری انتخاب کنید.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'نام کاربری یا رمز ورود نادرست است.';
    case 'auth/weak-password':
      return 'رمز ورود ضعیف است. یک رمز حداقل ۶ کاراکتری انتخاب کنید.';
    case 'auth/password-does-not-meet-requirements':
      return 'رمز ورود باید شرایط امنیتی لازم را داشته باشد.';
    case 'auth/too-many-requests':
      return 'تلاش‌های ناموفق زیادی انجام شده است. لطفاً کمی بعد دوباره امتحان کنید.';
    case 'auth/operation-not-allowed':
      return 'ثبت‌نام با ایمیل و رمز عبور در Firebase فعال نیست. لطفاً با مدیر سیستم تماس بگیرید.';
    case 'auth/network-request-failed':
    case 'unavailable':
    case 'deadline-exceeded':
      return 'ارتباط با سرویس احراز هویت برقرار نشد. اتصال اینترنت را بررسی و دوباره تلاش کنید.';
    case 'permission-denied':
      return 'دسترسی به اطلاعات حساب مجاز نیست. تنظیمات دسترسی Firebase باید بررسی شود.';
    case 'failed-precondition':
      return 'پیکربندی دیتابیس کامل نیست. لطفاً کمی بعد دوباره تلاش کنید.';
    case 'resource-exhausted':
      return 'ظرفیت موقت سرویس تکمیل شده است. لطفاً بعداً دوباره تلاش کنید.';
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
    case 'auth/unauthorized-domain':
      return 'تنظیمات اتصال برنامه به Firebase صحیح نیست. لطفاً با مدیر سیستم تماس بگیرید.';
    case 'auth/requires-recent-login':
      return 'برای این تغییر امنیتی، ابتدا دوباره وارد حساب شوید.';
    case 'auth/user-disabled':
      return 'این حساب غیرفعال شده است. لطفاً با مدیر سیستم تماس بگیرید.';
    case 'auth/invalid-email':
      return 'اطلاعات ورود معتبر نیست. نام کاربری را بررسی کنید.';
    case 'auth/internal-error':
      return 'Firebase با یک خطای داخلی مواجه شد. لطفاً دوباره تلاش کنید.';
    default:
      return 'عملیات احراز هویت انجام نشد. لطفاً دوباره تلاش کنید؛ اگر مشکل ادامه داشت با مدیر سیستم تماس بگیرید.';
  }
}

async function getUserProfileById(userId: string): Promise<UserAccount | null> {
  const snapshot = await getDoc(doc(db, 'users', userId));
  return snapshot.exists() ? publicUser(snapshot.data(), snapshot.id) : null;
}

async function migrateLegacyUser(
  legacyDocId: string,
  legacyUser: UserAccount,
  password: string
): Promise<UserAccount> {
  const credential = await createUserWithEmailAndPassword(
    auth,
    usernameToAuthEmail(legacyUser.username),
    password
  );
  const nowIso = new Date().toISOString();
  const migratedUser: UserAccount = {
    ...legacyUser,
    id: credential.user.uid,
    password: undefined,
    lastLoginAt: nowIso,
    loginCount: (legacyUser.loginCount || 0) + 1
  };

  const { password: _removedPassword, ...safeUser } = migratedUser;
  await setDoc(doc(db, 'users', credential.user.uid), {
    ...safeUser,
    authUid: credential.user.uid,
    migratedAt: nowIso
  });
  await setDoc(doc(db, 'usernames', legacyUser.username), {
    uid: credential.user.uid,
    username: legacyUser.username,
    migratedAt: nowIso
  }, { merge: true });

  if (legacyDocId !== credential.user.uid) {
    await deleteDoc(doc(db, 'users', legacyDocId));
  }

  return safeUser;
}

/** Register a new account with Firebase Authentication and a safe Firestore profile. */
export async function registerUserInFirestore(
  userData: Omit<UserAccount, 'id'>
): Promise<AuthResult> {
  try {
    if (!userData?.username) {
      return { success: false, error: 'نام کاربری وارد نشده یا معتبر نیست.' };
    }

    const normalizedUsername = String(userData.username).trim().toLowerCase();
    const usernameDocRef = doc(db, 'usernames', normalizedUsername);
    const usernameSnap = await getDoc(usernameDocRef);
    if (usernameSnap.exists()) {
      return { success: false, error: 'این نام کاربری قبلاً ثبت شده است.' };
    }

    if (!userData.password || userData.password.length < 6) {
      return { success: false, error: 'رمز ورود باید حداقل ۶ کاراکتر باشد.' };
    }

    const credential = await createUserWithEmailAndPassword(
      auth,
      usernameToAuthEmail(normalizedUsername),
      userData.password
    );
    const nowIso = new Date().toISOString();
    const safeUser: UserAccount = {
      id: credential.user.uid,
      username: normalizedUsername,
      displayName: userData.displayName,
      avatarColor: userData.avatarColor || 'teal',
      createdAt: nowIso,
      lastLoginAt: nowIso,
      loginCount: 1,
      role: normalizedUsername === 'admin' ? 'admin' : (userData.role || 'user')
    };

    await setDoc(usernameDocRef, {
      uid: credential.user.uid,
      username: normalizedUsername,
      createdAt: nowIso
    });
    await setDoc(doc(db, 'users', credential.user.uid), {
      ...safeUser,
      authUid: credential.user.uid
    });

    return { success: true, user: safeUser };
  } catch (error: unknown) {
    console.error('Registration error:', error);
    return { success: false, error: readableAuthError(error) };
  }
}

/** Authenticate with Firebase Auth and migrate a matching legacy profile on first successful login. */
export async function loginUserFromFirestore(
  username: string,
  password: string
): Promise<AuthResult> {
  if (!username?.trim()) {
    return { success: false, error: 'لطفاً نام کاربری را وارد کنید.' };
  }

  const normalizedUsername = username.trim().toLowerCase();
  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      usernameToAuthEmail(normalizedUsername),
      password
    );
    const existingProfile = await getUserProfileById(credential.user.uid);
    if (existingProfile) {
      const nowIso = new Date().toISOString();
      const updatedUser = {
        ...existingProfile,
        lastLoginAt: nowIso,
        loginCount: (existingProfile.loginCount || 0) + 1
      };
      await updateDoc(doc(db, 'users', credential.user.uid), {
        lastLoginAt: nowIso,
        loginCount: updatedUser.loginCount
      });
      return { success: true, user: updatedUser };
    }

    return { success: false, error: 'پروفایل کاربر پیدا نشد.' };
  } catch (authError: unknown) {
    const authCode = (authError as { code?: string })?.code || '';
    if (authCode !== 'auth/user-not-found') {
      return { success: false, error: readableAuthError(authError) };
    }

    // One-time compatibility path for accounts created before Firebase Auth migration.
    try {
      const usersQuery = query(collection(db, 'users'), where('username', '==', normalizedUsername));
      const snapshot = await getDocs(usersQuery);
      if (snapshot.empty) return { success: false, error: 'کاربری با این نام کاربری پیدا نشد.' };

      const legacyDoc = snapshot.docs[0];
      const legacyUser = legacyDoc.data() as UserAccount;
      if (!legacyUser.password || legacyUser.password !== password) {
        return { success: false, error: 'نام کاربری یا رمز ورود نادرست است.' };
      }

      const migratedUser = await migrateLegacyUser(legacyDoc.id, legacyUser, password);
      return { success: true, user: migratedUser, migrated: true };
    } catch (migrationError: unknown) {
      console.error('Legacy auth migration error:', migrationError);
      return { success: false, error: readableAuthError(migrationError) };
    }
  }
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export async function restoreAuthenticatedUser(): Promise<UserAccount | null> {
  if (!auth.currentUser) return null;
  return getUserProfileById(auth.currentUser.uid);
}

export async function changeAuthenticatedPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      return { success: false, error: 'نشست کاربر معتبر نیست.' };
    }
    if (newPassword.length < 6) {
      return { success: false, error: 'رمز ورود جدید باید حداقل ۶ کاراکتر باشد.' };
    }
    const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
    await reauthenticateWithCredential(currentUser, credential);
    await updatePassword(currentUser, newPassword);
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: readableAuthError(error) };
  }
}

export async function updateUserProfile(
  userId: string,
  updates: Pick<UserAccount, 'displayName' | 'avatarColor'>
): Promise<void> {
  await updateDoc(doc(db, 'users', userId), {
    displayName: updates.displayName,
    avatarColor: updates.avatarColor
  });
}

/** Admin-only legacy compatibility helper. This will be removed after the admin migration. */
export async function fetchAllUsersFromFirestore(): Promise<UserAccount[]> {
  try {
    const snapshot = await getDocs(collection(db, 'users'));
    return snapshot.docs.map(item => publicUser(item.data(), item.id));
  } catch (error) {
    console.error('Fetch users error:', error);
    return [];
  }
}

export async function saveUserDataToFirestore(
  userId: string,
  activities: Activity[],
  goals: Goal[],
  categories: string[]
) {
  try {
    await setDoc(doc(db, 'users', userId), {
      activitiesData: JSON.stringify(activities),
      goalsData: JSON.stringify(goals),
      categoriesData: JSON.stringify(categories),
      lastSyncedAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    console.error('Error saving user data to Firestore:', error);
  }
}

export async function loadUserDataFromFirestore(userId: string) {
  try {
    const snapshot = await getDoc(doc(db, 'users', userId));
    if (snapshot.exists()) {
      const data = snapshot.data();
      return {
        activities: data.activitiesData ? JSON.parse(data.activitiesData) : null,
        goals: data.goalsData ? JSON.parse(data.goalsData) : null,
        categories: data.categoriesData ? JSON.parse(data.categoriesData) : null
      };
    }
  } catch (error) {
    console.error('Error loading user data from Firestore:', error);
  }
  return null;
}
