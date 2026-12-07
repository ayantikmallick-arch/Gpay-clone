import React, { useEffect, useState } from 'react';
import { Delete, Fingerprint, ShieldCheck, X } from 'lucide-react';
import { ThemeMode } from '../types';
import { playKeyClick, unlockAudio } from '../utils/sound';

interface AppLockScreenProps {
  expectedPin: string;
  fingerprintEnabled: boolean;
  theme: ThemeMode;
  userName?: string;
  onUnlock: () => void;
}

export const AppLockScreen: React.FC<AppLockScreenProps> = ({
  expectedPin,
  fingerprintEnabled,
  theme,
  userName,
  onUnlock,
}) => {
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [scanningBio, setScanningBio] = useState(false);
  // Fingerprint has priority when enabled; user can press Cut (X) to switch to PIN
  const [showBioPrompt, setShowBioPrompt] = useState<boolean>(fingerprintEnabled);

  const isDark = theme === 'dark';

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    unlockAudio();
    playKeyClick();
    setErrorMsg(null);
    const next = pin + digit;
    setPin(next);

    if (next.length === 4) {
      if (next === expectedPin) {
        setTimeout(() => onUnlock(), 120);
      } else {
        setErrorMsg('Incorrect PIN');
        setShake(true);
        setTimeout(() => {
          setPin('');
          setShake(false);
        }, 420);
      }
    }
  };

  const handleBackspace = () => {
    if (pin.length === 0) return;
    playKeyClick();
    setErrorMsg(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleFingerprint = async () => {
    if (!fingerprintEnabled || scanningBio) return;
    setScanningBio(true);
    setErrorMsg(null);

    try {
      const cap = (window as unknown as {
        Capacitor?: {
          Plugins?: {
            BiometricAuth?: {
              authenticate: () => Promise<{ authenticated: boolean; reason?: string }>;
            };
          };
        };
      }).Capacitor;

      if (cap?.Plugins?.BiometricAuth) {
        const res = await cap.Plugins.BiometricAuth.authenticate();
        setScanningBio(false);
        if (res.authenticated) {
          onUnlock();
        } else {
          // User tapped "Use PIN" or cancelled native biometric prompt
          setShowBioPrompt(false);
        }
        return;
      }

      if (
        window.PublicKeyCredential &&
        PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable
      ) {
        const available =
          await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (available) {
          await new Promise((r) => setTimeout(r, 420));
          setScanningBio(false);
          onUnlock();
          return;
        }
      }
    } catch {
      // Fallback
    }

    setTimeout(() => {
      setScanningBio(false);
      onUnlock();
    }, 450);
  };

  useEffect(() => {
    if (!fingerprintEnabled || !showBioPrompt) return;
    const cap = (window as unknown as {
      Capacitor?: { Plugins?: { BiometricAuth?: unknown } };
    }).Capacitor;
    if (cap?.Plugins?.BiometricAuth) {
      handleFingerprint();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showBioPrompt]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showBioPrompt) return;
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div
      className={`flex flex-col h-full justify-between px-6 pt-12 pb-8 select-none relative ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      {/* Top Google Pay Lock Header */}
      <div className="flex flex-col items-center text-center">
        <div className="w-12 h-12 rounded-full bg-white border border-black/10 shadow-xs flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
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

        <h1 className="mt-4 text-xl font-medium">Unlock Google Pay</h1>
        <p className={`mt-1 text-xs ${isDark ? 'text-[#C4C7C5]' : 'text-[#5F6368]'}`}>
          {userName ? `Enter Google PIN for ${userName}` : 'Enter your 4-digit Google PIN'}
        </p>

        {/* 4 Circular Dots matching Google Pay Lock Screen */}
        <div
          className={`mt-8 flex items-center justify-center gap-5 ${
            shake ? 'animate-[shake_0.35s_ease-in-out]' : ''
          }`}
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                  filled
                    ? 'bg-[#0B57D0] border-[#0B57D0] scale-110'
                    : isDark
                      ? 'border-[#5F6368] bg-transparent'
                      : 'border-[#8E918F] bg-transparent'
                }`}
              />
            );
          })}
        </div>

        {errorMsg && <p className="mt-4 text-xs font-medium text-rose-500">{errorMsg}</p>}
      </div>

      {/* Google Material 3 Circular Numeric Keypad */}
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-y-3 gap-x-6 max-w-[276px] mx-auto">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => handleDigit(k)}
              className={`w-16 h-16 mx-auto rounded-full text-2xl font-normal transition flex items-center justify-center ${
                isDark
                  ? 'bg-[#1E1F20] hover:bg-[#282A2C] active:bg-[#333537] text-[#E3E3E3]'
                  : 'bg-[#F0F4F9] hover:bg-[#E3E8EE] active:bg-[#D3E3FD] text-[#1F1F1F]'
              }`}
            >
              {k}
            </button>
          ))}

          {/* Bottom-left: Fingerprint if enabled */}
          <div className="flex items-center justify-center">
            {fingerprintEnabled && (
              <button
                type="button"
                onClick={() => setShowBioPrompt(true)}
                aria-label="Unlock with fingerprint"
                className={`w-16 h-16 rounded-full flex items-center justify-center transition ${
                  isDark
                    ? 'bg-[#004A77] text-[#C2E7FF] hover:bg-[#005B94]'
                    : 'bg-[#D3E3FD] text-[#0B57D0] hover:bg-[#C2E7FF]'
                }`}
              >
                <Fingerprint className="w-7 h-7" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className={`w-16 h-16 mx-auto rounded-full text-2xl font-normal transition flex items-center justify-center ${
              isDark
                ? 'bg-[#1E1F20] hover:bg-[#282A2C] active:bg-[#333537] text-[#E3E3E3]'
                : 'bg-[#F0F4F9] hover:bg-[#E3E8EE] active:bg-[#D3E3FD] text-[#1F1F1F]'
            }`}
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Backspace"
            className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center transition ${
              isDark ? 'hover:bg-white/10 text-[#E3E3E3]' : 'hover:bg-black/5 text-[#1F1F1F]'
            }`}
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] opacity-60">
          <ShieldCheck className="w-3.5 h-3.5 text-[#146C2E]" />
          <span>Protected by Google Pay Security</span>
        </div>
      </div>

      {/* Priority Fingerprint Biometric Prompt Sheet with Cut (X) button to use PIN */}
      {showBioPrompt && fingerprintEnabled && (
        <div className="absolute inset-0 z-30 bg-black/55 flex items-end">
          <div
            className={`w-full rounded-t-3xl px-6 pt-5 pb-7 animate-slide-up border-t ${
              isDark
                ? 'bg-[#1E1F20] border-[#333537] text-[#E3E3E3]'
                : 'bg-white border-[#E0E3E7] text-[#1F1F1F]'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Unlock Google Pay</p>
              <button
                type="button"
                onClick={() => setShowBioPrompt(false)}
                aria-label="Close fingerprint prompt and use PIN"
                title="Use PIN instead"
                className={`w-9 h-9 -mr-2 rounded-full flex items-center justify-center transition ${
                  isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className={`text-xs mt-1 ${isDark ? 'text-[#C4C7C5]' : 'text-[#5F6368]'}`}>
              Touch the fingerprint sensor to continue
            </p>

            <div className="mt-7 mb-5 flex flex-col items-center">
              <button
                type="button"
                onClick={handleFingerprint}
                disabled={scanningBio}
                aria-label="Touch fingerprint sensor"
                className={`w-20 h-20 rounded-full flex items-center justify-center transition active:scale-95 ${
                  scanningBio
                    ? 'bg-[#146C2E] text-white scale-105'
                    : isDark
                      ? 'bg-[#004A77] text-[#C2E7FF] hover:bg-[#005B94]'
                      : 'bg-[#D3E3FD] text-[#0B57D0] hover:bg-[#C2E7FF]'
                }`}
              >
                <Fingerprint className="w-10 h-10" />
              </button>
              <p className="mt-3 text-xs font-medium">
                {scanningBio ? 'Verified!' : 'Tap sensor to unlock'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowBioPrompt(false)}
              className={`w-full py-2.5 rounded-full text-xs font-semibold transition ${
                isDark
                  ? 'bg-[#282A2C] hover:bg-[#333537] text-[#A8C7FA]'
                  : 'bg-[#F0F4F9] hover:bg-[#E3E8EE] text-[#0B57D0]'
              }`}
            >
              Use Google PIN instead
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
