import React, { useState } from 'react';
import { ArrowLeft, BadgeCheck } from 'lucide-react';
import { ParsedUpiData } from '../types';
import { deriveNameFromUpiId, getPspLabel, isValidUpiId } from '../utils/upiParser';

interface EnterUpiModalProps {
  onBack: () => void;
  onProceed: (payee: ParsedUpiData) => void;
}

const SUGGESTED_HANDLES = ['@ybl', '@okaxis', '@okicici', '@paytm', '@oksbi'];

export const EnterUpiModal: React.FC<EnterUpiModalProps> = ({ onBack, onProceed }) => {
  const [upiId, setUpiId] = useState('');
  const [payeeName, setPayeeName] = useState('');

  const valid = isValidUpiId(upiId);

  const handleAppendHandle = (handle: string) => {
    const local = upiId.split('@')[0];
    if (!local) return;
    setUpiId(local + handle);
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const cleanUpi = upiId.trim();
    const cleanName = payeeName.trim() || deriveNameFromUpiId(cleanUpi);
    onProceed({
      upiId: cleanUpi,
      payeeName: cleanName,
      currency: 'INR',
      pspLabel: getPspLabel(cleanUpi),
      isMerchant: false,
      rawPayload: `upi://pay?pa=${cleanUpi}&pn=${encodeURIComponent(cleanName)}&cu=INR`,
    });
  };

  return (
    <div className="flex flex-col h-full bg-[#F3F5F9] text-slate-900">
      <div className="bg-white border-b border-slate-200/80 px-4 py-3.5 flex items-center gap-3">
        <button
          onClick={onBack}
          aria-label="Back"
          className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center transition"
        >
          <ArrowLeft className="w-5 h-5 text-slate-700" />
        </button>
        <h1 className="text-sm font-bold text-slate-900">Pay to UPI ID</h1>
      </div>

      <form onSubmit={handleContinue} className="p-4 space-y-4 flex-1 flex flex-col">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3.5">
          <div>
            <label htmlFor="manual-upi" className="block text-xs font-bold text-slate-700 mb-1.5">
              Enter UPI ID
            </label>
            <input
              id="manual-upi"
              type="text"
              autoFocus
              placeholder="e.g. merchant@okaxis or 9876543210@ybl"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="w-full font-mono-code text-xs bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3 text-slate-900 outline-none focus:border-[#5F259F]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_HANDLES.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => handleAppendHandle(h)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-purple-50 text-[11px] font-mono-code font-medium text-slate-700 hover:text-[#5F259F] transition"
              >
                {h}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="manual-name" className="block text-xs font-bold text-slate-700 mb-1.5">
              Recipient Name (Optional)
            </label>
            <input
              id="manual-name"
              type="text"
              placeholder="Auto-filled from UPI ID if blank"
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 outline-none focus:border-[#5F259F]"
            />
          </div>

          {valid && (
            <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl">
              <BadgeCheck className="w-4 h-4 shrink-0" />
              <span>Verified handle: {getPspLabel(upiId)}</span>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={!valid}
          className={`w-full py-3.5 rounded-xl text-sm font-bold transition ${
            valid
              ? 'bg-[#5F259F] hover:bg-[#4B1C80] text-white'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          Verify & Proceed
        </button>
      </form>
    </div>
  );
};
