import React, { useState } from 'react';
import { Check, Delete, Fingerprint, Lock, ShieldCheck } from 'lucide-react';
import { ThemeMode } from '../types';
import { playKeyClick, unlockAudio } from '../utils/sound';
import { UpiBadge } from './BottomNav';

interface PinSetupScreenProps {
  theme: ThemeMode;
  onComplete: (appPin: string, upiPin: string, enableFingerprint: boolean) => void;
}

export const PinSetupScreen: React.FC<PinSetupScreenProps> = ({ theme, onComplete }) => {
  const [step, setStep] = useState<'app-pin' | 'upi-pin'>('app-pin');
  const [appPin, setAppPin] = useState('');
  const [upiPin, setUpiPin] = useState('');
  const [enableFingerprint, setEnableFingerprint] = useState(true);

  const isDark = theme === 'dark';
  const currentPin = step === 'app-pin' ? appPin : upiPin;
  const setCurrentPin = step === 'app-pin' ? setAppPin : setUpiPin;

  const handleDigit = (digit: string) => {
    if (currentPin.length >= 4) return;
    unlockAudio();
    playKeyClick();
    setCurrentPin((prev) => prev + digit);
  };

  const handleBackspace = () => {
    if (currentPin.length === 0) return;
    playKeyClick();
    setCurrentPin((prev) => prev.slice(0, -1));
  };

  const handleConfirm = () => {
    if (currentPin.length !== 4) return;
    if (step === 'app-pin') {
      setStep('upi-pin');
    } else {
      onComplete(appPin, upiPin, enableFingerprint);
    }
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div
      className={`flex flex-col h-full justify-between select-none ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      <div className="px-6 pt-10 flex flex-col items-center text-center">
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
            isDark ? 'bg-[#004A77] text-[#C2E7FF]' : 'bg-[#D3E3FD] text-[#0B57D0]'
          }`}
        >
          {step === 'app-pin' ? <Lock className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
        </div>

        <p className="mt-3 text-[11px] font-semibold uppercase tracking-widest text-[#0B57D0]">
          {step === 'app-pin' ? 'Step 1 of 2' : 'Step 2 of 2'}
        </p>

        <h1 className="mt-1.5 text-xl font-medium">
          {step === 'app-pin' ? 'Set a PIN to open Google Pay' : 'Set your 4-digit UPI PIN'}
        </h1>
        <p className={`mt-1 text-xs max-w-[260px] ${isDark ? 'text-[#C4C7C5]' : 'text-[#5F6368]'}`}>
          {step === 'app-pin'
            ? 'You will enter this Google PIN whenever you open the app'
            : 'Used to authorize UPI payments and check bank balances'}
        </p>

        {/* 4 Circular Dots */}
        <div className="mt-7 flex items-center justify-center gap-5">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < currentPin.length;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full border-2 transition-all ${
                  filled
                    ? 'bg-[#0B57D0] border-[#0B57D0] scale-110'
                    : isDark
                      ? 'border-[#5F6368]'
                      : 'border-[#8E918F]'
                }`}
              />
            );
          })}
        </div>

        {step === 'app-pin' && (
          <button
            type="button"
            onClick={() => setEnableFingerprint((v) => !v)}
            className={`mt-6 flex items-center gap-2.5 px-4 py-2 rounded-full border text-xs font-medium transition ${
              enableFingerprint
                ? isDark
                  ? 'border-[#A8C7FA] bg-[#004A77]/40 text-[#C2E7FF]'
                  : 'border-[#0B57D0] bg-[#D3E3FD]/40 text-[#0B57D0]'
                : isDark
                  ? 'border-[#333537] text-[#C4C7C5]'
                  : 'border-[#DADCE0] text-[#5F6368]'
            }`}
          >
            <Fingerprint className="w-4 h-4" />
            <span>Fingerprint unlock: {enableFingerprint ? 'ON' : 'OFF'}</span>
          </button>
        )}
      </div>

      {/* Keypad */}
      <div>
        <div className="pb-3 flex justify-center">
          <UpiBadge theme={theme} />
        </div>
        <div
          className={`border-t px-2 py-2 grid grid-cols-3 gap-1 ${
            isDark ? 'bg-[#1E1F20] border-[#333537]' : 'bg-[#ECEFF1] border-[#E0E0E0]'
          }`}
        >
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => handleDigit(k)}
              className={`h-13 rounded-lg text-[22px] font-normal transition flex items-center justify-center ${
                isDark
                  ? 'hover:bg-[#282A2C] active:bg-[#333537] text-[#E3E3E3]'
                  : 'hover:bg-black/5 active:bg-black/10 text-[#1F1F1F]'
              }`}
            >
              {k}
            </button>
          ))}

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Backspace"
            className={`h-13 rounded-lg transition flex items-center justify-center ${
              isDark ? 'hover:bg-[#282A2C] text-[#E3E3E3]' : 'hover:bg-black/5 text-[#1F1F1F]'
            }`}
          >
            <Delete className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className={`h-13 rounded-lg text-[22px] font-normal transition flex items-center justify-center ${
              isDark
                ? 'hover:bg-[#282A2C] active:bg-[#333537] text-[#E3E3E3]'
                : 'hover:bg-black/5 active:bg-black/10 text-[#1F1F1F]'
            }`}
          >
            0
          </button>

          <button
            type="button"
            disabled={currentPin.length !== 4}
            onClick={handleConfirm}
            aria-label="Confirm PIN"
            className="h-13 rounded-lg flex items-center justify-center"
          >
            <span
              className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
                currentPin.length === 4
                  ? 'bg-[#0B57D0] hover:bg-[#0842A0] text-white shadow-sm'
                  : 'bg-black/10 text-current/30 cursor-not-allowed'
              }`}
            >
              <Check className="w-5 h-5 stroke-[2.5]" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
