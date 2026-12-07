import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  Delete,
  Eye,
  EyeOff,
} from 'lucide-react';
import { BankAccount, ParsedUpiData, ThemeMode } from '../types';
import { formatINR } from '../utils/upiParser';
import { playKeyClick, unlockAudio } from '../utils/sound';
import { UpiBadge } from './BottomNav';

export type PinPurpose =
  | { kind: 'pay'; payee: ParsedUpiData; amount: number; bank: BankAccount }
  | { kind: 'balance'; bank: BankAccount }
  | { kind: 'cibil' }
  | { kind: 'change-pin-verify'; bank: BankAccount }
  | { kind: 'change-pin-new'; bank: BankAccount }
  | { kind: 'app-unlock' };

interface UpiPinScreenProps {
  purpose: PinPurpose;
  expectedPin: string;
  theme: ThemeMode;
  onBack: () => void;
  onSuccess: (enteredPin: string) => void;
  onResetUpiPin?: () => void;
}

export const UpiPinScreen: React.FC<UpiPinScreenProps> = ({
  purpose,
  expectedPin,
  theme,
  onBack,
  onSuccess,
  onResetUpiPin,
}) => {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [showIncorrectPopup, setShowIncorrectPopup] = useState(false);
  const [shake, setShake] = useState(false);

  const isDark = theme === 'dark';

  const handleDigit = (digit: string) => {
    if (pin.length >= 4 || showIncorrectPopup) return;
    unlockAudio();
    playKeyClick();
    setPin((prev) => prev + digit);
  };

  const handleBackspace = () => {
    if (pin.length === 0 || showIncorrectPopup) return;
    playKeyClick();
    setPin((prev) => prev.slice(0, -1));
  };

  const handleConfirm = () => {
    if (pin.length !== 4 || showIncorrectPopup) return;
    unlockAudio();

    // For setting a new PIN, any 4 digits are accepted
    if (purpose.kind === 'change-pin-new') {
      onSuccess(pin);
      return;
    }

    if (pin !== expectedPin) {
      setFailedAttempts((prev) => prev + 1);
      setShowIncorrectPopup(true);
      setShake(true);
      setPin('');
      setTimeout(() => setShake(false), 450);
      return;
    }

    onSuccess(pin);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter' && pin.length === 4) {
        handleConfirm();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  const accountLabel =
    purpose.kind === 'pay' ||
    purpose.kind === 'balance' ||
    purpose.kind === 'change-pin-verify' ||
    purpose.kind === 'change-pin-new'
      ? `${purpose.bank.bankName} ••••${purpose.bank.accountLast4}`
      : 'Google Pay Security';

  const titleLabel =
    purpose.kind === 'change-pin-new'
      ? 'SET NEW 4-DIGIT UPI PIN'
      : purpose.kind === 'app-unlock'
        ? 'ENTER 4-DIGIT GPAY PIN'
        : 'ENTER 4-DIGIT UPI PIN';

  const alertText =
    purpose.kind === 'pay'
      ? `You are transferring from your account to ${purpose.payee.payeeName}`
      : purpose.kind === 'balance'
        ? `Checking available balance for ${purpose.bank.bankName} XXXX${purpose.bank.accountLast4}`
        : purpose.kind === 'cibil'
          ? 'Verify your PIN to view your CIBIL credit score'
          : purpose.kind === 'change-pin-verify'
            ? 'Enter your current UPI PIN before setting a new one'
            : purpose.kind === 'change-pin-new'
              ? 'Choose a new 4-digit UPI PIN'
              : 'Enter your PIN to unlock Google Pay';

  return (
    <div
      className={`flex flex-col h-full select-none ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#131313]'
      }`}
    >
      {/* Official NPCI White Top Bar */}
      <div
        className={`px-3.5 pt-3.5 pb-2.5 flex items-center justify-between ${
          isDark ? 'bg-[#131314]' : 'bg-white'
        }`}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
              isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="text-[13px] font-bold leading-tight">{accountLabel}</p>
          </div>
        </div>

        <UpiBadge theme={theme} />
      </div>

      {/* Official NPCI Deep Navy Summary Strip */}
      <div className="px-4 py-2.5 bg-[#1B3B82] text-white">
        <div className="flex items-center justify-between text-xs">
          <div className="text-blue-100/90">
            {purpose.kind === 'pay' ? (
              <>
                <p>To:</p>
                <p>Sending:</p>
              </>
            ) : (
              <>
                <p>Action:</p>
                <p>Account:</p>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowDetails((d) => !d)}
            className="flex items-center gap-2 text-right"
          >
            <div className="font-semibold">
              {purpose.kind === 'pay' ? (
                <>
                  <p className="truncate max-w-[190px]">{purpose.payee.payeeName}</p>
                  <p className="tabular-nums">{formatINR(purpose.amount)}</p>
                </>
              ) : (
                <>
                  <p>
                    {purpose.kind === 'balance'
                      ? 'Check Bank Balance'
                      : purpose.kind === 'cibil'
                        ? 'View CIBIL Report'
                        : purpose.kind === 'change-pin-verify' ||
                            purpose.kind === 'change-pin-new'
                          ? 'Update UPI PIN'
                          : 'Unlock App'}
                  </p>
                  <p className="opacity-85">{accountLabel}</p>
                </>
              )}
            </div>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${showDetails ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        {showDetails && purpose.kind === 'pay' && (
          <div className="mt-2 pt-2 border-t border-white/20 text-[11px] flex items-center justify-between text-blue-100">
            <span className="font-mono-code">{purpose.payee.upiId}</span>
            <span>{purpose.payee.pspLabel}</span>
          </div>
        )}
      </div>

      {/* Center PIN Area matching Figma 116:367 & 116:361 */}
      <div className="flex-1 flex flex-col items-center justify-center px-6">
        <div className="flex items-center gap-3">
          <p
            className={`text-xs font-normal tracking-wide ${
              isDark ? 'text-[#C4C7C5]' : 'text-[#3F3F3F]'
            }`}
          >
            {titleLabel}
          </p>
          <button
            type="button"
            onClick={() => setShowPin((s) => !s)}
            className="text-[11px] font-semibold text-[#0B57D0] flex items-center gap-1"
          >
            {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showPin ? 'HIDE' : 'SHOW'}
          </button>
        </div>

        {/* 4 Underlined Slots matching Figma */}
        <div
          className={`mt-7 flex items-center justify-center gap-4 ${
            shake ? 'animate-[shake_0.35s_ease-in-out]' : ''
          }`}
        >
          {[0, 1, 2, 3].map((idx) => {
            const char = pin[idx];
            const isCurrent = idx === pin.length;
            return (
              <div
                key={idx}
                className={`w-14 h-11 flex items-center justify-center border-b-2 transition-colors ${
                  isCurrent
                    ? isDark
                      ? 'border-white'
                      : 'border-[#131313]'
                    : char
                      ? 'border-[#0B57D0]'
                      : isDark
                        ? 'border-[#333537]'
                        : 'border-[#DCDCDC]'
                }`}
              >
                {char ? (
                  showPin ? (
                    <span className="text-xl font-semibold tabular-nums">{char}</span>
                  ) : (
                    <span
                      className={`w-3 h-3 rounded-full ${
                        isDark ? 'bg-white' : 'bg-[#131313]'
                      }`}
                    />
                  )
                ) : null}
              </div>
            );
          })}
        </div>

        {/* NPCI Yellow Alert Banner matching Figma 116:361 */}
        <div
          className={`mt-7 w-full max-w-[320px] rounded-[6px] px-3 py-2.5 flex items-center gap-2.5 ${
            isDark ? 'bg-[#332B00] text-[#FCE38A]' : 'bg-[#FFF9CF] text-[#7B6A24]'
          }`}
        >
          <AlertCircle className="w-5 h-5 text-[#E37400] shrink-0" />
          <p className="text-[12px] leading-snug">{alertText}</p>
        </div>
      </div>

      {/* Google Pay Incorrect UPI PIN Popup */}
      {showIncorrectPopup && (
        <div className="absolute inset-0 z-40 bg-black/50 flex items-center justify-center p-5">
          <div
            className={`w-full max-w-[310px] rounded-3xl p-5 shadow-2xl animate-slide-up ${
              isDark ? 'bg-[#1E1F20] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
            }`}
          >
            <h3 className="text-base font-semibold">
              {failedAttempts >= 3 ? 'Too many incorrect attempts' : 'Incorrect UPI PIN'}
            </h3>
            <p
              className={`text-xs mt-2 leading-relaxed ${
                isDark ? 'text-[#C4C7C5]' : 'text-[#444746]'
              }`}
            >
              {failedAttempts >= 3
                ? 'You have exceeded 3 incorrect UPI PIN attempts. Reset your UPI PIN to continue making payments, or try again after 24 hours.'
                : `You have ${3 - failedAttempts} ${
                    3 - failedAttempts === 1 ? 'try' : 'tries'
                  } left before you will be asked to reset your UPI PIN.`}
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              {onResetUpiPin && (
                <button
                  type="button"
                  onClick={() => {
                    setShowIncorrectPopup(false);
                    onResetUpiPin();
                  }}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition ${
                    failedAttempts >= 3
                      ? 'bg-[#0B57D0] text-white'
                      : isDark
                        ? 'text-[#A8C7FA] hover:bg-white/5'
                        : 'text-[#0B57D0] hover:bg-[#F0F4F9]'
                  }`}
                >
                  Reset UPI PIN
                </button>
              )}

              {failedAttempts < 3 ? (
                <button
                  type="button"
                  onClick={() => setShowIncorrectPopup(false)}
                  className="px-4 py-2 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-semibold transition"
                >
                  Try again
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setShowIncorrectPopup(false);
                    onBack();
                  }}
                  className={`px-4 py-2 rounded-full text-xs font-semibold ${
                    isDark ? 'text-[#C4C7C5]' : 'text-[#444746]'
                  }`}
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Authentic NPCI Numeric Keypad */}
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
          disabled={pin.length !== 4}
          onClick={handleConfirm}
          aria-label="Confirm UPI PIN"
          className="h-13 rounded-lg flex items-center justify-center"
        >
          <span
            className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
              pin.length === 4
                ? 'bg-[#1B3B82] hover:bg-[#0B57D0] text-white shadow-sm'
                : 'bg-black/10 text-current/30 cursor-not-allowed'
            }`}
          >
            <Check className="w-5 h-5 stroke-[2.5]" />
          </span>
        </button>
      </div>
    </div>
  );
};
