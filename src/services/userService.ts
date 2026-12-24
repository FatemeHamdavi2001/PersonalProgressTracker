import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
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
  writeBatch,
  updateDoc,
  where
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { UserAccount } from '../types/user';
import { Activity, Goal } from '../types/tracker';
import { readableFirebaseError } from './authErrors';

export interface AuthResult {
  success: boolean;
  user?: UserAccount;
  error?: string;
  migrated?: boolean;
}

const AUTH_EMAIL_DOMAIN = 'auth.personalprogresstracker.local';
const GOOGLE_POPUP_TIMEOUT_MS = 30_000;
const GOOGLE_PROFILE_SYNC_TIMEOUT_MS = 15_000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, code: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      const error = new Error('Operation timed out');
      Object.assign(error, { code });
      reject(error);
    }, timeoutMs);

    promise.then(
      value => {
        clearTimeout(timeout);
        resolve(value);
      },
      error => {
        clearTimeout(timeout);
        reject(error);
      }
    );
  });
}

function usernameToAuthEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${AUTH_EMAIL_DOMAIN}`;
}

function publicUser(data: Record<string, unknown>, id: string): UserAccount {
  const { password: _legacyPassword, ...safeData } = data;
  return { ...safeData, id } as UserAccount;
}

async function getUserProfileById(userId: string): Promise<UserAccount | null> {
  const snapshot = await getDoc(doc(db, 'users', userId));
  return snapshot.exists() ? publicUser(snapshot.data(), snapshot.id) : null;
}

function googleUsernameBase(email: string | null, uid: string): string {
  const emailName = email?.split('@')[0]?.toLowerCase().replace(/[^a-z0-9_]/g, '') || '';
  const base = emailName.length >= 3 ? emailName.slice(0, 24) : `google${uid.slice(0, 8).toLowerCase()}`;
  return base || `google${uid.slice(0, 8).toLowerCase()}`;
}

async function findAvailableGoogleUsername(email: string | null, uid: string): Promise<string> {
  const base = googleUsernameBase(email, uid);
  const candidates = [base, `${base}_${uid.slice(0, 6).toLowerCase()}`];

  for (const candidate of candidates) {
    const snapshot = await getDoc(doc(db, 'usernames', candidate));
    if (!snapshot.exists()) return candidate;
  }

  return `${base}_${uid.slice(-8).toLowerCase()}`;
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
      role: 'user'
    };

    const batch = writeBatch(db);
    batch.set(usernameDocRef, {
      uid: credential.user.uid,
      username: normalizedUsername,
      createdAt: nowIso
    });
    batch.set(doc(db, 'users', credential.user.uid), {
      ...safeUser,
      authUid: credential.user.uid
    });
    await batch.commit();

    return { success: true, user: safeUser };
  } catch (error: unknown) {
    console.error('Registration error:', error);
    return { success: false, error: readableFirebaseError(error) };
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
      return { success: false, error: readableFirebaseError(authError) };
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
      return { success: false, error: readableFirebaseError(migrationError) };
    }
  }
}

/** Authenticate with Google and create a least-privilege Firestore profile on first sign-in. */
export async function loginWithGoogle(): Promise<AuthResult> {
  let stage = 'popup';
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const credential = await withTimeout(
      signInWithPopup(auth, provider),
      GOOGLE_POPUP_TIMEOUT_MS,
      'auth/google-popup-timeout'
    );
    stage = 'profile-read';
    const existingProfile = await withTimeout(
      getUserProfileById(credential.user.uid),
      GOOGLE_PROFILE_SYNC_TIMEOUT_MS,
      'app/google-profile-sync-timeout'
    );
    const nowIso = new Date().toISOString();

    if (existingProfile) {
      const updatedUser = {
        ...existingProfile,
        lastLoginAt: nowIso,
        loginCount: (existingProfile.loginCount || 0) + 1
      };
      stage = 'profile-write';
      await withTimeout(updateDoc(doc(db, 'users', credential.user.uid), {
        lastLoginAt: nowIso,
        loginCount: updatedUser.loginCount
      }), GOOGLE_PROFILE_SYNC_TIMEOUT_MS, 'app/google-profile-sync-timeout');
      return { success: true, user: updatedUser };
    }

    stage = 'username-read';
    const username = await findAvailableGoogleUsername(credential.user.email, credential.user.uid);
    const displayName = credential.user.displayName?.trim()
      || credential.user.email?.split('@')[0]
      || 'Google user';
    const safeUser: UserAccount = {
      id: credential.user.uid,
      username,
      displayName,
      avatarColor: 'teal',
      createdAt: nowIso,
      lastLoginAt: nowIso,
      loginCount: 1,
      role: 'user'
    };

    stage = 'profile-write';
    const batch = writeBatch(db);
    batch.set(doc(db, 'usernames', username), {
      uid: credential.user.uid,
      username,
      createdAt: nowIso
    });
    batch.set(doc(db, 'users', credential.user.uid), {
      ...safeUser,
      authUid: credential.user.uid,
      authProvider: 'google'
    });
    await withTimeout(batch.commit(), GOOGLE_PROFILE_SYNC_TIMEOUT_MS, 'app/google-profile-sync-timeout');

    return { success: true, user: safeUser };
  } catch (error: unknown) {
    const errorCode = (error as { code?: string })?.code || 'unknown';
    console.error('Google authentication error:', { stage, code: errorCode });
    if (stage !== 'popup' && !errorCode.startsWith('auth/')) {
      return { success: false, error: readableFirebaseError({ code: errorCode === 'app/google-profile-sync-timeout' ? errorCode : 'app/google-profile-sync-failed' }) };
    }
    return { success: false, error: readableFirebaseError(error) };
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
    return { success: false, error: readableFirebaseError(error) };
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
