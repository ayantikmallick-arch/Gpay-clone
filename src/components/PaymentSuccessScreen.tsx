import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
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
  senderUpiId: string;
  soundEnabled: boolean;
  theme: ThemeMode;
  onDone: () => void;
  onOpenScanner: () => void;
}

export const PaymentSuccessScreen: React.FC<PaymentSuccessScreenProps> = ({
  transaction,
  senderUpiId,
  soundEnabled,
  theme,
  onDone,
  onOpenScanner,
}) => {
  const [copiedField, setCopiedField] = useState<'utr' | 'gtx' | null>(null);
  const [shared, setShared] = useState(false);
  const [showDetails, setShowDetails] = useState(true);
  const isDark = theme === 'dark';

  useEffect(() => {
    if (soundEnabled) {
      playPaymentSuccessSound();
    }
  }, [soundEnabled]);

  const copyValue = (val: string, field: 'utr' | 'gtx') => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1600);
  };

  const handleShare = () => {
    const summary = `Paid ${formatINR(transaction.amount)} to ${transaction.payeeName} (${transaction.upiId}) via Google Pay.\nUPI transaction ID: ${transaction.utr}\nGoogle transaction ID: ${transaction.googleTxId}\nFrom: ${transaction.bankLabel} (${senderUpiId})`;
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
      {/* Top Bar */}
      <div className="flex items-center justify-between shrink-0">
        <button
          onClick={onDone}
          aria-label="Close"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
            isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
          }`}
        >
          <X className="w-5 h-5" />
        </button>

        <button
          onClick={() => playPaymentSuccessSound()}
          title="Replay payment chime"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
            isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
          }`}
        >
          <Volume2 className="w-5 h-5 text-[#0B57D0]" />
        </button>
      </div>

      {/* Scrollable Confirmation Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar py-2 flex flex-col items-center text-center">
        <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
          <span className="absolute inset-0 rounded-full bg-[#0B57D0]/20 animate-ring-expand" />
          <div className="w-20 h-20 rounded-full bg-[#0B57D0] flex items-center justify-center shadow-lg animate-circle-pop">
            <svg viewBox="0 0 40 40" className="w-10 h-10" fill="none" aria-hidden="true">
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

        <p className="mt-4 text-[32px] font-normal tabular-nums tracking-tight animate-slide-up">
          {formatINR(transaction.amount)}
        </p>

        <p className={`mt-1.5 text-xs ${isDark ? 'text-[#C4C7C5]' : 'text-[#5F6368]'} animate-slide-up`}>
          Paid to
        </p>
        <h1 className="text-lg font-medium mt-0.5 animate-slide-up">{transaction.payeeName}</h1>

        <div className="mt-1 flex items-center gap-1.5 text-xs animate-slide-up">
          <ShieldCheck className="w-4 h-4 text-[#146C2E] shrink-0" />
          <span>
            Banking name: <strong>{transaction.payeeName}</strong>
          </span>
        </div>

        <p className="mt-1 text-xs font-mono-code text-[#0B57D0] dark:text-[#A8C7FA] animate-slide-up">
          {transaction.upiId}
        </p>
        <p className={`mt-1 text-[11px] ${isDark ? 'text-[#9AA0A6]' : 'text-[#5F6368]'}`}>
          {formattedDate}
        </p>

        {/* Google Pay Official Transaction & Payment ID Card */}
        <div
          className={`mt-4 w-full rounded-2xl border text-left overflow-hidden animate-slide-up ${
            isDark
              ? 'bg-[#1E1F20] border-[#333537]'
              : 'bg-[#F8FAFD] border-[#DADCE0]'
          }`}
        >
          <button
            type="button"
            onClick={() => setShowDetails((d) => !d)}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold border-b border-current/10"
          >
            <span>{transaction.bankLabel}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${showDetails ? 'rotate-180' : ''}`}
            />
          </button>

          {showDetails && (
            <div className="px-4 py-3 space-y-2.5 text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider opacity-60">
                  UPI transaction ID
                </p>
                <div className="flex items-center justify-between mt-0.5">
                  <span className="font-mono-code font-medium">{transaction.utr}</span>
                  <button
                    type="button"
                    onClick={() => copyValue(transaction.utr, 'utr')}
                    aria-label="Copy UPI transaction ID"
                    className="p-1 opacity-70 hover:opacity-100"
                  >
                    {copiedField === 'utr' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-wider opacity-60">
                  To: {transaction.payeeName}
                </p>
                <p className="font-mono-code mt-0.5 break-all">
                  {transaction.pspLabel} • {transaction.upiId}
                </p>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-wider opacity-60">
                  From: {transaction.bankLabel}
                </p>
                <p className="font-mono-code mt-0.5 break-all">
                  Google Pay • {senderUpiId}
                </p>
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-wider opacity-60">
                  Google transaction ID
                </p>
                <div className="flex items-center justify-between mt-0.5">
                  <span className="font-mono-code font-medium">{transaction.googleTxId}</span>
                  <button
                    type="button"
                    onClick={() => copyValue(transaction.googleTxId, 'gtx')}
                    aria-label="Copy Google transaction ID"
                    className="p-1 opacity-70 hover:opacity-100"
                  >
                    {copiedField === 'gtx' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {transaction.note && (
                <div>
                  <p className="text-[10px] uppercase tracking-wider opacity-60">Note</p>
                  <p className="mt-0.5">{transaction.note}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Action Buttons */}
      <div className="space-y-3 pt-2 shrink-0">
        <div className="flex items-center justify-center gap-2.5">
          <button
            onClick={handleShare}
            className={`px-4 py-2.5 rounded-full border text-xs font-medium flex items-center gap-1.5 transition ${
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
            className="px-4 py-2.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-medium flex items-center gap-1.5 transition"
          >
            <QrCode className="w-4 h-4" />
            Open scanner
          </button>

          <button
            onClick={onDone}
            className={`px-4 py-2.5 rounded-full text-xs font-medium transition ${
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
