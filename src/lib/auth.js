export const AUTH_STORAGE_KEY = 'rectify-auth-session';
export const CURRENT_USER_STORAGE_KEY = 'currentUser';
const AUTH_USERS_STORAGE_KEY = 'rectify-auth-users';

function canUseStorage() {
  return typeof window !== 'undefined';
}

function readJson(key, fallback = null) {
  if (!canUseStorage()) {
    return fallback;
  }

  const rawValue = window.localStorage.getItem(key);

  if (!rawValue) {
    return fallback;
  }

  try {
    return JSON.parse(rawValue);
  } catch (error) {
    console.warn(`Unable to read ${key} from localStorage.`, error);
    return fallback;
  }
}

function writeJson(key, value) {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.setItem(key, JSON.stringify(value));
}

function readUserRecords() {
  const records = readJson(AUTH_USERS_STORAGE_KEY, []);
  return Array.isArray(records) ? records : [];
}

function writeUserRecords(records) {
  writeJson(AUTH_USERS_STORAGE_KEY, Array.isArray(records) ? records : []);
}

function normalizeUser(payload, fallbackEmail = '') {
  const user = payload?.user || payload?.data?.user || payload?.account || payload?.current_user || payload;

  if (!user || typeof user !== 'object') {
    return fallbackEmail ? { email: fallbackEmail } : null;
  }

  return {
    name: user.name || user.fullName || user.full_name || '',
    email: (user.email || fallbackEmail || '').trim().toLowerCase(),
    id: user.id || user.user_id || user._id || '',
    role: user.role || '',
    createdAt: user.createdAt || user.created_at || '',
    token: payload?.token || payload?.accessToken || payload?.access_token || payload?.sessionToken || '',
  };
}

function normalizeStoredUser(record, fallbackEmail = '') {
  if (!record || typeof record !== 'object') {
    return fallbackEmail ? { email: fallbackEmail } : null;
  }

  return {
    name: record.name || '',
    email: (record.email || fallbackEmail || '').trim().toLowerCase(),
    password: record.password || '',
    id: record.id || record.user_id || '',
    role: record.role || '',
    createdAt: record.createdAt || record.created_at || '',
  };
}

function findStoredUser(email) {
  const normalizedEmail = email.trim().toLowerCase();
  return readUserRecords().map((record) => normalizeStoredUser(record)).find((record) => record?.email === normalizedEmail) || null;
}

function cacheCurrentUser(user) {
  if (!user || !user.email) {
    return;
  }

  writeJson(CURRENT_USER_STORAGE_KEY, user);

  writeJson(AUTH_STORAGE_KEY, {
    email: user.email,
    name: user.name || '',
    token: user.token || '',
    lastSyncedAt: new Date().toISOString(),
  });
}

export function getStoredLogin() {
  return readJson(AUTH_STORAGE_KEY, null);
}

export function getCurrentUser() {
  return readJson(CURRENT_USER_STORAGE_KEY, null);
}

export function isLoggedIn() {
  return Boolean(getCurrentUser()?.email);
}

export async function saveSignup(credentials) {
  if (!canUseStorage()) {
    return { ok: false, message: 'Signup is only available in the browser.' };
  }

  const requestBody = {
    name: credentials.name.trim(),
    email: credentials.email.trim().toLowerCase(),
    password: credentials.password,
  };

  const existingUser = findStoredUser(requestBody.email);
  if (existingUser) {
    return { ok: false, message: 'An account with this email already exists.' };
  }

  const createdUser = {
    id: `user-${Date.now()}`,
    name: requestBody.name,
    email: requestBody.email,
    password: requestBody.password,
    role: 'user',
    createdAt: new Date().toISOString(),
  };

  writeUserRecords([createdUser, ...readUserRecords()]);

  const user = normalizeStoredUser(createdUser, requestBody.email);

  return { ok: true, user };
}

export async function saveLogin(email, password) {
  if (!canUseStorage()) {
    return { ok: false, message: 'Login is only available in the browser.' };
  }

  const requestEmail = email.trim().toLowerCase();
  const storedUser = findStoredUser(requestEmail);

  if (!storedUser) {
    return { ok: false, message: 'No account found for this email. Please sign up first.' };
  }

  if (storedUser.password !== password) {
    return { ok: false, message: 'Email or password is incorrect.' };
  }

  const user = normalizeStoredUser(storedUser, requestEmail);
  const sessionUser = {
    ...user,
    token: '',
  };

  if (user?.email) {
    cacheCurrentUser(sessionUser);
  }

  return { ok: true, user: sessionUser };
}

export function clearLogin() {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
}
