import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Copy,
  Download,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  BankAccount,
  ParsedUpiData,
  QuickContact,
  ThemeMode,
  Transaction,
} from '../types';
import { BILL_BRANDS, BUSINESS_MERCHANTS } from '../data/mockData';
import {
  buildUpiUri,
  deriveNameFromUpiId,
  formatINR,
  getPspLabel,
  isValidUpiId,
} from '../utils/upiParser';

/* 1. SEARCH SCREEN */
export const SearchScreen: React.FC<{
  contacts: QuickContact[];
  theme: ThemeMode;
  onBack: () => void;
  onSelectPayee: (p: ParsedUpiData) => void;
  onOpenContactChat: (c: QuickContact) => void;
}> = ({ contacts, theme, onBack, onSelectPayee, onOpenContactChat }) => {
  const [query, setQuery] = useState('');
  const isDark = theme === 'dark';
  const q = query.trim().toLowerCase();

  const matchingContacts = contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.upiId.toLowerCase().includes(q) ||
      c.phone.includes(q)
  );
  const matchingBiz = BUSINESS_MERCHANTS.filter(
    (b) => b.name.toLowerCase().includes(q) || b.upiId.toLowerCase().includes(q)
  );
  const directValidUpi = isValidUpiId(query);

  return (
    <div
      className={`flex flex-col h-full ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      <div className="px-4 pt-4 pb-3 flex items-center gap-2 border-b border-current/10">
        <button
          onClick={onBack}
          aria-label="Back"
          className="w-9 h-9 rounded-full hover:bg-black/5 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 relative">
          <Search className="w-4 h-4 opacity-50 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            autoFocus
            placeholder="Pay by name, phone, or UPI ID"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`w-full rounded-full pl-9 pr-4 py-2 text-xs outline-none ${
              isDark ? 'bg-[#1E1F20] text-white' : 'bg-[#F0F4F9] text-[#1F1F1F]'
            }`}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {directValidUpi && (
          <button
            onClick={() =>
              onSelectPayee({
                upiId: query.trim(),
                payeeName: deriveNameFromUpiId(query.trim()),
                currency: 'INR',
                pspLabel: getPspLabel(query.trim()),
                isMerchant: false,
                rawPayload: buildUpiUri({
                  upiId: query.trim(),
                  payeeName: deriveNameFromUpiId(query.trim()),
                }),
              })
            }
            className="w-full p-3.5 rounded-2xl bg-[#0B57D0] text-white flex items-center justify-between text-left"
          >
            <div>
              <p className="text-xs font-bold">Pay {query.trim()}</p>
              <p className="text-[11px] opacity-85">{getPspLabel(query.trim())}</p>
            </div>
            <span className="text-xs font-semibold">Pay →</span>
          </button>
        )}

        <div>
          <p className="text-xs font-semibold opacity-60 mb-2">People</p>
          <div className="space-y-1">
            {matchingContacts.map((c) => (
              <button
                key={c.id}
                onClick={() => onOpenContactChat(c)}
                className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left ${
                  isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F8FAFD]'
                }`}
              >
                <div
                  className="w-10 h-10 rounded-full text-white text-sm font-medium flex items-center justify-center shrink-0"
                  style={{ backgroundColor: c.color }}
                >
                  {c.initials}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{c.name}</p>
                  <p className="text-[11px] font-mono-code opacity-65 truncate">{c.upiId}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold opacity-60 mb-2">Businesses</p>
          <div className="space-y-1">
            {matchingBiz.map((b) => (
              <button
                key={b.id}
                onClick={() =>
                  onSelectPayee({
                    upiId: b.upiId,
                    payeeName: b.name,
                    currency: 'INR',
                    pspLabel: getPspLabel(b.upiId),
                    isMerchant: true,
                    rawPayload: buildUpiUri({ upiId: b.upiId, payeeName: b.name }),
                  })
                }
                className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left ${
                  isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F8FAFD]'
                }`}
              >
                <div
                  className="w-10 h-10 rounded-full text-white text-sm font-bold flex items-center justify-center shrink-0"
                  style={{ backgroundColor: b.color }}
                >
                  {b.initials}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{b.name}</p>
                  <p className="text-[11px] font-mono-code opacity-65 truncate">{b.upiId}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* 2. PAY ANYONE (UPI ID / PHONE) */
export const PayAnyoneScreen: React.FC<{
  contacts: QuickContact[];
  theme: ThemeMode;
  onBack: () => void;
  onProceed: (p: ParsedUpiData) => void;
}> = ({ contacts, theme, onBack, onProceed }) => {
  const [input, setInput] = useState('');
  const [name, setName] = useState('');
  const isDark = theme === 'dark';

  const isPhone = /^\d{10}$/.test(input.trim());
  const resolvedUpi = isPhone ? `${input.trim()}@okaxis` : input.trim();
  const valid = isValidUpiId(resolvedUpi);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const finalName = name.trim() || deriveNameFromUpiId(resolvedUpi);
    onProceed({
      upiId: resolvedUpi,
      payeeName: finalName,
      currency: 'INR',
      pspLabel: getPspLabel(resolvedUpi),
      isMerchant: false,
      rawPayload: buildUpiUri({ upiId: resolvedUpi, payeeName: finalName }),
    });
  };

  return (
    <div
      className={`flex flex-col h-full ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      <div className="px-4 pt-4 pb-3 flex items-center gap-3 border-b border-current/10">
        <button
          onClick={onBack}
          aria-label="Back"
          className="w-9 h-9 rounded-full hover:bg-black/5 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-medium">Pay anyone</h1>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        <div
          className={`p-4 rounded-2xl border space-y-3 ${
            isDark ? 'bg-[#1E1F20] border-[#333537]' : 'bg-[#F8FAFD] border-[#E0E3E7]'
          }`}
        >
          <label className="block text-xs font-semibold">Enter UPI ID or 10-digit Mobile</label>
          <input
            type="text"
            autoFocus
            placeholder="e.g. merchant@okicici or 9876543210"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className={`w-full font-mono-code text-xs rounded-xl px-3.5 py-3 border outline-none ${
              isDark
                ? 'bg-[#131314] border-[#333537] focus:border-[#A8C7FA]'
                : 'bg-white border-[#DADCE0] focus:border-[#0B57D0]'
            }`}
          />

          <input
            type="text"
            placeholder="Recipient name (optional)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`w-full text-xs rounded-xl px-3.5 py-2.5 border outline-none ${
              isDark
                ? 'bg-[#131314] border-[#333537] focus:border-[#A8C7FA]'
                : 'bg-white border-[#DADCE0] focus:border-[#0B57D0]'
            }`}
          />

          {valid && (
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
              <BadgeCheck className="w-4 h-4" />
              <span>
                {resolvedUpi} ({getPspLabel(resolvedUpi)})
              </span>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={!valid}
          className={`w-full py-3 rounded-full text-sm font-medium transition ${
            valid
              ? 'bg-[#0B57D0] hover:bg-[#0842A0] text-white'
              : 'bg-black/10 text-current/40 cursor-not-allowed'
          }`}
        >
          Continue
        </button>

        <div className="pt-2">
          <p className="text-xs font-semibold opacity-60 mb-2">Recent Contacts</p>
          <div className="space-y-1">
            {contacts.slice(0, 4).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() =>
                  onProceed({
                    upiId: c.upiId,
                    payeeName: c.name,
                    currency: 'INR',
                    pspLabel: c.pspLabel,
                    isMerchant: false,
                    rawPayload: buildUpiUri({ upiId: c.upiId, payeeName: c.name }),
                  })
                }
                className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left ${
                  isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F8FAFD]'
                }`}
              >
                <div
                  className="w-9 h-9 rounded-full text-white text-xs font-medium flex items-center justify-center"
                  style={{ backgroundColor: c.color }}
                >
                  {c.initials}
                </div>
                <div>
                  <p className="text-xs font-semibold">{c.name}</p>
                  <p className="text-[11px] font-mono-code opacity-65">{c.upiId}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
};

