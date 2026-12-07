import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, QrCode, RotateCcw, Send, Volume2 } from 'lucide-react';
import { ParsedUpiData } from '../types';
import { buildUpiUri, parseUpiQrPayload } from '../utils/upiParser';
import { playPaymentSuccessSound, unlockAudio } from '../utils/sound';

interface SandboxPanelProps {
  onSimulateScan: (payee: ParsedUpiData) => void;
  onResetSandbox: () => void;
}

export const SandboxPanel: React.FC<SandboxPanelProps> = ({
  onSimulateScan,
  onResetSandbox,
}) => {
  const [upiId, setUpiId] = useState('chaiwala.corner@okaxis');
  const [payeeName, setPayeeName] = useState('Chaiwala Corner');
  const [amount, setAmount] = useState('45');
  const [note, setNote] = useState('Masala Chai x2');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const upiUri = buildUpiUri({ upiId, payeeName, amount, note });

  useEffect(() => {
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [upiUri]);

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${upiId.replace(/[^a-z0-9]/gi, '_')}-upi-qr.png`;
    a.click();
  };

  const handleSimulate = () => {
    const parsed = parseUpiQrPayload(upiUri);
    if (parsed) {
      onSimulateScan(parsed);
    }
  };

  return (
    <aside className="hidden lg:flex flex-col w-[360px] bg-white rounded-3xl border border-slate-200/90 shadow-lg p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center">
            <QrCode className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Test QR Generator</h2>
            <p className="text-[11px] text-slate-500">Generate real UPI QRs to scan or upload</p>
          </div>
        </div>
        <button
          onClick={() => {
            unlockAudio();
            playPaymentSuccessSound();
          }}
          title="Test payment chime"
          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
        >
          <Volume2 className="w-4 h-4" />
        </button>
      </div>

      {/* Live QR Preview */}
      <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 flex flex-col items-center">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt="Generated Test UPI QR"
            className="w-44 h-44 rounded-xl bg-white p-2 border border-slate-200"
          />
        ) : (
          <div className="w-44 h-44 rounded-xl bg-slate-200 animate-pulse" />
        )}
        <p className="mt-2.5 text-[11px] font-mono-code text-slate-600 break-all text-center">
          {upiId || 'enter@upi'}
        </p>
      </div>

      {/* Custom Fields */}
      <div className="space-y-2.5">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Payee UPI ID (`pa`)
          </label>
          <input
            type="text"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            className="w-full font-mono-code text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-[#5F259F]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Payee Name (`pn`)
            </label>
            <input
              type="text"
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-[#5F259F]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Amount ₹ (`am`)
            </label>
            <input
              type="text"
              placeholder="Optional"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-[#5F259F]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Note (`tn`)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-[#5F259F]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          onClick={handleDownloadQr}
          className="py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 transition"
        >
          <Download className="w-3.5 h-3.5" />
          Save QR PNG
        </button>

        <button
          onClick={handleSimulate}
          className="py-2.5 px-3 rounded-xl bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
        >
          <Send className="w-3.5 h-3.5" />
          Test in App
        </button>
      </div>

      <button
        onClick={onResetSandbox}
        className="w-full py-2 rounded-xl text-[11px] font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center gap-1.5 transition"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Reset Test Balances & History
      </button>
    </aside>
  );
};
