import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Gauge,
  Gift,
  History,
  Lightbulb,
  Moon,
  QrCode,
  Search,
  Smartphone,
  Sparkles,
  Sun,
  Tag,
  Tv,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  Zap,
} from 'lucide-react';
import {
  BankAccount,
  ParsedUpiData,
  QuickContact,
  ThemeMode,
  Transaction,
  UserProfile,
} from '../types';
import { BILL_BRANDS, BUSINESS_MERCHANTS } from '../data/mockData';
import { formatINR, getPspLabel } from '../utils/upiParser';
import { BottomNav } from './BottomNav';
import { UserAvatar } from './UserAvatar';
import { BankLogo } from './BankLogo';

interface HomeScreenProps {
  banks: BankAccount[];
  transactions: Transaction[];
  contacts: QuickContact[];
  userProfile: UserProfile;
  theme: ThemeMode;
  soundEnabled: boolean;
  upiLiteBalance: number;
  rewardsTotal: number;
  onGoogleSignIn: () => void;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onNavigateTab: (tab: 'home' | 'money' | 'you') => void;
  onOpenScanner: () => void;
  onOpenSearch: () => void;
  onOpenPayAnyone: () => void;
  onOpenBankTransfer: () => void;
  onOpenMobileRecharge: () => void;
  onOpenBills: () => void;
  onOpenRewards: () => void;
  onRequestCheckBalance: (bank: BankAccount) => void;
  onRequestCibil: () => void;
  onTopUpUpiLite: (amount: number) => void;
  onOpenContactChat: (contact: QuickContact) => void;
  onSelectPayee: (payee: ParsedUpiData) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  banks,
  contacts,
  userProfile,
  theme,
  soundEnabled,
  upiLiteBalance,
  rewardsTotal,
  onGoogleSignIn,
  onToggleTheme,
  onToggleSound,
  onNavigateTab,
  onOpenScanner,
  onOpenSearch,
  onOpenPayAnyone,
  onOpenBankTransfer,
  onOpenMobileRecharge,
  onOpenBills,
  onOpenRewards,
  onRequestCheckBalance,
  onRequestCibil,
  onTopUpUpiLite,
  onOpenContactChat,
  onSelectPayee,
}) => {
  const [showAllPeople, setShowAllPeople] = useState(false);
  const [showAllBusinesses, setShowAllBusinesses] = useState(false);
  const [modalInfo, setModalInfo] = useState<{ title: string; body: string } | null>(null);
  const [showBalanceModal, setShowBalanceModal] = useState(false);

  const isDark = theme === 'dark';
  const visiblePeople = showAllPeople ? contacts : contacts.slice(0, 6);
  const visibleBusinesses = showAllBusinesses
    ? BUSINESS_MERCHANTS
    : BUSINESS_MERCHANTS.slice(0, 3);

  const payDirect = (name: string, upiId: string, amount?: string, note?: string) => {
    onSelectPayee({
      upiId,
      payeeName: name,
      amount,
      note,
      currency: 'INR',
      pspLabel: getPspLabel(upiId),
      isMerchant: true,
      rawPayload: `upi://pay?pa=${upiId}&pn=${encodeURIComponent(name)}&cu=INR`,
    });
  };

  return (
    <div
      className={`flex flex-col h-full relative ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto no-scrollbar">
        {/* Top Hero Banner matching Google Pay Figma */}
        <div
          className={`px-4 pt-4 pb-5 ${
            isDark
              ? 'bg-gradient-to-b from-[#0E2439] via-[#132030] to-[#131314]'
              : 'bg-gradient-to-b from-[#CCE9FC] via-[#E5F4FE] to-[#F4F9FD]'
          }`}
        >
          {/* Floating Search Pill + Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSearch}
              className={`flex-1 flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-xs border text-left transition ${
                isDark
                  ? 'bg-[#1E1F20] border-[#333537] text-[#C4C7C5] hover:bg-[#282A2C]'
                  : 'bg-white border-black/5 text-[#5F6368] hover:bg-slate-50'
              }`}
            >
              <Search className="w-4 h-4 shrink-0" />
              <span className="text-[13px] truncate">Pay friends and merchants</span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label="Toggle payment sound"
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition ${
                isDark ? 'bg-[#1E1F20] text-[#E3E3E3]' : 'bg-white/90 text-[#1F1F1F] shadow-2xs'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle light or dark mode"
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition ${
                isDark ? 'bg-[#1E1F20] text-[#FDD663]' : 'bg-white/90 text-[#1F1F1F] shadow-2xs'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => (userProfile.isSignedIn ? onNavigateTab('you') : onGoogleSignIn())}
              aria-label="Open profile"
              title={userProfile.isSignedIn ? userProfile.name : 'Sign in with Google'}
              className="rounded-full shadow-xs"
            >
              <UserAvatar
                name={userProfile.name}
                photoURL={userProfile.photoURL}
                className="w-9 h-9"
              />
            </button>
          </div>

          {/* Hero Callout */}
          <div className="mt-5 flex items-center justify-between">
            <div>
              <h1 className="text-[20px] font-medium leading-tight tracking-tight">
                Fast, simple,
                <br />
                UPI payments
              </h1>
              <button
                type="button"
                onClick={onOpenScanner}
                className="mt-2.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0B57D0] dark:text-[#A8C7FA] hover:underline"
              >
                <span className={isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}>
                  Scan & pay now
                </span>
                <span className="w-5 h-5 rounded-full bg-[#0B57D0] text-white inline-flex items-center justify-center">
                  <ArrowRight className="w-3 h-3" />
                </span>
              </button>
            </div>

            <div
              className={`w-24 h-20 rounded-2xl flex flex-col items-center justify-center border ${
                isDark
                  ? 'bg-[#1E1F20]/80 border-[#333537]'
                  : 'bg-white/80 border-white shadow-xs'
              }`}
            >
              <QrCode className={`w-8 h-8 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
              <span className="text-[10px] font-semibold mt-1 opacity-75">BHIM UPI</span>
            </div>
          </div>
        </div>

        {/* Main Content Sections */}
        <div className="px-4 pt-4 pb-6 space-y-6">
          {/* 4 Quick Action Tiles */}
          <div className="grid grid-cols-4 gap-2 text-center">
            <button
              type="button"
              onClick={onOpenScanner}
              className="flex flex-col items-center gap-1.5 group"
            >
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center group-active:scale-95 transition ${
                  isDark ? 'bg-[#004A77] text-[#C2E7FF]' : 'bg-[#D3E3FD] text-[#041E49]'
                }`}
              >
                <QrCode className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-medium leading-tight">
                Scan any
                <br />
                QR code
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenPayAnyone}
              className="flex flex-col items-center gap-1.5 group"
            >
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center group-active:scale-95 transition ${
                  isDark ? 'bg-[#004A77] text-[#C2E7FF]' : 'bg-[#D3E3FD] text-[#041E49]'
                }`}
              >
                <UserCheck className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-medium leading-tight">
                Pay
                <br />
                anyone
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenBankTransfer}
              className="flex flex-col items-center gap-1.5 group"
            >
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center group-active:scale-95 transition ${
                  isDark ? 'bg-[#004A77] text-[#C2E7FF]' : 'bg-[#D3E3FD] text-[#041E49]'
                }`}
              >
                <Building2 className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-medium leading-tight">
                Bank
                <br />
                transfer
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenMobileRecharge}
              className="flex flex-col items-center gap-1.5 group"
            >
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center group-active:scale-95 transition ${
                  isDark ? 'bg-[#004A77] text-[#C2E7FF]' : 'bg-[#D3E3FD] text-[#041E49]'
                }`}
              >
                <Smartphone className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-medium leading-tight">
                Mobile
                <br />
                recharge
              </span>
            </button>
          </div>

          {/* Horizontal Status Pills */}
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() =>
                setModalInfo({
                  title: 'Tap & Pay (NFC Cards)',
                  body: 'Add a RuPay or Visa card to pay with contactless NFC at POS terminals.',
                })
              }
              className={`shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-2xl border text-left transition ${
                isDark
                  ? 'bg-[#1E1F20] border-[#333537] hover:bg-[#282A2C]'
                  : 'bg-white border-[#E0E3E7] hover:bg-[#F8FAFD]'
              }`}
            >
              <div className="w-7 h-7 rounded-full bg-[#0B57D0] text-white flex items-center justify-center">
                <Wifi className="w-3.5 h-3.5 rotate-90" />
              </div>
              <div>
                <p className="text-[11px] opacity-70">Tap & Pay</p>
                <p className="text-xs font-semibold">View cards</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setModalInfo({
                  title: 'UPI Lite Wallet',
                  body: `Your PIN-free UPI Lite balance is ${formatINR(upiLiteBalance)}. Use it for instant small-value payments up to ₹500 without entering a UPI PIN.`,
                })
              }
              className={`shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-2xl border text-left transition ${
                isDark
                  ? 'bg-[#1E1F20] border-[#333537] hover:bg-[#282A2C]'
                  : 'bg-white border-[#E0E3E7] hover:bg-[#F8FAFD]'
              }`}
            >
              <div className="w-7 h-7 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                <Zap className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="text-[11px] opacity-70">UPI Lite</p>
                <p className="text-xs font-semibold tabular-nums">₹{upiLiteBalance}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenRewards}
              className={`shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-2xl border text-left transition ${
                isDark
                  ? 'bg-[#1E1F20] border-[#333537] hover:bg-[#282A2C]'
                  : 'bg-white border-[#E0E3E7] hover:bg-[#F8FAFD]'
              }`}
            >
              <div className="w-7 h-7 rounded-full bg-yellow-100 text-amber-600 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="text-[11px] opacity-70">Rewards</p>
                <p className="text-xs font-semibold tabular-nums">₹{rewardsTotal}</p>
              </div>
            </button>
          </div>

          {/* People Section */}
          <div>
            <h2 className="text-[17px] font-medium mb-3">People</h2>
            <div className="grid grid-cols-4 gap-y-4 gap-x-2 text-center">
              <button
                type="button"
                onClick={onOpenBankTransfer}
                className="flex flex-col items-center gap-1.5"
              >
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center ${
                    isDark ? 'bg-[#004A77] text-[#C2E7FF]' : 'bg-[#D3E3FD] text-[#0B57D0]'
                  }`}
                >
                  <Users className="w-5 h-5" />
                </div>
                <span className="text-[11px] truncate w-full">Self transfer</span>
              </button>

              {visiblePeople.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => onOpenContactChat(person)}
                  className="flex flex-col items-center gap-1.5 group"
                >
                  <div
                    className="w-12 h-12 rounded-full text-white font-medium text-base flex items-center justify-center group-active:scale-95 transition"
                    style={{ backgroundColor: person.color }}
                  >
                    {person.initials}
                  </div>
                  <span className="text-[11px] truncate w-full">{person.name}</span>
                </button>
              ))}

              <button
                type="button"
                onClick={() => setShowAllPeople((v) => !v)}
                className="flex flex-col items-center gap-1.5"
              >
                <div
                  className={`w-12 h-12 rounded-full border flex items-center justify-center ${
                    isDark ? 'border-[#333537] bg-[#1E1F20]' : 'border-[#E0E3E7] bg-white'
                  }`}
                >
                  <ChevronDown
                    className={`w-5 h-5 transition-transform ${showAllPeople ? 'rotate-180' : ''}`}
                  />
                </div>
                <span className="text-[11px]">{showAllPeople ? 'Less' : 'More'}</span>
              </button>
            </div>
          </div>

          {/* Bills & recharges */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[17px] font-medium">Bills & recharges</h2>
              <button
                type="button"
                onClick={onOpenBills}
                className={`text-xs font-medium flex items-center gap-0.5 ${
                  isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'
                }`}
              >
                Manage <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-y-4 gap-x-2 text-center">
              {BILL_BRANDS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => payDirect(b.name, b.upiId, b.amount, `${b.name} Bill`)}
                  className="flex flex-col items-center gap-1.5 group"
                >
                  <div
                    className="w-12 h-12 rounded-full text-white font-bold text-xs flex items-center justify-center border border-black/10 group-active:scale-95 transition"
                    style={{ backgroundColor: b.color }}
                  >
                    {b.short}
                  </div>
                  <span className="text-[11px] truncate w-full">{b.name}</span>
                </button>
              ))}

              <button
                type="button"
                onClick={onOpenMobileRecharge}
                className="flex flex-col items-center gap-1.5"
              >
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center ${
                    isDark ? 'bg-[#004A77] text-[#C2E7FF]' : 'bg-[#D3E3FD] text-[#041E49]'
                  }`}
                >
                  <Smartphone className="w-5 h-5" />
                </div>
                <span className="text-[11px] leading-tight">
                  Mobile
                  <br />
                  recharge
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  payDirect('Tata Play DTH', 'tataplay.dth@okicici', '350', 'DTH Recharge')
                }
                className="flex flex-col items-center gap-1.5"
              >
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center ${
                    isDark ? 'bg-[#004A77] text-[#C2E7FF]' : 'bg-[#D3E3FD] text-[#041E49]'
                  }`}
                >
                  <Tv className="w-5 h-5" />
                </div>
                <span className="text-[11px] leading-tight">
                  DTH/Cable
                  <br />
                  TV
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  payDirect('BESCOM Electricity', 'bescom.bills@paytm', '1140', 'Electricity Bill')
                }
                className="flex flex-col items-center gap-1.5"
              >
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center ${
                    isDark ? 'bg-[#004A77] text-[#C2E7FF]' : 'bg-[#D3E3FD] text-[#041E49]'
                  }`}
                >
                  <Lightbulb className="w-5 h-5" />
                </div>
                <span className="text-[11px]">Electricity</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  payDirect('HDFC Credit Card', 'hdfccc.bill@okhdfcbank', '2450', 'Card Bill')
                }
                className="flex flex-col items-center gap-1.5"
              >
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center ${
                    isDark ? 'bg-[#004A77] text-[#C2E7FF]' : 'bg-[#D3E3FD] text-[#041E49]'
                  }`}
                >
                  <CreditCard className="w-5 h-5" />
                </div>
                <span className="text-[11px] leading-tight">
                  Credit
                  <br />
                  cards
                </span>
              </button>
            </div>
          </div>

          {/* Businesses */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[17px] font-medium">Businesses</h2>
              <button
                type="button"
                onClick={onOpenSearch}
                className={`text-xs font-medium flex items-center gap-0.5 ${
                  isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'
                }`}
              >
                Explore <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              {visibleBusinesses.map((biz) => (
                <button
                  key={biz.id}
                  type="button"
                  onClick={() => payDirect(biz.name, biz.upiId, undefined, `Order at ${biz.name}`)}
                  className="flex flex-col items-center gap-1.5 group"
                >
                  <div
                    className="w-12 h-12 rounded-full text-white font-bold text-base flex items-center justify-center group-active:scale-95 transition"
                    style={{ backgroundColor: biz.color }}
                  >
                    {biz.initials}
                  </div>
                  <span className="text-[11px] truncate w-full">{biz.name}</span>
                </button>
              ))}

              <button
                type="button"
                onClick={() => setShowAllBusinesses((v) => !v)}
                className="flex flex-col items-center gap-1.5"
              >
                <div
                  className={`w-12 h-12 rounded-full border flex items-center justify-center ${
                    isDark ? 'border-[#333537] bg-[#1E1F20]' : 'border-[#E0E3E7] bg-white'
                  }`}
                >
                  <ChevronDown
                    className={`w-5 h-5 transition-transform ${
                      showAllBusinesses ? 'rotate-180' : ''
                    }`}
                  />
                </div>
                <span className="text-[11px]">{showAllBusinesses ? 'Less' : 'More'}</span>
              </button>
            </div>
          </div>

          {/* Gift cards & more */}
          <div>
            <h2 className="text-[17px] font-medium mb-3">Gift cards & more</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onOpenBills}
                className={`p-3.5 rounded-2xl text-left transition ${
                  isDark
                    ? 'bg-[#1E1F20] hover:bg-[#282A2C]'
                    : 'bg-[#F0F4F9] hover:bg-[#E5ECF6]'
                }`}
              >
                <Tv className={`w-5 h-5 mb-2 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
                <p className="text-xs font-semibold">Subscriptions</p>
                <p className="text-[11px] opacity-75 mt-0.5 leading-snug">
                  Buy plans from leading OTT platforms
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  payDirect('Amazon Gift Card', 'amazon.gift@apl', '500', 'Gift Card')
                }
                className={`p-3.5 rounded-2xl text-left transition ${
                  isDark
                    ? 'bg-[#1E1F20] hover:bg-[#282A2C]'
                    : 'bg-[#F0F4F9] hover:bg-[#E5ECF6]'
                }`}
              >
                <Gift className={`w-5 h-5 mb-2 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
                <p className="text-xs font-semibold">Gift cards</p>
                <p className="text-[11px] opacity-75 mt-0.5 leading-snug">
                  Get instant cashback on vouchers
                </p>
              </button>
            </div>
          </div>

          {/* Offers & rewards */}
          <div>
            <h2 className="text-[17px] font-medium mb-3">Offers & rewards</h2>
            <div className="grid grid-cols-4 gap-2 text-center mb-4">
              <button
                type="button"
                onClick={onOpenRewards}
                className="flex flex-col items-center gap-1.5"
              >
                <div className="w-12 h-12 rounded-full bg-amber-400 text-white flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <span className="text-[11px]">Rewards</span>
              </button>

              <button
                type="button"
                onClick={onOpenRewards}
                className="flex flex-col items-center gap-1.5"
              >
                <div className="w-12 h-12 rounded-full bg-rose-500 text-white flex items-center justify-center">
                  <Tag className="w-5 h-5" />
                </div>
                <span className="text-[11px]">Offers</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setModalInfo({
                    title: 'Invite & Earn ₹201',
                    body: 'Share referral code GPAY-INVITE-201. Every payment unlocks a scratch card in Rewards.',
                  })
                }
                className="flex flex-col items-center gap-1.5"
              >
                <div className="w-12 h-12 rounded-full bg-[#4285F4] text-white flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <span className="text-[11px]">Referrals</span>
              </button>
            </div>
          </div>

          {/* Manage your money */}
          <div>
            <h2 className="text-[17px] font-medium mb-3">Manage your money</h2>
            <div className="space-y-1">
              <button
                type="button"
                onClick={onRequestCibil}
                className={`w-full flex items-center justify-between py-3 px-2 rounded-xl transition ${
                  isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F0F4F9]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Gauge className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
                  <span className="text-[13px] font-medium">Check your CIBIL score for free</span>
                </div>
                <ChevronRight className="w-4 h-4 opacity-60" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('money')}
                className={`w-full flex items-center justify-between py-3 px-2 rounded-xl transition ${
                  isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F0F4F9]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <History className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
                  <span className="text-[13px] font-medium">See transaction history</span>
                </div>
                <ChevronRight className="w-4 h-4 opacity-60" />
              </button>

              <button
                type="button"
                onClick={() => setShowBalanceModal(true)}
                className={`w-full flex items-center justify-between py-3 px-2 rounded-xl transition ${
                  isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F0F4F9]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Building2
                    className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`}
                  />
                  <span className="text-[13px] font-medium">Check bank balance</span>
                </div>
                <ChevronRight className="w-4 h-4 opacity-60" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <BottomNav active="home" theme={theme} userProfile={userProfile} onNavigate={onNavigateTab} />

      {/* Info Modal */}
      {modalInfo && (
        <div className="absolute inset-0 z-40 bg-black/50 flex items-center justify-center p-5">
          <div
            className={`w-full rounded-3xl p-5 shadow-xl animate-slide-up ${
              isDark ? 'bg-[#1E1F20] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
            }`}
          >
            <h3 className="text-base font-bold">{modalInfo.title}</h3>
            <p className="text-xs opacity-80 mt-2 leading-relaxed">{modalInfo.body}</p>
            <div className="mt-4 flex gap-2">
              {modalInfo.title === 'UPI Lite Wallet' && (
                <button
                  onClick={() => {
                    onTopUpUpiLite(200);
                    setModalInfo(null);
                  }}
                  className="flex-1 py-2.5 rounded-full border border-[#0B57D0] text-[#0B57D0] text-xs font-semibold"
                >
                  + Add ₹200
                </button>
              )}
              <button
                onClick={() => setModalInfo(null)}
                className="flex-1 py-2.5 rounded-full bg-[#0B57D0] text-white text-xs font-semibold"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bank Balance Sheet */}
      {showBalanceModal && (
        <div className="absolute inset-0 z-40 bg-black/50 flex items-end">
          <div
            className={`w-full rounded-t-3xl p-5 animate-slide-up ${
              isDark ? 'bg-[#1E1F20] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
            }`}
          >
            <div className="flex items-center justify-between mb-3.5">
              <div>
                <h3 className="text-sm font-bold">Linked Bank Accounts</h3>
                <p className="text-[11px] opacity-70">Select an account to check balance</p>
              </div>
              <button
                onClick={() => setShowBalanceModal(false)}
                className="text-xs font-semibold text-[#0B57D0]"
              >
                Close
              </button>
            </div>
            <div className="space-y-2.5">
              {banks.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setShowBalanceModal(false);
                    onRequestCheckBalance(b);
                  }}
                  className={`w-full p-3.5 rounded-2xl border flex items-center justify-between text-left transition ${
                    isDark
                      ? 'border-[#333537] bg-[#282A2C] hover:border-[#A8C7FA]'
                      : 'border-[#E0E3E7] bg-[#F8FAFD] hover:border-[#0B57D0]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <BankLogo shortName={b.shortName} className="w-9 h-9" />
                    <div>
                      <p className="text-xs font-bold">
                        {b.bankName} ••••{b.accountLast4}
                      </p>
                      <p className="text-[11px] font-mono-code opacity-70 mt-0.5">{b.upiHandle}</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#0B57D0]">
                    Enter PIN →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
