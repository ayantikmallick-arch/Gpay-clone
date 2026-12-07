import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import {
  ConfirmationResult,
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { UserProfile } from './types';

const firebaseConfig = {
  apiKey: 'AIzaSyAZi0Z4j6gGcLmJkAbtXXuXuNDq_7xtToQ',
  authDomain: 'paygpayfake.firebaseapp.com',
  projectId: 'paygpayfake',
  storageBucket: 'paygpayfake.firebasestorage.app',
  messagingSenderId: '657212291488',
  appId: '1:657212291488:web:b6115a64bceb05ec2b4cc5',
  measurementId: 'G-JXTPKXJQ5Q',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Initialize Analytics only in supported browser contexts
isSupported()
  .then((supported) => {
    if (supported) {
      getAnalytics(app);
    }
  })
  .catch(() => {});

const STORAGE_KEY_EXTERNAL_AUTH = 'gpay_external_google_user_v1';
const STORAGE_KEY_AUTH_URL = 'gpay_vercel_auth_url_v1';
export const DEFAULT_VERCEL_AUTH_URL = 'https://gpay-clone-ruby.vercel.app/auth.html';

export function getHostedAuthUrl(): string {
  try {
    return localStorage.getItem(STORAGE_KEY_AUTH_URL) || DEFAULT_VERCEL_AUTH_URL;
  } catch {
    return DEFAULT_VERCEL_AUTH_URL;
  }
}

export function setHostedAuthUrl(url: string): void {
  try {
    localStorage.setItem(STORAGE_KEY_AUTH_URL, url.trim());
  } catch {
    // ignore
  }
}

export function isNativeCapacitor(): boolean {
  return Boolean(
    (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
      ?.isNativePlatform?.()
  );
}

export function saveExternalGoogleProfile(data: {
  uid: string;
  name: string;
  email: string;
  photo: string;
  mobile: string;
}): UserProfile {
  const rawName = data.name.trim() || data.email.split('@')[0] || 'Google User';
  const rawLocal =
    (data.email.split('@')[0] || rawName)
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '')
      .slice(0, 24) || 'user';
  const cleanMob = data.mobile.replace(/\D/g, '').slice(-10);

  const profile: UserProfile = {
    isSignedIn: true,
    name: rawName,
    email: data.email,
    photoURL: data.photo || null,
    upiLocal: rawLocal,
    upiId: `${rawLocal}@okicici`,
    upiNumber: cleanMob.length === 10 ? cleanMob : deterministicUpiNumber(data.uid || rawLocal),
  };

  try {
    localStorage.setItem(STORAGE_KEY_EXTERNAL_AUTH, JSON.stringify(profile));
  } catch {
    // ignore
  }
  return profile;
}

export function loadExternalGoogleProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_EXTERNAL_AUTH);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

export function clearExternalGoogleProfile(): void {
  try {
    localStorage.removeItem(STORAGE_KEY_EXTERNAL_AUTH);
  } catch {
    // ignore
  }
}

export async function signInWithGoogle(mobile?: string): Promise<void> {
  if (isNativeCapacitor()) {
    const base = getHostedAuthUrl();
    const sep = base.includes('?') ? '&' : '?';
    const cleanMob = (mobile || '').replace(/\D/g, '').slice(-10);
    const target = `${base}${sep}mobile=${encodeURIComponent(cleanMob)}&redirect=${encodeURIComponent('com.paygpay://auth')}`;
    window.open(target, '_system');
    return;
  }

  await signInWithPopup(auth, googleProvider);
}

// Clear any leftover redirect state safely on startup
getRedirectResult(auth).catch(() => {});

export async function signInOrRegisterWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<void> {
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (displayName?.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
    } else {
      throw err;
    }
  }
}

export async function signOutGoogle(): Promise<void> {
  clearExternalGoogleProfile();
  await signOut(auth);
}

let recaptchaInstance: RecaptchaVerifier | null = null;

export function clearRecaptcha(): void {
  if (recaptchaInstance) {
    try {
      recaptchaInstance.clear();
    } catch {
      // ignore
    }
    recaptchaInstance = null;
  }
}

export async function sendPhoneOtp(
  tenDigitMobile: string,
  containerId: string
): Promise<ConfirmationResult> {
  clearRecaptcha();
  recaptchaInstance = new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });
  const e164 = `+91${tenDigitMobile.replace(/\D/g, '').slice(-10)}`;
  return signInWithPhoneNumber(auth, e164, recaptchaInstance);
}

function deterministicUpiNumber(uid: string): string {
  let hash = 2166136261;
  for (let i = 0; i < uid.length; i++) {
    hash ^= uid.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = Math.abs(hash) % 900000000;
  return `9${String(num).padStart(9, '0')}`;
}

export function deriveUserProfile(
  user: User | null,
  boundMobile?: string | null
): UserProfile {
  const cleanBound = boundMobile?.replace(/\D/g, '').slice(-10);

  if (!user) {
    return {
      isSignedIn: false,
      name: 'Alex Mercer',
      email: '',
      photoURL: null,
      upiLocal: 'alexmercer',
      upiId: 'alexmercer@okicici',
      upiNumber: cleanBound && cleanBound.length === 10 ? cleanBound : '8812198142',
    };
  }

  let upiNumber =
    cleanBound && cleanBound.length === 10 ? cleanBound : deterministicUpiNumber(user.uid);
  if (user.phoneNumber) {
    const digits = user.phoneNumber.replace(/\D/g, '');
    if (digits.length >= 10) {
      upiNumber = digits.slice(-10);
    }
  }

  const isPhoneOnlyUser = !user.email && !user.displayName;
  const rawName =
    user.displayName?.trim() ||
    user.email?.split('@')[0] ||
    (isPhoneOnlyUser ? `+91 ${upiNumber}` : 'Google User');

  const rawLocal = isPhoneOnlyUser
    ? upiNumber
    : (user.email?.split('@')[0] || rawName)
        .toLowerCase()
        .replace(/[^a-z0-9._-]/g, '')
        .slice(0, 24) || upiNumber;

  return {
    isSignedIn: true,
    name: rawName,
    email: user.email || `+91 ${upiNumber}`,
    photoURL: user.photoURL || null,
    upiLocal: rawLocal,
    upiId: `${rawLocal}@okicici`,
    upiNumber,
  };
}
