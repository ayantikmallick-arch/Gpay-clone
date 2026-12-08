import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  HelpCircle,
  MoreVertical,
  Share2,
} from 'lucide-react';
import { ThemeMode, Transaction } from '../types';
import { formatINR } from '../utils/upiParser';
import { playPaymentSuccessSound } from '../utils/sound';
import { BankLogo } from './BankLogo';

interface PaymentSuccessScreenProps {
  transaction: Transaction;
  senderName: string;
  senderUpiId: string;
  soundEnabled: boolean;
  theme: ThemeMode;
  onDone: () => void;
  onOpenScanner: () => void;
}

export const PaymentSuccessScreen: React.FC<PaymentSuccessScreenProps> = ({
  transaction,
  senderName,
  senderUpiId,
  soundEnabled,
  theme,
  onDone,
}) => {
  const [copiedField, setCopiedField] = useState<'utr' | 'gtx' | null>(null);
  const [shared, setShared] = useState(false);
  const [showDetails, setShowDetails] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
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

  const showQuickToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const handleShare = () => {
    const summary = `Paid ${formatINR(transaction.amount, transaction.amount % 1 !== 0)} to ${transaction.payeeName} (${transaction.upiId}) via Google Pay.\nUPI transaction ID: ${transaction.utr}\nGoogle transaction ID: ${transaction.googleTxId}\nFrom: ${senderName} (${transaction.bankLabel}) • ${senderUpiId}`;
    navigator.clipboard?.writeText(summary).catch(() => {});
    setShared(true);
    setTimeout(() => setShared(false), 1800);
  };

  const formattedDate = new Date(transaction.timestamp).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  // Extract bank short code & masked XXXXXX0855 style label
  const bankShort = transaction.bankLabel.toUpperCase().includes('HDFC')
    ? 'HDFC'
    : transaction.bankLabel.toUpperCase().includes('AXIS')
      ? 'AXIS'
      : transaction.bankLabel.toUpperCase().includes('UPI LITE')
        ? 'UPI'
        : 'ICICI';

  const bankNameOnly = transaction.bankLabel.split('••••')[0].trim();
  const last4Match = transaction.bankLabel.match(/(\d{4})$/);
  const maskedBankHeader = last4Match
    ? `${bankNameOnly} XXXXXX${last4Match[1]}`
    : transaction.bankLabel;

  const hasDecimals = transaction.amount % 1 !== 0;
  const formattedNumber = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(transaction.amount);

  return (
    <div
      className={`flex flex-col flex-1 min-h-0 h-full justify-between relative ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      {/* Top Bar matching exact screenshot */}
      <div className="px-3 pt-4 pb-1 flex items-center justify-between shrink-0">
        <button
          onClick={onDone}
          aria-label="Back"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
            isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
          }`}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <button
          onClick={() => playPaymentSuccessSound()}
          aria-label="More options"
          title="Replay confirmation chime"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
            isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
          }`}
        >
          <MoreVertical className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Center + Card matching exact screenshot */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y no-scrollbar px-5 pt-2 pb-4">
        <div className="flex flex-col items-center text-center w-full">
        {/* Indigo/Purple Initial Avatar */}
        <div className="w-14 h-14 rounded-full bg-[#3F1FA8] text-white text-2xl font-normal flex items-center justify-center shrink-0">
          {transaction.payeeName[0]?.toUpperCase() || 'U'}
        </div>

        <p className="mt-2.5 text-[14px] font-medium">To {transaction.payeeName}</p>

        {/* Big ₹ Amount */}
        <div className="mt-2 flex items-start justify-center leading-none tabular-nums">
          <span className="text-[26px] font-normal mt-1.5 mr-0.5">₹</span>
          <span className="text-[46px] font-normal tracking-tight">{formattedNumber}</span>
        </div>

        {/* Split with friends pill */}
        <button
          type="button"
          onClick={() => showQuickToast(`Split request ready for ${formatINR(transaction.amount / 2, false)} each`)}
          className={`mt-5 px-5 py-2 rounded-full border text-[13px] font-medium transition ${
            isDark
              ? 'border-[#5F6368] text-[#A8C7FA] hover:bg-white/5'
              : 'border-[#DADCE0] text-[#0B57D0] hover:bg-[#F8FAFD]'
          }`}
        >
          Split with friends
        </button>

        {/* Green Check + Completed */}
        <div className="mt-5 flex items-center justify-center gap-2">
          <span className="w-4 h-4 rounded-full bg-[#1E8E3E] text-white flex items-center justify-center">
            <Check className="w-3 h-3 stroke-[3]" />
          </span>
          <span className="text-[13px] font-medium">Completed</span>
        </div>

        {/* Subtle Divider */}
        <div
          className={`w-48 h-px my-2.5 ${isDark ? 'bg-[#333537]' : 'bg-[#E0E3E7]'}`}
        />

        {/* Timestamp */}
        <p className={`text-[12px] ${isDark ? 'text-[#C4C7C5]' : 'text-[#3C4043]'}`}>
          {formattedDate}
        </p>

        {/* Transaction Details Card matching exact screenshot */}
        <div
          className={`mt-5 w-full rounded-2xl border text-left overflow-hidden ${
            isDark ? 'bg-[#1E1F20] border-[#333537]' : 'bg-white border-[#DADCE0]'
          }`}
        >
          <button
            type="button"
            onClick={() => setShowDetails((d) => !d)}
            className={`w-full px-4 py-3.5 flex items-center justify-between border-b ${
              isDark ? 'border-[#333537]' : 'border-[#E0E3E7]'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-7 rounded-md border border-[#E0E3E7] bg-white flex items-center justify-center overflow-hidden">
                {bankShort === 'UPI' ? (
                  <span className="text-[10px] font-extrabold italic text-[#0B57D0]">UPI</span>
                ) : (
                  <BankLogo shortName={bankShort} className="w-6 h-6 border-0 p-0" />
                )}
              </div>
              <span className="text-[14px] font-medium">{maskedBankHeader}</span>
            </div>
            <ChevronDown
              className={`w-5 h-5 opacity-75 transition-transform ${
                showDetails ? '' : '-rotate-90'
              }`}
            />
          </button>

          {showDetails && (
            <div className="px-4 py-4 space-y-3.5 text-left">
              <div>
                <p className="text-[12px] font-semibold">UPI transaction ID</p>
                <div className="flex items-center justify-between mt-0.5">
                  <p className={`text-[13px] ${isDark ? 'text-[#C4C7C5]' : 'text-[#3C4043]'}`}>
                    {transaction.utr}
                  </p>
                  <button
                    type="button"
                    onClick={() => copyValue(transaction.utr, 'utr')}
                    aria-label="Copy UPI transaction ID"
                    className="p-1 opacity-60 hover:opacity-100"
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
                <p className="text-[12px] font-semibold">To: {transaction.payeeName}</p>
                <p className={`text-[13px] mt-0.5 break-all ${isDark ? 'text-[#C4C7C5]' : 'text-[#3C4043]'}`}>
                  {transaction.pspLabel} • {transaction.upiId}
                </p>
              </div>

              <div>
                <p className="text-[12px] font-semibold">
                  From: {senderName} ({bankNameOnly})
                </p>
                <p className={`text-[13px] mt-0.5 break-all ${isDark ? 'text-[#C4C7C5]' : 'text-[#3C4043]'}`}>
                  {senderUpiId}
                </p>
              </div>

              <div>
                <p className="text-[12px] font-semibold">Google transaction ID</p>
                <div className="flex items-center justify-between mt-0.5">
                  <p className={`text-[13px] ${isDark ? 'text-[#C4C7C5]' : 'text-[#3C4043]'}`}>
                    {transaction.googleTxId}
                  </p>
                  <button
                    type="button"
                    onClick={() => copyValue(transaction.googleTxId, 'gtx')}
                    aria-label="Copy Google transaction ID"
                    className="p-1 opacity-60 hover:opacity-100"
                  >
                    {copiedField === 'gtx' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        </div>
      </div>

      {/* Bottom Bar matching exact screenshot: Having issues? + Share */}
      <div className="px-5 pb-5 pt-2 flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => showQuickToast(`Payment completed • UTR ${transaction.utr}`)}
          className={`px-4 py-2 rounded-full border text-[13px] font-medium flex items-center gap-1.5 transition ${
            isDark
              ? 'border-[#333537] text-[#E3E3E3] hover:bg-[#1E1F20]'
              : 'border-[#DADCE0] text-[#1F1F1F] hover:bg-[#F8FAFD]'
          }`}
        >
          <HelpCircle className="w-4 h-4 text-[#0B57D0]" />
          <span>Having issues?</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className={`px-4 py-2 rounded-full border text-[13px] font-medium flex items-center gap-1.5 transition ${
            isDark
              ? 'border-[#333537] text-[#E3E3E3] hover:bg-[#1E1F20]'
              : 'border-[#DADCE0] text-[#1F1F1F] hover:bg-[#F8FAFD]'
          }`}
        >
          {shared ? (
            <Check className="w-4 h-4 text-[#1E8E3E]" />
          ) : (
            <Share2 className="w-4 h-4 text-[#0B57D0]" />
          )}
          <span>{shared ? 'Copied' : 'Share'}</span>
        </button>
      </div>

      {toast && (
        <div className="absolute bottom-20 inset-x-6 bg-[#1F1F1F] text-white text-xs px-4 py-2.5 rounded-xl text-center shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
};
