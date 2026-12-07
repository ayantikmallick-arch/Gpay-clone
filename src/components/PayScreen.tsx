import React, { useState } from 'react';
import {
  AlertOctagon,
  Check,
  ChevronDown,
  Copy,
  MoreVertical,
  Pencil,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { BankAccount, ParsedUpiData, ThemeMode } from '../types';
import { formatINR } from '../utils/upiParser';
import { unlockAudio } from '../utils/sound';
import { UpiBadge } from './BottomNav';
import { BankLogo } from './BankLogo';

interface PayScreenProps {
  payee: ParsedUpiData;
  banks: BankAccount[];
  upiLiteBalance: number;
  selectedAccountId: string; // bank.id or 'upi-lite'
  theme: ThemeMode;
  onSelectAccount: (accountId: string) => void;
  onBack: () => void;
  onProceedToPay: (amount: number, note: string, receiverName: string) => void;
}

const QUICK_AMOUNTS = [100, 250, 500, 1000, 2000];

export const PayScreen: React.FC<PayScreenProps> = ({
  payee,
  banks,
  upiLiteBalance,
  selectedAccountId,
  theme,
  onSelectAccount,
  onBack,
  onProceedToPay,
}) => {
  const [amountStr, setAmountStr] = useState(payee.amount ? String(Number(payee.amount)) : '');
  const [note, setNote] = useState(payee.note || '');
  const [receiverName, setReceiverName] = useState(payee.payeeName);
  const [editingName, setEditingName] = useState(false);
  const [showNoteInput, setShowNoteInput] = useState(Boolean(payee.note));
  const [showBankSheet, setShowBankSheet] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const isDark = theme === 'dark';
  const isUpiLite = selectedAccountId === 'upi-lite';
  const selectedBank = banks.find((b) => b.id === selectedAccountId) || banks[0];
  const numericAmount = parseFloat(amountStr) || 0;
  const exceedsUpiLiteLimit = isUpiLite && numericAmount > 500;
  const isInsufficient = isUpiLite
    ? numericAmount > upiLiteBalance
    : numericAmount > selectedBank.balance;
  const canPay =
    numericAmount >= 1 &&
    numericAmount <= 100000 &&
    !isInsufficient &&
    !exceedsUpiLiteLimit;

  const displayReceiverName = receiverName.trim() || payee.payeeName;

  const initials =
    displayReceiverName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || 'U';

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(payee.upiId).catch(() => {});
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 1600);
  };

  const handleAmountChange = (val: string) => {
    const cleaned = val.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) return;
    if (parts[1] && parts[1].length > 2) return;
    if (Number(cleaned) > 100000) return;
    setAmountStr(cleaned);
  };

  const handleContinue = () => {
    if (!canPay) return;
    unlockAudio();
    onProceedToPay(numericAmount, note.trim(), displayReceiverName);
  };

  return (
    <div
      className={`flex flex-col h-full relative ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      {/* Top Bar matching Figma 116:404 */}
      <div className="px-4 pt-4 pb-2 flex items-center justify-between">
        <button
          onClick={onBack}
          aria-label="Close"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
            isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
          }`}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Verified UPI"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
              isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
            }`}
          >
            <AlertOctagon className="w-5 h-5 opacity-70" />
          </button>
          <button
            type="button"
            onClick={() => setShowBankSheet(true)}
            aria-label="Options"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
              isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
            }`}
          >
            <MoreVertical className="w-5 h-5 opacity-70" />
          </button>
        </div>
      </div>

      {/* Centered Recipient + Amount matching Figma */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 -mt-6">
        <div className="w-12 h-12 rounded-full bg-[#0866C4] text-white font-medium text-xl flex items-center justify-center border border-black/10">
          {initials}
        </div>

        {editingName ? (
          <div className="mt-2.5 flex items-center gap-1.5">
            <input
              type="text"
              autoFocus
              maxLength={40}
              placeholder="Enter receiver official name"
              value={receiverName}
              onChange={(e) => setReceiverName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setEditingName(false);
              }}
              className={`text-center text-sm font-medium px-3 py-1.5 rounded-xl border outline-none ${
                isDark
                  ? 'bg-[#1E1F20] border-[#A8C7FA] text-white'
                  : 'bg-[#F8FAFD] border-[#0B57D0] text-[#1F1F1F]'
              }`}
            />
            <button
              type="button"
              onClick={() => setEditingName(false)}
              aria-label="Save receiver name"
              className="w-8 h-8 rounded-full bg-[#0B57D0] text-white flex items-center justify-center"
            >
              <Check className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="mt-2.5 flex items-center gap-1.5">
              <p className="text-[15px] font-medium">Paying {displayReceiverName}</p>
              <button
                type="button"
                onClick={() => setEditingName(true)}
                aria-label="Edit receiver name"
                title="Edit receiver official name"
                className={`p-1 rounded-full transition ${
                  isDark ? 'hover:bg-white/10 text-[#A8C7FA]' : 'hover:bg-black/5 text-[#0B57D0]'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-1 flex items-center gap-1.5 text-[13px]">
              <ShieldCheck className="w-4 h-4 text-[#146C2E] shrink-0" />
              <span>
                Banking name: <strong>{displayReceiverName}</strong>
              </span>
            </div>
          </>
        )}

        {/* Actual Scanned UPI ID Badge */}
        <div className="mt-1.5 flex items-center gap-1.5">
          <span
            className={`text-xs font-mono-code px-2.5 py-0.5 rounded-full border ${
              isDark
                ? 'bg-[#1E1F20] border-[#333537] text-[#A8C7FA]'
                : 'bg-[#F0F4F9] border-[#E0E3E7] text-[#0B57D0]'
            }`}
          >
            {payee.upiId}
          </span>
          <button
            onClick={handleCopyUpi}
            aria-label="Copy UPI ID"
            className="p-1 opacity-70 hover:opacity-100 transition"
          >
            {copiedUpi ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <p className={`text-[11px] mt-1 ${isDark ? 'text-[#9AA0A6]' : 'text-[#5F6368]'}`}>
          {payee.pspLabel}
        </p>

        {/* Big Centered INR Input */}
        <div className="mt-6 flex items-center justify-center gap-1">
          <span className="text-3xl font-normal">₹</span>
          <input
            id="gpay-amount-input"
            type="text"
            inputMode="decimal"
            autoFocus={!payee.amount}
            placeholder="0"
            value={amountStr}
            onChange={(e) => handleAmountChange(e.target.value)}
            className={`w-44 text-center text-[42px] leading-none font-normal tabular-nums bg-transparent outline-none ${
              isDark ? 'placeholder:text-[#444746]' : 'placeholder:text-[#C4C7C5]'
            }`}
          />
        </div>

        {exceedsUpiLiteLimit ? (
          <p className="text-xs text-rose-500 font-medium text-center mt-2">
            UPI Lite max limit is ₹500 per payment. Switch to a bank account.
          </p>
        ) : (
          isInsufficient && (
            <p className="text-xs text-rose-500 font-medium text-center mt-2">
              Exceeds {isUpiLite ? 'UPI Lite' : selectedBank.shortName} balance (
              {formatINR(isUpiLite ? upiLiteBalance : selectedBank.balance)})
            </p>
          )
        )}

        {/* Quick Chips */}
        <div className="mt-4 flex items-center justify-center gap-1.5 flex-wrap">
          {QUICK_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setAmountStr(String(amt))}
              className={`px-3 py-1 rounded-full text-xs font-medium tabular-nums border transition ${
                Number(amountStr) === amt
                  ? 'bg-[#0B57D0] text-white border-[#0B57D0]'
                  : isDark
                    ? 'bg-[#1E1F20] text-[#E3E3E3] border-[#333537] hover:border-[#A8C7FA]'
                    : 'bg-[#F8FAFD] text-[#444746] border-[#E0E3E7] hover:border-[#0B57D0]'
              }`}
            >
              ₹{amt.toLocaleString('en-IN')}
            </button>
          ))}
        </div>

        {/* Add note pill matching Figma */}
        <div className="mt-4">
          {showNoteInput ? (
            <input
              type="text"
              maxLength={45}
              placeholder="Add note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={`text-center text-xs px-3.5 py-2 rounded-lg border outline-none ${
                isDark
                  ? 'bg-[#1E1F20] border-[#333537] text-white focus:border-[#A8C7FA]'
                  : 'bg-[#F9FAFE] border-[#E0E3E7] text-[#1F1F1F] focus:border-[#0B57D0]'
              }`}
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowNoteInput(true)}
              className={`px-3 py-1.5 rounded-md text-xs transition ${
                isDark
                  ? 'bg-[#1E1F20] text-[#C4C7C5] hover:bg-[#282A2C]'
                  : 'bg-[#F0F4F9] text-[#454647] hover:bg-[#E3E8EE]'
              }`}
            >
              Add note
            </button>
          )}
        </div>
      </div>

      {/* Bottom Sheet: Choose account to pay with */}
      <div
        className={`rounded-t-[24px] px-5 pt-4 pb-5 border-t shadow-[0_-4px_20px_rgba(0,0,0,0.06)] ${
          isDark
            ? 'bg-[#1E1F20] border-[#333537]'
            : 'bg-white border-[#EAEAEA]'
        }`}
      >
        <p className="text-[14px] font-medium mb-3">Choose account to pay with</p>

        <button
          type="button"
          onClick={() => setShowBankSheet(true)}
          className={`w-full flex items-center justify-between py-2 rounded-xl transition ${
            isDark ? 'hover:bg-white/5' : 'hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            {isUpiLite ? (
              <>
                <div className="w-11 h-7 rounded-md bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700">
                  <Zap className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-[14px] font-medium">UPI Lite • PIN-free</p>
                  <p
                    className={`text-xs tabular-nums ${
                      isDark ? 'text-[#C4C7C5]' : 'text-[#5F6368]'
                    }`}
                  >
                    Balance: {formatINR(upiLiteBalance)}
                  </p>
                </div>
              </>
            ) : (
              <>
                <BankLogo shortName={selectedBank.shortName} className="w-9 h-9" />
                <div className="text-left">
                  <p className="text-[14px] font-medium">
                    {selectedBank.bankName} ••••{selectedBank.accountLast4}
                  </p>
                  <p
                    className={`text-xs tabular-nums ${
                      isDark ? 'text-[#C4C7C5]' : 'text-[#5F6368]'
                    }`}
                  >
                    Savings account • {formatINR(selectedBank.balance)}
                  </p>
                </div>
              </>
            )}
          </div>
          <ChevronDown className="w-5 h-5 opacity-60" />
        </button>

        <button
          type="button"
          disabled={!canPay}
          onClick={handleContinue}
          className={`mt-4 w-full py-3 rounded-full text-sm font-medium transition ${
            canPay
              ? 'bg-[#0B57D0] hover:bg-[#0842A0] text-white active:scale-[0.99]'
              : isDark
                ? 'bg-[#282A2C] text-[#5F6368] cursor-not-allowed'
                : 'bg-[#E3E3E3] text-[#8E918F] cursor-not-allowed'
          }`}
        >
          {numericAmount >= 1
            ? `Pay ${formatINR(numericAmount, numericAmount % 1 !== 0)}${
                isUpiLite ? ' (PIN-free)' : ''
              }`
            : 'Enter amount'}
        </button>

        <div className="mt-3 flex justify-center">
          <UpiBadge theme={theme} />
        </div>
      </div>

      {/* Bank Selector Sheet */}
      {showBankSheet && (
        <div className="absolute inset-0 z-30 bg-black/45 flex items-end">
          <div
            className={`w-full rounded-t-3xl p-5 animate-slide-up ${
              isDark ? 'bg-[#1E1F20] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
            }`}
          >
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-sm font-bold">Select Bank Account</h3>
              <button
                onClick={() => setShowBankSheet(false)}
                className="text-xs font-semibold text-[#0B57D0]"
              >
                Done
              </button>
            </div>
            <div className="space-y-2.5">
              {/* UPI Lite Option */}
              <button
                onClick={() => {
                  onSelectAccount('upi-lite');
                  setShowBankSheet(false);
                }}
                className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition ${
                  isUpiLite
                    ? isDark
                      ? 'border-[#A8C7FA] bg-[#004A77]/30'
                      : 'border-[#0B57D0] bg-[#D3E3FD]/35'
                    : isDark
                      ? 'border-[#333537] hover:bg-[#282A2C]'
                      : 'border-[#E0E3E7] hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold">UPI Lite (PIN-free up to ₹500)</p>
                    <p className="text-[11px] opacity-70 tabular-nums">
                      Balance: {formatINR(upiLiteBalance)}
                    </p>
                  </div>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    isUpiLite ? 'border-[#0B57D0] bg-[#0B57D0]' : 'border-slate-400'
                  }`}
                >
                  {isUpiLite && <Check className="w-3 h-3 text-white" />}
                </div>
              </button>

              {banks.map((bank) => {
                const active = !isUpiLite && bank.id === selectedBank.id;
                return (
                  <button
                    key={bank.id}
                    onClick={() => {
                      onSelectAccount(bank.id);
                      setShowBankSheet(false);
                    }}
                    className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition ${
                      active
                        ? isDark
                          ? 'border-[#A8C7FA] bg-[#004A77]/30'
                          : 'border-[#0B57D0] bg-[#D3E3FD]/35'
                        : isDark
                          ? 'border-[#333537] hover:bg-[#282A2C]'
                          : 'border-[#E0E3E7] hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <BankLogo shortName={bank.shortName} className="w-9 h-9" />
                      <div className="text-left">
                        <p className="text-xs font-bold">
                          {bank.bankName} ••••{bank.accountLast4}
                        </p>
                        <p className="text-[11px] opacity-70 tabular-nums">
                          Balance: {formatINR(bank.balance)}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        active ? 'border-[#0B57D0] bg-[#0B57D0]' : 'border-slate-400'
                      }`}
                    >
                      {active && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