/* 3. BANK TRANSFER */
export const BankTransferScreen: React.FC<{
  theme: ThemeMode;
  onBack: () => void;
  onProceed: (p: ParsedUpiData) => void;
}> = ({ theme, onBack, onProceed }) => {
  const [accNo, setAccNo] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [holder, setHolder] = useState('');
  const isDark = theme === 'dark';

  const valid = accNo.trim().length >= 6 && ifsc.trim().length >= 6 && holder.trim().length >= 2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const upiId = `${accNo.trim().slice(-6)}@${ifsc.trim().slice(0, 4).toLowerCase()}.ifsc.npci`;
    onProceed({
      upiId,
      payeeName: holder.trim(),
      currency: 'INR',
      note: `Bank A/C ••${accNo.trim().slice(-4)}`,
      pspLabel: `IMPS/UPI • ${ifsc.trim().toUpperCase()}`,
      isMerchant: false,
      rawPayload: buildUpiUri({ upiId, payeeName: holder.trim() }),
    });
  };

  return (
    <div
      className={`flex flex-col h-full ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      <div className="px-4 pt-4 pb-3 flex items-center gap-3 border-b border-current/10">
        <button
          onClick={onBack}
          aria-label="Back"
          className="w-9 h-9 rounded-full hover:bg-black/5 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-medium">Bank transfer</h1>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
        <input
          type="text"
          placeholder="Bank account number"
          value={accNo}
          onChange={(e) => setAccNo(e.target.value.replace(/\D/g, ''))}
          className={`w-full font-mono-code text-xs rounded-xl px-3.5 py-3 border outline-none ${
            isDark
              ? 'bg-[#1E1F20] border-[#333537] focus:border-[#A8C7FA]'
              : 'bg-[#F8FAFD] border-[#DADCE0] focus:border-[#0B57D0]'
          }`}
        />
        <input
          type="text"
          placeholder="IFSC code (e.g. HDFC0001204)"
          value={ifsc}
          onChange={(e) => setIfsc(e.target.value.toUpperCase())}
          className={`w-full font-mono-code text-xs rounded-xl px-3.5 py-3 border outline-none ${
            isDark
              ? 'bg-[#1E1F20] border-[#333537] focus:border-[#A8C7FA]'
              : 'bg-[#F8FAFD] border-[#DADCE0] focus:border-[#0B57D0]'
          }`}
        />
        <input
          type="text"
          placeholder="Recipient name"
          value={holder}
          onChange={(e) => setHolder(e.target.value)}
          className={`w-full text-xs rounded-xl px-3.5 py-3 border outline-none ${
            isDark
              ? 'bg-[#1E1F20] border-[#333537] focus:border-[#A8C7FA]'
              : 'bg-[#F8FAFD] border-[#DADCE0] focus:border-[#0B57D0]'
          }`}
        />
        <button
          type="submit"
          disabled={!valid}
          className={`w-full py-3 rounded-full text-sm font-medium transition ${
            valid
              ? 'bg-[#0B57D0] hover:bg-[#0842A0] text-white'
              : 'bg-black/10 text-current/40 cursor-not-allowed'
          }`}
        >
          Confirm & Pay
        </button>
      </form>
    </div>
  );
};

/* 4. MOBILE RECHARGE */
export const MobileRechargeScreen: React.FC<{
  theme: ThemeMode;
  onBack: () => void;
  onProceed: (p: ParsedUpiData) => void;
}> = ({ theme, onBack, onProceed }) => {
  const [mobile, setMobile] = useState('9876543210');
  const [operator, setOperator] = useState<'Jio' | 'Airtel' | 'Vi'>('Jio');
  const isDark = theme === 'dark';

  const plans = [
    { price: '299', validity: '28 days', data: '1.5 GB/day • Unlimited calls' },
    { price: '666', validity: '84 days', data: '1.5 GB/day • Unlimited calls' },
    { price: '859', validity: '84 days', data: '2 GB/day • 5G Unlimited' },
  ];

  const opUpi: Record<string, string> = {
    Jio: 'jiorecharge@okaxis',
    Airtel: 'airtel.prepaid@okicici',
    Vi: 'vi.recharge@paytm',
  };

  return (
    <div
      className={`flex flex-col h-full ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      <div className="px-4 pt-4 pb-3 flex items-center gap-3 border-b border-current/10">
        <button
          onClick={onBack}
          aria-label="Back"
          className="w-9 h-9 rounded-full hover:bg-black/5 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-medium">Mobile recharge</h1>
      </div>

      <div className="p-4 space-y-4">
        <input
          type="text"
          maxLength={10}
          value={mobile}
          onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
          placeholder="10-digit mobile number"
          className={`w-full font-mono-code text-sm rounded-xl px-3.5 py-3 border outline-none ${
            isDark
              ? 'bg-[#1E1F20] border-[#333537] focus:border-[#A8C7FA]'
              : 'bg-[#F8FAFD] border-[#DADCE0] focus:border-[#0B57D0]'
          }`}
        />

        <div className="flex gap-2">
          {(['Jio', 'Airtel', 'Vi'] as const).map((op) => (
            <button
              key={op}
              type="button"
              onClick={() => setOperator(op)}
              className={`flex-1 py-2 rounded-full text-xs font-semibold border transition ${
                operator === op
                  ? 'bg-[#0B57D0] text-white border-[#0B57D0]'
                  : isDark
                    ? 'border-[#333537] bg-[#1E1F20]'
                    : 'border-[#E0E3E7] bg-white'
              }`}
            >
              {op}
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          {plans.map((plan) => (
            <button
              key={plan.price}
              type="button"
              onClick={() =>
                onProceed({
                  upiId: opUpi[operator],
                  payeeName: `${operator} Prepaid`,
                  amount: plan.price,
                  note: `Recharge ${mobile}`,
                  currency: 'INR',
                  pspLabel: getPspLabel(opUpi[operator]),
                  isMerchant: true,
                  rawPayload: buildUpiUri({
                    upiId: opUpi[operator],
                    payeeName: `${operator} Prepaid`,
                    amount: plan.price,
                  }),
                })
              }
              className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition ${
                isDark
                  ? 'bg-[#1E1F20] border-[#333537] hover:border-[#A8C7FA]'
                  : 'bg-[#F8FAFD] border-[#E0E3E7] hover:border-[#0B57D0]'
              }`}
            >
              <div>
                <p className="text-sm font-bold tabular-nums">₹{plan.price}</p>
                <p className="text-[11px] opacity-75 mt-0.5">{plan.data}</p>
              </div>
              <span className="text-xs font-semibold text-[#0B57D0]">{plan.validity} →</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* 5. BILLS SCREEN */
export const BillsScreen: React.FC<{
  theme: ThemeMode;
  onBack: () => void;
  onProceed: (p: ParsedUpiData) => void;
}> = ({ theme, onBack, onProceed }) => {
  const isDark = theme === 'dark';
  return (
    <div
      className={`flex flex-col h-full ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      <div className="px-4 pt-4 pb-3 flex items-center gap-3 border-b border-current/10">
        <button
          onClick={onBack}
          aria-label="Back"
          className="w-9 h-9 rounded-full hover:bg-black/5 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-medium">Bills & subscriptions</h1>
      </div>

      <div className="p-4 space-y-2.5">
        {BILL_BRANDS.map((b) => (
          <button
            key={b.id}
            onClick={() =>
              onProceed({
                upiId: b.upiId,
                payeeName: b.name,
                amount: b.amount,
                note: `${b.name} Subscription`,
                currency: 'INR',
                pspLabel: getPspLabel(b.upiId),
                isMerchant: true,
                rawPayload: buildUpiUri({ upiId: b.upiId, payeeName: b.name, amount: b.amount }),
              })
            }
            className={`w-full p-3.5 rounded-2xl border flex items-center justify-between text-left ${
              isDark
                ? 'bg-[#1E1F20] border-[#333537] hover:border-[#A8C7FA]'
                : 'bg-[#F8FAFD] border-[#E0E3E7] hover:border-[#0B57D0]'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full text-white text-xs font-bold flex items-center justify-center"
                style={{ backgroundColor: b.color }}
              >
                {b.short}
              </div>
              <div>
                <p className="text-sm font-medium">{b.name}</p>
                <p className="text-[11px] font-mono-code opacity-65">{b.upiId}</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#0B57D0] tabular-nums">
              Pay ₹{b.amount}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

/* 6. YOUR QR CODE SCREEN */
export const YourQrScreen: React.FC<{
  bank: BankAccount;
  userName: string;
  userUpiId: string;
  theme: ThemeMode;
  onBack: () => void;
}> = ({ bank, userName, userUpiId, theme, onBack }) => {
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const isDark = theme === 'dark';

  const uri = buildUpiUri({ upiId: userUpiId, payeeName: userName });

  useEffect(() => {
    QRCode.toDataURL(uri, {
      width: 260,
      margin: 2,
      color: { dark: '#1F1F1F', light: '#FFFFFF' },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [uri]);

  return (
    <div
      className={`flex flex-col h-full px-4 pt-4 pb-6 ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-[#F8FAFD] text-[#1F1F1F]'
      }`}
    >
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          aria-label="Back"
          className="w-9 h-9 rounded-full hover:bg-black/5 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-medium">Your QR code</h1>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center">
        <div
          className={`w-full max-w-[310px] rounded-3xl p-6 border text-center shadow-sm ${
            isDark ? 'bg-[#1E1F20] border-[#333537]' : 'bg-white border-[#E0E3E7]'
          }`}
        >
          <p className="text-base font-semibold">{userName}</p>
          <p className="text-xs opacity-70 mt-0.5">{bank.bankName} ••••{bank.accountLast4}</p>

          <div className="mt-4 bg-white p-3 rounded-2xl inline-block border border-black/5">
            {qrUrl && <img src={qrUrl} alt="Your UPI QR" className="w-48 h-48" />}
          </div>

          <button
            onClick={() => {
              navigator.clipboard?.writeText(userUpiId).catch(() => {});
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-mono-code text-[#0B57D0] bg-[#D3E3FD]/40 px-3 py-1.5 rounded-full"
          >
            <span>{userUpiId}</span>
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>

        {qrUrl && (
          <a
            href={qrUrl}
            download="my-upi-qr.png"
            className="mt-5 px-5 py-2.5 rounded-full bg-[#0B57D0] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            Download QR
          </a>
        )}
      </div>
    </div>
  );
};

/* 7. REWARDS & SCRATCH CARD */
export const RewardsScreen: React.FC<{
  rewardsTotal: number;
  theme: ThemeMode;
  onBack: () => void;
  onClaimReward: (amt: number) => void;
}> = ({ rewardsTotal, theme, onBack, onClaimReward }) => {
  const [scratched, setScratched] = useState(false);
  const [prize] = useState(25);
  const isDark = theme === 'dark';

  const handleScratch = () => {
    if (scratched) return;
    setScratched(true);
    onClaimReward(prize);
  };

  return (
    <div
      className={`flex flex-col h-full ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      <div className="px-4 pt-4 pb-3 flex items-center gap-3 border-b border-current/10">
        <button
          onClick={onBack}
          aria-label="Back"
          className="w-9 h-9 rounded-full hover:bg-black/5 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-base font-medium">Rewards</h1>
          <p className="text-xs opacity-70 tabular-nums">Total earned: ₹{rewardsTotal}</p>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col items-center justify-center text-center">
        <button
          type="button"
          onClick={handleScratch}
          className={`w-60 h-60 rounded-3xl flex flex-col items-center justify-center p-5 shadow-md transition-transform active:scale-95 ${
            scratched
              ? isDark
                ? 'bg-[#1E1F20] border border-[#333537]'
                : 'bg-[#F8FAFD] border border-[#E0E3E7]'
              : 'bg-gradient-to-br from-[#0B57D0] to-[#4285F4] text-white'
          }`}
        >
          {scratched ? (
            <>
              <Sparkles className="w-10 h-10 text-amber-500 mb-2" />
              <p className="text-xs opacity-70">You won</p>
              <p className="text-3xl font-bold tabular-nums mt-1">₹{prize}</p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-2">Added to Rewards</p>
            </>
          ) : (
            <>
              <Sparkles className="w-10 h-10 mb-3" />
              <p className="text-base font-semibold">Tap to Scratch</p>
              <p className="text-xs opacity-85 mt-1">Google Pay Reward Card</p>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

/* 8. CONTACT CHAT & PAY (matches Figma 116:1005) */
export const ContactChatScreen: React.FC<{
  contact: QuickContact;
  transactions: Transaction[];
  theme: ThemeMode;
  onBack: () => void;
  onPayContact: (p: ParsedUpiData) => void;
}> = ({ contact, transactions, theme, onBack, onPayContact }) => {
  const isDark = theme === 'dark';
  const contactTxs = transactions.filter((t) => t.upiId === contact.upiId);

  return (
    <div
      className={`flex flex-col h-full ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      <div className="px-4 pt-4 pb-3 flex items-center gap-3 border-b border-current/10">
        <button
          onClick={onBack}
          aria-label="Back"
          className="w-9 h-9 rounded-full hover:bg-black/5 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div
          className="w-9 h-9 rounded-full text-white text-xs font-medium flex items-center justify-center"
          style={{ backgroundColor: contact.color }}
        >
          {contact.initials}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{contact.name}</p>
          <p className="text-[11px] font-mono-code opacity-65 truncate">{contact.upiId}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {contactTxs.length === 0 ? (
          <div className="text-center py-12 text-xs opacity-60">
            Say hello or make your first payment to {contact.name}
          </div>
        ) : (
          contactTxs.map((tx) => (
            <div key={tx.id} className="flex justify-end">
              <div
                className={`max-w-[230px] rounded-2xl p-3.5 border ${
                  isDark ? 'bg-[#1E1F20] border-[#333537]' : 'bg-[#F0F4F9] border-[#E0E3E7]'
                }`}
              >
                <p className="text-[11px] opacity-70">Payment to {contact.name}</p>
                <p className="text-xl font-medium tabular-nums mt-0.5">
                  {formatINR(tx.amount, tx.amount % 1 !== 0)}
                </p>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
                  ✓ Paid • UTR {tx.utr.slice(-4)}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-current/10 flex items-center gap-3">
        <button
          type="button"
          onClick={() =>
            onPayContact({
              upiId: contact.upiId,
              payeeName: contact.name,
              currency: 'INR',
              pspLabel: contact.pspLabel,
              isMerchant: false,
              rawPayload: buildUpiUri({ upiId: contact.upiId, payeeName: contact.name }),
            })
          }
          className="flex-1 py-2.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-medium transition"
        >
          Pay
        </button>
      </div>
    </div>
  );
};
