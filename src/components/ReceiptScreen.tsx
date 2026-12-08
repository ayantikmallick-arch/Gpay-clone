import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  HelpCircle,
  MoreVertical,
} from 'lucide-react';
import { ThemeMode, Transaction } from '../types';
import { formatINR } from '../utils/upiParser';
import { UpiBadge } from './BottomNav';

interface ReceiptScreenProps {
  transaction: Transaction;
  theme: ThemeMode;
  onBack: () => void;
  onPayAgain: () => void;
}

export const ReceiptScreen: React.FC<ReceiptScreenProps> = ({
  transaction,
  theme,
  onBack,
  onPayAgain,
}) => {
  const [copied, setCopied] = useState(false);
  const [issueToast, setIssueToast] = useState(false);
  const isDark = theme === 'dark';

  const formattedDate = new Date(transaction.timestamp).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const handleCopyReceipt = () => {
    const text = `Paid ${formatINR(transaction.amount)} to ${transaction.payeeName} (${transaction.upiId})\nUTR: ${transaction.utr}\nGoogle Tx ID: ${transaction.googleTxId}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      className={`flex flex-col flex-1 min-h-0 h-full justify-between px-4 pt-4 pb-5 ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      {/* Top Bar matching Figma 116:1189 */}
      <div className="flex items-center justify-between shrink-0">
        <button
          onClick={onBack}
          aria-label="Back"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
            isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
          }`}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={handleCopyReceipt}
            title="Copy receipt"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
              isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
            }`}
          >
            {copied ? (
              <Check className="w-5 h-5 text-emerald-500" />
            ) : (
              <Download className="w-5 h-5 opacity-75" />
            )}
          </button>
          <button
            onClick={onPayAgain}
            title="Pay again"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
              isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
            }`}
          >
            <MoreVertical className="w-5 h-5 opacity-75" />
          </button>
        </div>
      </div>

      {/* Main Receipt */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y no-scrollbar pt-2 pb-4">
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-[#0866C4] text-white text-xl font-medium flex items-center justify-center">
            {transaction.payeeName[0]?.toUpperCase() || 'U'}
          </div>
          <p className="mt-3 text-sm font-medium">To {transaction.payeeName}</p>
          <p className="mt-1 text-[34px] font-normal tabular-nums tracking-tight">
            {formatINR(transaction.amount, transaction.amount % 1 !== 0)}
          </p>

          <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#146C2E] dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            <span>Completed</span>
          </div>
          <div
            className={`w-36 h-px my-2.5 ${isDark ? 'bg-[#333537]' : 'bg-[#E0E3E7]'}`}
          />
          <p className={`text-xs ${isDark ? 'text-[#9AA0A6]' : 'text-[#5F6368]'}`}>
            {formattedDate}
          </p>
        </div>

        {/* Details Card */}
        <div
          className={`mt-5 rounded-2xl border p-4 space-y-3.5 text-xs ${
            isDark
              ? 'bg-[#1E1F20] border-[#333537]'
              : 'bg-white border-[#DADCE0]'
          }`}
        >
          <div className="pb-3 border-b border-current/10 flex items-center justify-between">
            <span className="font-medium text-sm">{transaction.bankLabel}</span>
            <span className="text-[11px] opacity-65">Debited</span>
          </div>

          <div>
            <p className="opacity-65 text-[11px]">UPI transaction ID</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-mono-code font-medium">{transaction.utr}</span>
              <button onClick={handleCopyReceipt} aria-label="Copy ID">
                <Copy className="w-3 h-3 opacity-60" />
              </button>
            </div>
          </div>

          <div>
            <p className="opacity-65 text-[11px]">To: {transaction.payeeName}</p>
            <p className="font-mono-code mt-0.5">{transaction.upiId}</p>
            <p className="text-[11px] opacity-65 mt-0.5">{transaction.pspLabel}</p>
          </div>

          <div>
            <p className="opacity-65 text-[11px]">Google transaction ID</p>
            <p className="font-mono-code mt-0.5">{transaction.googleTxId}</p>
          </div>

          {transaction.note && (
            <div>
              <p className="opacity-65 text-[11px]">Note</p>
              <p className="mt-0.5">{transaction.note}</p>
            </div>
          )}
        </div>

        <div className="mt-4 flex justify-center">
          <UpiBadge theme={theme} />
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="pt-2 flex items-center justify-between gap-3">
        <button
          onClick={() => {
            setIssueToast(true);
            setTimeout(() => setIssueToast(false), 2500);
          }}
          className={`px-4 py-2 rounded-full border text-xs font-medium flex items-center gap-1.5 transition ${
            isDark
              ? 'border-[#333537] text-[#A8C7FA] hover:bg-[#1E1F20]'
              : 'border-[#DADCE0] text-[#0B57D0] hover:bg-[#F8FAFD]'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          Having issues?
        </button>

        <button
          onClick={onPayAgain}
          className="px-5 py-2.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-medium transition"
        >
          Pay again
        </button>
      </div>

      {issueToast && (
        <div className="absolute bottom-20 inset-x-6 bg-[#1F1F1F] text-white text-xs px-4 py-2.5 rounded-xl text-center shadow-lg">
          Need help with this payment? Contact your bank with UTR {transaction.utr}.
        </div>
      )}
    </div>
  );
};
