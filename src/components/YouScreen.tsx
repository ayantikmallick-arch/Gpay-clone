import React, { useState } from 'react';
import {
  BadgeCheck,
  Building2,
  ChevronRight,
  CreditCard,
  Fingerprint,
  Globe,
  HelpCircle,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Moon,
  QrCode,
  RefreshCw,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { BankAccount, ThemeMode, UserProfile } from '../types';
import { BottomNav } from './BottomNav';
import { UserAvatar } from './UserAvatar';

interface YouScreenProps {
  banks: BankAccount[];
  userProfile: UserProfile;
  theme: ThemeMode;
  appLockEnabled: boolean;
  fingerprintEnabled: boolean;
  upiLiteBalance: number;
  rewardsTotal: number;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onToggleTheme: () => void;
  onToggleAppLock: () => void;
  onToggleFingerprint: () => void;
  onRequestChangePin: () => void;
  onNavigateTab: (tab: 'home' | 'money' | 'you') => void;
  onOpenYourQr: () => void;
  onOpenRewards: () => void;
}

export const YouScreen: React.FC<YouScreenProps> = ({
  banks,
  userProfile,
  theme,
  appLockEnabled,
  fingerprintEnabled,
  upiLiteBalance,
  rewardsTotal,
  onGoogleSignIn,
  onGoogleSignOut,
  onToggleTheme,
  onToggleAppLock,
  onToggleFingerprint,
  onRequestChangePin,
  onNavigateTab,
  onOpenYourQr,
  onOpenRewards,
}) => {
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const isDark = theme === 'dark';
  const primaryBank = banks[0];

  return (
    <div
      className={`flex flex-col h-full relative ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      <div className="flex-1 overflow-y-auto no-scrollbar">
        {/* Profile Header matching Figma 116:1932 */}
        <div
          className={`px-5 pt-8 pb-5 ${
            isDark
              ? 'bg-gradient-to-b from-[#1A2B1F] to-[#131314]'
              : 'bg-gradient-to-b from-[#E8F4EA] to-white'
          }`}
        >
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-[22px] font-medium">{userProfile.name}</h1>
              <p className="text-xs opacity-75 mt-1">UPI ID:</p>
              <p className="text-xs font-mono-code font-medium mt-0.5">
                {userProfile.upiId}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs font-medium">{userProfile.upiNumber}</span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                    isDark ? 'bg-[#004A77] text-[#C2E7FF]' : 'bg-[#D3E3FD] text-[#0B57D0]'
                  }`}
                >
                  <BadgeCheck className="w-3 h-3" /> UPI number
                </span>
              </div>
              {!userProfile.isSignedIn ? (
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0B57D0] text-white text-xs font-medium shadow-xs"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign in with Google
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoogleSignOut}
                  className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium opacity-70 hover:opacity-100"
                >
                  <LogOut className="w-3 h-3" />
                  Sign out ({userProfile.email})
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenYourQr}
              aria-label="Open your QR code"
              className="relative"
            >
              <UserAvatar
                name={userProfile.name}
                photoURL={userProfile.photoURL}
                className="w-16 h-16"
                textClassName="text-2xl"
              />
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white text-[#1F1F1F] border border-black/10 flex items-center justify-center shadow-xs">
                <QrCode className="w-4 h-4" />
              </div>
            </button>
          </div>
        </div>

        <div className="px-4 pb-6 space-y-5">
          {/* Rewards / Referrals Pills */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onOpenRewards}
              className={`p-3 rounded-2xl flex items-center gap-2.5 text-left ${
                isDark ? 'bg-[#2C2416]' : 'bg-[#FEF3DF]'
              }`}
            >
              <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <p className="text-xs font-bold tabular-nums">₹{rewardsTotal}</p>
                <p className="text-[11px] opacity-75">Rewards earned</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setInfoMsg('Share referral code GPAY-INVITE-201 to earn ₹200.')}
              className={`p-3 rounded-2xl flex items-center gap-2.5 text-left ${
                isDark ? 'bg-[#122B39]' : 'bg-[#E1F5FE]'
              }`}
            >
              <Users className="w-5 h-5 text-[#0B57D0] shrink-0" />
              <div>
                <p className="text-xs font-bold">Get ₹200</p>
                <p className="text-[11px] opacity-75">Refer & earn</p>
              </div>
            </button>
          </div>

          {/* Payment Methods Card */}
          <div
            className={`rounded-2xl p-4 border ${
              isDark ? 'bg-[#1E1F20] border-[#333537]' : 'bg-[#F8FAFD] border-[#E0E3E7]'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold">Set up payment methods 2/3</p>
              <ChevronRight className="w-4 h-4 opacity-60" />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <button
                type="button"
                onClick={() => onNavigateTab('money')}
                className="flex flex-col items-center gap-1"
              >
                <Building2 className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
                <span className="text-[11px] font-medium">Bank account</span>
                <span className="text-[10px] opacity-65">{banks.length} accounts</span>
              </button>

              <button
                type="button"
                onClick={() => setInfoMsg('Link a RuPay Credit Card to pay via UPI.')}
                className="flex flex-col items-center gap-1"
              >
                <CreditCard className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
                <span className="text-[11px] font-medium">RuPay card</span>
                <span className="text-[10px] opacity-65">Pay with UPI</span>
              </button>

              <button
                type="button"
                onClick={() => setInfoMsg(`UPI Lite active with ₹${upiLiteBalance} balance.`)}
                className="flex flex-col items-center gap-1"
              >
                <Zap className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
                <span className="text-[11px] font-medium">UPI Lite</span>
                <span className="text-[10px] text-amber-600 font-medium">
                  Balance: ₹{upiLiteBalance}
                </span>
              </button>
            </div>
          </div>

          {/* Interactive Settings Rows */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={onOpenYourQr}
              className={`w-full flex items-center gap-3.5 py-3 px-2 rounded-xl text-left ${
                isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F8FAFD]'
              }`}
            >
              <QrCode className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
              <div>
                <p className="text-[13px] font-medium">Your QR code</p>
                <p className="text-[11px] opacity-65">Use to receive money from any UPI app</p>
              </div>
            </button>

            <button
              type="button"
              onClick={onRequestChangePin}
              className={`w-full flex items-center justify-between py-3 px-2 rounded-xl ${
                isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F8FAFD]'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <KeyRound className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
                <div className="text-left">
                  <p className="text-[13px] font-medium">Change UPI PIN</p>
                  <p className="text-[11px] opacity-65">Update your 4-digit security PIN</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 opacity-60" />
            </button>

            <button
              type="button"
              onClick={onToggleAppLock}
              className={`w-full flex items-center justify-between py-3 px-2 rounded-xl ${
                isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F8FAFD]'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <Lock className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
                <div className="text-left">
                  <p className="text-[13px] font-medium">Google PIN App Lock</p>
                  <p className="text-[11px] opacity-65">Require PIN to open Money & QR</p>
                </div>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  appLockEnabled ? 'bg-[#0B57D0] text-white' : 'bg-[#E0E3E7] text-[#444746]'
                }`}
              >
                {appLockEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleFingerprint}
              className={`w-full flex items-center justify-between py-3 px-2 rounded-xl ${
                isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F8FAFD]'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <Fingerprint className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
                <div className="text-left">
                  <p className="text-[13px] font-medium">Fingerprint Unlock</p>
                  <p className="text-[11px] opacity-65">Unlock Google Pay with biometrics</p>
                </div>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  fingerprintEnabled ? 'bg-[#146C2E] text-white' : 'bg-[#E0E3E7] text-[#444746]'
                }`}
              >
                {fingerprintEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className={`w-full flex items-center justify-between py-3 px-2 rounded-xl ${
                isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F8FAFD]'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <Moon className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
                <span className="text-[13px] font-medium">Dark Mode</span>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  isDark ? 'bg-[#0B57D0] text-white' : 'bg-[#E0E3E7] text-[#444746]'
                }`}
              >
                {isDark ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setInfoMsg('No active Autopay mandates.')}
              className={`w-full flex items-center gap-3.5 py-3 px-2 rounded-xl text-left ${
                isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F8FAFD]'
              }`}
            >
              <RefreshCw className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
              <div>
                <p className="text-[13px] font-medium">Autopay</p>
                <p className="text-[11px] opacity-65">No pending requests</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setInfoMsg('UPI Circle allows trusted family members to pay safely.')}
              className={`w-full flex items-center gap-3.5 py-3 px-2 rounded-xl text-left ${
                isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F8FAFD]'
              }`}
            >
              <Users className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
              <div>
                <p className="text-[13px] font-medium">UPI Circle</p>
                <p className="text-[11px] opacity-65">Help people you trust make UPI payments</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setInfoMsg('Google Pay Help & Support — All UPI payments are secured by NPCI.')
              }
              className={`w-full flex items-center gap-3.5 py-3 px-2 rounded-xl text-left ${
                isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F8FAFD]'
              }`}
            >
              <HelpCircle className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
              <span className="text-[13px] font-medium">Get help</span>
            </button>

            <button
              type="button"
              onClick={() => setInfoMsg('Language is set to English (India).')}
              className={`w-full flex items-center gap-3.5 py-3 px-2 rounded-xl text-left ${
                isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F8FAFD]'
              }`}
            >
              <Globe className={`w-5 h-5 ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`} />
              <div>
                <p className="text-[13px] font-medium">Language</p>
                <p className="text-[11px] opacity-65">English</p>
              </div>
            </button>

            <div className="pt-3">
              <button
                type="button"
                onClick={onGoogleSignOut}
                className={`w-full py-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-semibold transition ${
                  isDark
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                    : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                <LogOut className="w-4 h-4" />
                Log out
              </button>
            </div>
          </div>
        </div>
      </div>

      <BottomNav active="you" theme={theme} userProfile={userProfile} onNavigate={onNavigateTab} />

      {infoMsg && (
        <div className="absolute inset-0 z-40 bg-black/50 flex items-center justify-center p-5">
          <div
            className={`w-full rounded-3xl p-5 shadow-xl ${
              isDark ? 'bg-[#1E1F20] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
            }`}
          >
            <p className="text-xs leading-relaxed">{infoMsg}</p>
            <button
              onClick={() => setInfoMsg(null)}
              className="mt-4 w-full py-2.5 rounded-full bg-[#0B57D0] text-white text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
