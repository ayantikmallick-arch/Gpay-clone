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

export async function signInWithGoogle(): Promise<void> {
  const isNative = Boolean(
    (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
      ?.isNativePlatform?.()
  );

  if (isNative) {
    throw new Error(
      'Google OAuth redirect is blocked in Android WebView without native SHA-1 setup. Please use Mobile OTP or Email sign-in in the APK.'
    );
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
