import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps } from 'firebase/app';
import {
    createUserWithEmailAndPassword,
    deleteUser,
    getAuth,
    signInWithEmailAndPassword,
    signOut,
    updatePassword,
    updateProfile,
} from 'firebase/auth';
import { get, getDatabase, ref, runTransaction, set } from 'firebase/database';
import { getFirebaseAuth, isFirebaseConfigured } from './firebaseConfig';

const USERS_KEY = '@proveggies/users';
const CURRENT_USER_KEY = '@proveggies/current-user';

export type UserRecord = {
  fullName: string;
  username: string;
  email: string;
  password: string;
  uid?: string;
  profilePhoto?: string;
};

const normalize = (value: string) => value.trim().toLowerCase();

const getDb = () => {
  const auth = getFirebaseAuth(); // otomatis memicu initializeApp() di firebaseConfig.ts
  return getDatabase(auth.app);
};

const readUsers = async (): Promise<UserRecord[]> => {
  const storedUsers = await AsyncStorage.getItem(USERS_KEY);
  return storedUsers ? (JSON.parse(storedUsers) as UserRecord[]) : [];
};

export const register = async (user: UserRecord) => {
  const users = await readUsers();
  const username = normalize(user.username);
  const email = normalize(user.email);
  let uid: string | undefined;

  if (users.some((item) => normalize(item.username) === username)) {
    throw new Error('Username sudah digunakan. Pilih username lain.');
  }

  if (users.some((item) => normalize(item.email) === email)) {
    throw new Error('Email sudah terdaftar.');
  }

  if (isFirebaseConfigured()) {
    const db = getDb();
    const usernameSnap = await get(ref(db, `usernames/${username}`));
    if (usernameSnap.exists()) {
      throw new Error('Username sudah digunakan. Pilih username lain.');
    }

    let credential;
    try {
      credential = await createUserWithEmailAndPassword(getFirebaseAuth(), email, user.password);
    } catch (error) {
      const code = typeof error === 'object' && error !== null && 'code' in error
        ? String(error.code)
        : '';
      if (code === 'auth/email-already-in-use') {
        throw new Error('Email sudah terdaftar. Gunakan email lain atau masuk ke akun Anda.');
      }
      throw error;
    }

    uid = credential.user.uid;
    try {
      const usernameClaim = await runTransaction(ref(db, `usernames/${username}`), (existing) => {
        if (existing !== null) return;
        return { email, uid, fullName: user.fullName };
      });

      if (!usernameClaim.committed) {
        throw new Error('Username sudah digunakan. Pilih username lain.');
      }
    } catch (error) {
      try {
        await deleteUser(credential.user);
      } catch {
        // Keep the registration error visible if Firebase cleanup also fails.
      }
      throw error;
    }
  }

  const savedUser = { ...user, username, email, ...(uid ? { uid } : {}) };
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify([...users, savedUser]));
  return savedUser;
};

export const login = async (identifier: string, password: string) => {
  const cleanIdentifier = normalize(identifier);

  if (isFirebaseConfigured()) {
    let email = cleanIdentifier;
    let username = cleanIdentifier;
    let fullName: string | undefined;

    if (!cleanIdentifier.includes('@')) {
      const db = getDb();
      const snap = await get(ref(db, `usernames/${cleanIdentifier}`));

      if (!snap.exists()) {
        throw new Error('Username atau password salah.');
      }

      const account = snap.val() as { email: string; fullName?: string };
      email = account.email;
      fullName = account.fullName;
    }

    const credential = await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
    const localUser = (await readUsers()).find((user) => normalize(user.email) === email);
    username = localUser?.username ?? credential.user.displayName ?? email.split('@')[0];

    const sessionUser: UserRecord = {
      fullName: fullName ?? localUser?.fullName ?? credential.user.displayName ?? username,
      username,
      email: credential.user.email ?? email,
      password: '', // tidak perlu menyimpan password di sesi lokal
      uid: credential.user.uid,
    };

    await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(sessionUser));
    return sessionUser;
  }

  // Fallback jika Firebase belum dikonfigurasi
  const users = await readUsers();
  const localUser = users.find(
    (item) =>
      (normalize(item.username) === cleanIdentifier || normalize(item.email) === cleanIdentifier) &&
      item.password === password,
  );

  if (!localUser) {
    throw new Error('Username atau password salah.');
  }

  await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(localUser));
  return localUser;
};

export const readCurrentUser = async (): Promise<UserRecord | null> => {
  const storedUser = await AsyncStorage.getItem(CURRENT_USER_KEY);
  return storedUser ? (JSON.parse(storedUser) as UserRecord) : null;
};

export const readCurrentUserUid = async (): Promise<string | null> => {
  const currentUser = await readCurrentUser();
  if (!currentUser) return null;
  if (currentUser.uid) return currentUser.uid;
  if (isFirebaseConfigured()) return getFirebaseAuth().currentUser?.uid ?? null;
  return null;
};

export const signOutCurrentUser = async () => {
  if (isFirebaseConfigured()) {
    const auth = getFirebaseAuth();
    if (auth.currentUser) await signOut(auth);
  }

  await AsyncStorage.removeItem(CURRENT_USER_KEY);
};

export const updateCurrentUser = async (
  changes: Partial<Pick<UserRecord, 'fullName' | 'email' | 'password' | 'profilePhoto'>>,
) => {
  const currentUser = await readCurrentUser();
  if (!currentUser) throw new Error('Sesi pengguna tidak ditemukan.');

  const users = await readUsers();
  const nextUser = { ...currentUser, ...changes };
  const updatedUsers = users.map((user) =>
    user.username === currentUser.username ? nextUser : user,
  );
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
  await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(nextUser));

  if (getApps().length > 0) {
    const firebaseUser = getAuth().currentUser;
    if (firebaseUser) {
      await updateProfile(firebaseUser, {
        displayName: changes.fullName,
        photoURL: changes.profilePhoto,
      });
      if (changes.password) await updatePassword(firebaseUser, changes.password);
    }
  }

  return nextUser;
};

export const updateCurrentUserPassword = async (password: string) => {
  const currentUser = await readCurrentUser();
  if (!currentUser) throw new Error('Sesi pengguna tidak ditemukan.');

  return updateCurrentUser({ password });
};

export const deleteCurrentUser = async () => {
  const currentUser = await readCurrentUser();
  if (!currentUser) throw new Error('Sesi pengguna tidak ditemukan.');

  if (getApps().length > 0) {
    const db = getDb();
    await set(ref(db, `usernames/${normalize(currentUser.username)}`), null);

    const firebaseUser = getAuth().currentUser;
    if (firebaseUser) await deleteUser(firebaseUser);
  }

  const users = await readUsers();
  await AsyncStorage.setItem(
    USERS_KEY,
    JSON.stringify(users.filter((user) => user.username !== currentUser.username)),
  );
  await AsyncStorage.removeItem(CURRENT_USER_KEY);
};