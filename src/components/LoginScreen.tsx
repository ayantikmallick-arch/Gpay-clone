import React, { useEffect, useState } from 'react';
import { ConfirmationResult } from 'firebase/auth';
import {
  ArrowLeft,
  Bell,
  Camera,
  CheckCircle2,
  Loader2,
  Mail,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { ThemeMode } from '../types';
import {
  clearRecaptcha,
  getHostedAuthUrl,
  isNativeCapacitor,
  sendPhoneOtp,
  setHostedAuthUrl,
  signInOrRegisterWithEmail,
  signInWithGoogle,
} from '../firebase';
import { UpiBadge } from './BottomNav';

interface LoginScreenProps {
  theme: ThemeMode;
  initialMobile: string;
  permissionsGranted: boolean;
  onPermissionsDone: () => void;
  onMobileBound: (tenDigitMobile: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  theme,
  initialMobile,
  permissionsGranted,
  onPermissionsDone,
  onMobileBound,
}) => {
  const [step, setStep] = useState<'permissions' | 'mobile' | 'method' | 'otp' | 'email'>(
    permissionsGranted ? 'mobile' : 'permissions'
  );
  const [mobile, setMobile] = useState(initialMobile);
  const [otp, setOtp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [authUrlInput, setAuthUrlInput] = useState<string>(() => getHostedAuthUrl());
  const [showAuthUrlEdit, setShowAuthUrlEdit] = useState<boolean>(false);
  const [loading, setLoading] = useState<
    'google' | 'otp-send' | 'otp-verify' | 'email' | 'perms' | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);

  const isDark = theme === 'dark';
  const cleanMobile = mobile.replace(/\D/g, '').slice(0, 10);
  const isMobileValid = /^[6-9]\d{9}$/.test(cleanMobile);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  useEffect(() => {
    return () => clearRecaptcha();
  }, []);

  const handleRequestPermissions = async () => {
    setLoading('perms');
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach((t) => t.stop());
      }
    } catch {
      // User may deny or device may have no camera; continue gracefully
    }

    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    } catch {
      // ignore if unsupported
    }

    setLoading(null);
    onPermissionsDone();
    setStep('mobile');
  };

  const handleContinueMobile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMobileValid) {
      setError('Enter a valid 10-digit Indian mobile number');
      return;
    }
    setError(null);
    onMobileBound(cleanMobile);
    setStep('method');
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setLoading('google');
    onMobileBound(cleanMobile);
    try {
      await signInWithGoogle(cleanMobile);
      if (isNativeCapacitor()) {
        // System browser opened; clear spinner so user can return or retry
        setLoading(null);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const rawMsg = (err as { message?: string })?.message || '';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/user-cancelled' ||
        rawMsg.toLowerCase().includes('abort') ||
        rawMsg.toLowerCase().includes('closed')
      ) {
        setError('Google sign-in was aborted. Please try again or verify with Mobile OTP.');
      } else {
        setError(rawMsg.replace('Firebase: ', '') || 'Google Sign-In failed. Try again.');
      }
      setLoading(null);
    }
  };

  const handleSendOtp = async () => {
    setError(null);
    setLoading('otp-send');
    onMobileBound(cleanMobile);
    try {
      const res = await sendPhoneOtp(cleanMobile, 'recaptcha-container');
      setConfirmation(res);
      setResendTimer(30);
      setStep('otp');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const msg = (err as { message?: string })?.message || 'Could not send OTP. Try again.';
      if (code === 'auth/operation-not-allowed') {
        setError(
          'India (+91) SMS is disabled in Firebase Console → Auth → Settings → SMS region policy. Enable +91 there or use Email / Google sign-in.'
        );
      } else {
        setError(msg.replace('Firebase: ', ''));
      }
    } finally {
      setLoading(null);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@') || password.length < 6) {
      setError('Enter a valid email and at least 6-character password.');
      return;
    }
    setError(null);
    setLoading('email');
    onMobileBound(cleanMobile);
    try {
      await signInOrRegisterWithEmail(email.trim(), password, fullName.trim());
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Email sign-in failed.';
      setError(msg.replace('Firebase: ', ''));
      setLoading(null);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmation || otp.trim().length !== 6) return;
    setError(null);
    setLoading('otp-verify');
    try {
      await confirmation.confirm(otp.trim());
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Invalid OTP code.';
      setError(msg.replace('Firebase: ', ''));
      setLoading(null);
    }
  };

  return (
    <div
      className={`flex flex-col h-full relative ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      {/* Invisible Firebase reCAPTCHA anchor (kept out of flex flow) */}
      <div id="recaptcha-container" className="hidden" />

      {/* Top Corner Back Bar */}
      <div className="px-4 pt-4 pb-1 flex items-center min-h-[52px]">
        {step !== 'permissions' && step !== 'mobile' && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setStep(step === 'otp' || step === 'email' ? 'method' : 'mobile');
            }}
            aria-label="Back"
            className={`w-10 h-10 -ml-1 rounded-full flex items-center justify-center transition ${
              isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-6 pt-2 pb-4">
        {/* Authentic Google Pay Brand Mark */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-white border border-black/10 shadow-2xs flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          </div>
          <span className="text-xl font-medium tracking-tight">Google Pay</span>
        </div>

        {/* STEP 0: PERMISSIONS */}
        {step === 'permissions' && (
          <div className="mt-8 space-y-5 animate-slide-up">
            <div>
              <h1 className="text-[22px] font-medium leading-snug">
                Permissions to get started
              </h1>
              <p className={`text-xs mt-1.5 leading-relaxed ${isDark ? 'text-[#C4C7C5]' : 'text-[#444746]'}`}>
                Google Pay needs a few permissions to scan UPI QR codes and keep your payments secure.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div
                className={`p-3.5 rounded-2xl border flex items-start gap-3.5 ${
                  isDark ? 'bg-[#1E1F20] border-[#333537]' : 'bg-[#F8FAFD] border-[#E0E3E7]'
                }`}
              >
                <div className="w-9 h-9 rounded-full bg-[#D3E3FD] text-[#0B57D0] flex items-center justify-center shrink-0">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold">Camera</p>
                  <p className="text-[11px] opacity-75 mt-0.5">
                    Scan BharatQR & UPI QR codes at shops and merchants
                  </p>
                </div>
              </div>

              <div
                className={`p-3.5 rounded-2xl border flex items-start gap-3.5 ${
                  isDark ? 'bg-[#1E1F20] border-[#333537]' : 'bg-[#F8FAFD] border-[#E0E3E7]'
                }`}
              >
                <div className="w-9 h-9 rounded-full bg-[#D3E3FD] text-[#0B57D0] flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold">Notifications</p>
                  <p className="text-[11px] opacity-75 mt-0.5">
                    Receive instant payment confirmations and alerts
                  </p>
                </div>
              </div>

              <div
                className={`p-3.5 rounded-2xl border flex items-start gap-3.5 ${
                  isDark ? 'bg-[#1E1F20] border-[#333537]' : 'bg-[#F8FAFD] border-[#E0E3E7]'
                }`}
              >
                <div className="w-9 h-9 rounded-full bg-[#D3E3FD] text-[#0B57D0] flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold">Phone & SMS Verification</p>
                  <p className="text-[11px] opacity-75 mt-0.5">
                    Verify your mobile number to link your UPI ID and bank accounts
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 1: COMPULSORY MOBILE NUMBER */}
        {step === 'mobile' && (
          <form onSubmit={handleContinueMobile} className="mt-8 space-y-5 animate-slide-up">
            <div>
              <h1 className="text-[22px] font-medium leading-snug">
                Enter your mobile number
              </h1>
              <p className={`text-xs mt-1.5 ${isDark ? 'text-[#C4C7C5]' : 'text-[#444746]'}`}>
                Required to link your UPI number and bank accounts
              </p>
            </div>

            <div
              className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 transition ${
                isDark
                  ? 'bg-[#1E1F20] border-[#333537] focus-within:border-[#A8C7FA]'
                  : 'bg-[#F8FAFD] border-[#DADCE0] focus-within:border-[#0B57D0]'
              }`}
            >
              <span className="text-sm font-medium pr-2 border-r border-current/15 select-none">
                🇮🇳 +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                autoFocus
                maxLength={10}
                placeholder="Enter 10-digit mobile number"
                value={cleanMobile}
                onChange={(e) => {
                  setError(null);
                  setMobile(e.target.value.replace(/\D/g, '').slice(0, 10));
                }}
                className="flex-1 bg-transparent text-base font-medium tabular-nums outline-none tracking-wide"
              />
            </div>

            {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={!isMobileValid}
              className={`w-full py-3 rounded-full text-sm font-medium transition ${
                isMobileValid
                  ? 'bg-[#0B57D0] hover:bg-[#0842A0] text-white'
                  : 'bg-black/10 text-current/40 cursor-not-allowed'
              }`}
            >
              Continue
            </button>
          </form>
        )}

        {/* STEP 2: CHOOSE GOOGLE OR PHONE OTP */}
        {step === 'method' && (
          <div className="mt-6 space-y-5 animate-slide-up">
            <div>
              <h1 className="text-[22px] font-medium leading-snug">Verify & sign in</h1>
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-[#D3E3FD]/50 text-[#0B57D0]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>UPI Mobile: +91 {cleanMobile}</span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                disabled={loading !== null}
                onClick={handleGoogleLogin}
                className={`w-full py-3.5 px-4 rounded-2xl border flex items-center justify-center gap-3 text-sm font-medium transition ${
                  isDark
                    ? 'bg-[#1E1F20] border-[#333537] hover:bg-[#282A2C]'
                    : 'bg-white border-[#DADCE0] hover:bg-[#F8FAFD] shadow-2xs'
                }`}
              >
                {loading === 'google' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                <span>Continue with Google</span>
              </button>

              {isNativeCapacitor() && (
                <div className="text-center">
                  {showAuthUrlEdit ? (
                    <div className="flex gap-1.5 mt-1">
                      <input
                        type="url"
                        value={authUrlInput}
                        onChange={(e) => setAuthUrlInput(e.target.value)}
                        placeholder="https://your-app.vercel.app/auth.html"
                        className="flex-1 text-[11px] px-2.5 py-1.5 rounded-lg border border-current/20 bg-transparent outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setHostedAuthUrl(authUrlInput);
                          setShowAuthUrlEdit(false);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0B57D0] text-white text-[11px] font-semibold"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowAuthUrlEdit(true)}
                      className="text-[10px] opacity-60 hover:opacity-100 underline"
                    >
                      Hosted Auth URL: {authUrlInput}
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3 text-[11px] opacity-50">
                <span className="flex-1 h-px bg-current/30" />
                <span>OR</span>
                <span className="flex-1 h-px bg-current/30" />
              </div>

              <button
                type="button"
                disabled={loading !== null}
                onClick={handleSendOtp}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#0B57D0] hover:bg-[#0842A0] text-white text-sm font-medium flex items-center justify-center gap-2 transition"
              >
                {loading === 'otp-send' && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Verify with Mobile OTP</span>
              </button>

              <button
                type="button"
                disabled={loading !== null}
                onClick={() => {
                  setError(null);
                  setStep('email');
                }}
                className={`w-full py-3 px-4 rounded-2xl border flex items-center justify-center gap-2.5 text-sm font-medium transition ${
                  isDark
                    ? 'bg-[#1E1F20] border-[#333537] hover:bg-[#282A2C]'
                    : 'bg-[#F8FAFD] border-[#DADCE0] hover:bg-[#F0F4F9]'
                }`}
              >
                <Mail className="w-4 h-4 text-[#0B57D0]" />
                <span>Continue with Email</span>
              </button>
            </div>

            {error && (
              <p className="text-xs text-rose-500 font-medium leading-relaxed">{error}</p>
            )}
          </div>
        )}

        {/* STEP 3B: EMAIL & PASSWORD SIGN IN */}
        {step === 'email' && (
          <form onSubmit={handleEmailAuth} className="mt-6 space-y-3.5 animate-slide-up">
            <div>
              <h1 className="text-[22px] font-medium leading-snug">Sign in with Email</h1>
              <p className={`text-xs mt-1 ${isDark ? 'text-[#C4C7C5]' : 'text-[#444746]'}`}>
                UPI Mobile: +91 {cleanMobile}
              </p>
            </div>

            <input
              type="text"
              placeholder="Full name (for new account)"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={`w-full text-xs rounded-xl px-3.5 py-3 border outline-none ${
                isDark
                  ? 'bg-[#1E1F20] border-[#333537] focus:border-[#A8C7FA]'
                  : 'bg-[#F8FAFD] border-[#DADCE0] focus:border-[#0B57D0]'
              }`}
            />

            <input
              type="email"
              required
              autoFocus
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full text-xs rounded-xl px-3.5 py-3 border outline-none ${
                isDark
                  ? 'bg-[#1E1F20] border-[#333537] focus:border-[#A8C7FA]'
                  : 'bg-[#F8FAFD] border-[#DADCE0] focus:border-[#0B57D0]'
              }`}
            />

            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full text-xs rounded-xl px-3.5 py-3 border outline-none ${
                isDark
                  ? 'bg-[#1E1F20] border-[#333537] focus:border-[#A8C7FA]'
                  : 'bg-[#F8FAFD] border-[#DADCE0] focus:border-[#0B57D0]'
              }`}
            />

            {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={loading !== null}
              className="w-full py-3 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-sm font-medium flex items-center justify-center gap-2 transition"
            >
              {loading === 'email' && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Sign in / Create Account</span>
            </button>
          </form>
        )}

        {/* STEP 3: 6-DIGIT OTP VERIFICATION */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5 animate-slide-up">
            <div>
              <h1 className="text-[22px] font-medium leading-snug">Enter 6-digit OTP</h1>
              <p className={`text-xs mt-1.5 ${isDark ? 'text-[#C4C7C5]' : 'text-[#444746]'}`}>
                Sent via SMS to +91 {cleanMobile}
              </p>
            </div>

            <input
              type="text"
              inputMode="numeric"
              autoFocus
              maxLength={6}
              placeholder="• • • • • •"
              value={otp}
              onChange={(e) => {
                setError(null);
                setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
              }}
              className={`w-full text-center text-2xl font-semibold tracking-[0.4em] tabular-nums rounded-2xl border py-3.5 outline-none ${
                isDark
                  ? 'bg-[#1E1F20] border-[#333537] focus:border-[#A8C7FA]'
                  : 'bg-[#F8FAFD] border-[#DADCE0] focus:border-[#0B57D0]'
              }`}
            />

            {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={otp.length !== 6 || loading !== null}
              className={`w-full py-3 rounded-full text-sm font-medium flex items-center justify-center gap-2 transition ${
                otp.length === 6
                  ? 'bg-[#0B57D0] hover:bg-[#0842A0] text-white'
                  : 'bg-black/10 text-current/40 cursor-not-allowed'
              }`}
            >
              {loading === 'otp-verify' && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Verify & Continue</span>
            </button>

            <div className="text-center">
              <button
                type="button"
                disabled={resendTimer > 0 || loading !== null}
                onClick={handleSendOtp}
                className="text-xs font-medium text-[#0B57D0] disabled:opacity-50"
              >
                {resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 pb-6 pt-3 space-y-4">
        {step === 'permissions' && (
          <button
            type="button"
            disabled={loading === 'perms'}
            onClick={handleRequestPermissions}
            className="w-full py-3 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-sm font-medium flex items-center justify-center gap-2 transition"
          >
            {loading === 'perms' && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Allow & Continue</span>
          </button>
        )}

        <div className="flex items-center justify-center gap-1.5 text-[11px] opacity-65">
          <ShieldCheck className="w-3.5 h-3.5 text-[#146C2E]" />
          <span>Secured by Google & NPCI</span>
        </div>
        <UpiBadge theme={theme} />
      </div>
    </div>
  );
};
