import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  MoreVertical,
  QrCode,
  Share2,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import { ThemeMode, Transaction } from '../types';
import { formatINR } from '../utils/upiParser';
import { playPaymentSuccessSound } from '../utils/sound';
import { UpiBadge } from './BottomNav';

interface PaymentSuccessScreenProps {
  transaction: Transaction;
  soundEnabled: boolean;
  theme: ThemeMode;
  onDone: () => void;
  onOpenScanner: () => void;
}

export const PaymentSuccessScreen: React.FC<PaymentSuccessScreenProps> = ({
  transaction,
  soundEnabled,
  theme,
  onDone,
  onOpenScanner,
}) => {
  const [copiedUtr, setCopiedUtr] = useState(false);
  const [shared, setShared] = useState(false);
  const isDark = theme === 'dark';

  useEffect(() => {
    if (soundEnabled) {
      playPaymentSuccessSound();
    }
  }, [soundEnabled]);

  const handleCopyUtr = () => {
    navigator.clipboard?.writeText(transaction.utr).catch(() => {});
    setCopiedUtr(true);
    setTimeout(() => setCopiedUtr(false), 1600);
  };

  const handleShare = () => {
    const summary = `Paid ${formatINR(transaction.amount)} to ${transaction.payeeName} (${transaction.upiId}) via Google Pay.\nUPI Transaction ID: ${transaction.utr}`;
    navigator.clipboard?.writeText(summary).catch(() => {});
    setShared(true);
    setTimeout(() => setShared(false), 1800);
  };

  const formattedDate = new Date(transaction.timestamp).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  return (
    <div
      className={`flex flex-col h-full justify-between px-5 pt-4 pb-5 ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      {/* Top Bar matching Figma 116:269 */}
      <div className="flex items-center justify-between">
        <button
          onClick={onDone}
          aria-label="Close"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
            isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
          }`}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={() => playPaymentSuccessSound()}
            title="Replay payment chime"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
              isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
            }`}
          >
            <Volume2 className="w-5 h-5 text-[#0B57D0]" />
          </button>
          <button
            onClick={handleShare}
            aria-label="More options"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
              isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
            }`}
          >
            <MoreVertical className="w-5 h-5 opacity-70" />
          </button>
        </div>
      </div>

      {/* Center Google Blue Tick + Amount + Actual UPI ID */}
      <div className="flex flex-col items-center text-center my-auto py-4">
        <div className="relative w-24 h-24 flex items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-[#0B57D0]/20 animate-ring-expand" />
          <div className="w-24 h-24 rounded-full bg-[#0B57D0] flex items-center justify-center shadow-lg animate-circle-pop">
            <svg viewBox="0 0 40 40" className="w-12 h-12" fill="none" aria-hidden="true">
              <path
                d="M10 20.5L17 27.5L30.5 13.5"
                stroke="#FFFFFF"
                strokeWidth="3.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-check-draw"
              />
            </svg>
          </div>
        </div>

        <p className="mt-6 text-[34px] font-normal tabular-nums tracking-tight animate-slide-up">
          {formatINR(transaction.amount)}
        </p>

        <p className={`mt-2 text-xs ${isDark ? 'text-[#C4C7C5]' : 'text-[#5F6368]'} animate-slide-up`}>
          Paid to
        </p>
        <h1 className="text-xl font-medium mt-0.5 animate-slide-up">{transaction.payeeName}</h1>

        <div className="mt-1.5 flex items-center gap-1.5 text-[13px] animate-slide-up">
          <ShieldCheck className="w-4 h-4 text-[#146C2E] shrink-0" />
          <span>
            Banking name: <strong>{transaction.payeeName}</strong>
          </span>
        </div>

        {/* Actual UPI ID + UTR Pill */}
        <div
          className={`mt-3 rounded-2xl px-4 py-2.5 border text-xs space-y-1 animate-slide-up ${
            isDark
              ? 'bg-[#1E1F20] border-[#333537]'
              : 'bg-[#F8FAFD] border-[#E0E3E7]'
          }`}
        >
          <p className="font-mono-code font-medium text-[#0B57D0]">{transaction.upiId}</p>
          <div className="flex items-center justify-center gap-2 text-[11px] opacity-75">
            <span>UTR: {transaction.utr}</span>
            <button onClick={handleCopyUtr} aria-label="Copy UTR">
              {copiedUtr ? (
                <Check className="w-3 h-3 text-emerald-500" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>
          </div>
        </div>

        <p className={`mt-3 text-xs ${isDark ? 'text-[#9AA0A6]' : 'text-[#5F6368]'}`}>
          {formattedDate}
        </p>
      </div>

      {/* Bottom Buttons matching Figma 116:286 */}
      <div className="space-y-4">
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={handleShare}
            className={`px-5 py-2.5 rounded-full border text-xs font-medium flex items-center gap-1.5 transition ${
              isDark
                ? 'border-[#8E918F] text-[#A8C7FA] hover:bg-white/5'
                : 'border-[#747775] text-[#0B57D0] hover:bg-[#F0F4F9]'
            }`}
          >
            {shared ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
            {shared ? 'Copied' : 'Share'}
          </button>

          <button
            onClick={onOpenScanner}
            className="px-5 py-2.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-medium flex items-center gap-1.5 transition"
          >
            <QrCode className="w-4 h-4" />
            Open scanner
          </button>

          <button
            onClick={onDone}
            className={`px-5 py-2.5 rounded-full text-xs font-medium transition ${
              isDark
                ? 'bg-[#282A2C] text-[#E3E3E3] hover:bg-[#333537]'
                : 'bg-[#F0F4F9] text-[#1F1F1F] hover:bg-[#E0E3E7]'
            }`}
          >
            Done
          </button>
        </div>

        <UpiBadge theme={theme} />
      </div>
    </div>
  );
};
