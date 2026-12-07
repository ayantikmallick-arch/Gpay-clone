import React, { useState } from 'react';
import { ChevronRight, Gauge, Search } from 'lucide-react';
import { BankAccount, ThemeMode, Transaction, UserProfile } from '../types';
import { formatINR } from '../utils/upiParser';
import { BottomNav } from './BottomNav';

interface MoneyScreenProps {
  banks: BankAccount[];
  transactions: Transaction[];
  revealedBanks: Record<string, boolean>;
  theme: ThemeMode;
  userProfile: UserProfile;
  onNavigateTab: (tab: 'home' | 'money' | 'you') => void;
  onRequestCheckBalance: (bank: BankAccount) => void;
  onRequestCibil: () => void;
  onSelectTransaction: (tx: Transaction) => void;
}

export const MoneyScreen: React.FC<MoneyScreenProps> = ({
  banks,
  transactions,
  revealedBanks,
  theme,
  userProfile,
  onNavigateTab,
  onRequestCheckBalance,
  onRequestCibil,
  onSelectTransaction,
}) => {
  const [query, setQuery] = useState('');
  const [showAllHistory, setShowAllHistory] = useState(false);

  const isDark = theme === 'dark';

  const filtered = transactions.filter((tx) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      tx.payeeName.toLowerCase().includes(q) ||
      tx.upiId.toLowerCase().includes(q) ||
      tx.utr.includes(q)
    );
  });

  const shownTxs = showAllHistory ? filtered : filtered.slice(0, 6);

  return (
    <div
      className={`flex flex-col h-full ${
        isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
      }`}
    >
      <div className="flex-1 overflow-y-auto no-scrollbar">
        {/* Scenic Header matching Figma 116:1789 */}
        <div
          className={`px-5 pt-10 pb-5 ${
            isDark
              ? 'bg-gradient-to-b from-[#173A5E] to-[#131314]'
              : 'bg-gradient-to-b from-[#7BB3E0] via-[#A9D1F0] to-[#F4F9FD]'
          }`}
        >
          <h1 className="text-[26px] font-medium tracking-tight">Money</h1>
        </div>

        <div className="px-4 pt-3 pb-6 space-y-6">
          {/* Bank Accounts with interactive Check Balance */}
          <div className="space-y-3.5">
            {banks.map((b) => {
              const revealed = Boolean(revealedBanks[b.id]);
              return (
                <div key={b.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: b.accentColor }}
                    >
                      {b.shortName}
                    </div>
                    <div>
                      <p className="text-[14px] font-medium">
                        {b.bankName} ••••{b.accountLast4}
                      </p>
                      <p className="text-xs opacity-65">Savings account</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRequestCheckBalance(b)}
                    className={`text-xs font-semibold tabular-nums ${
                      revealed
                        ? 'text-[#146C2E] dark:text-emerald-400'
                        : isDark
                          ? 'text-[#A8C7FA]'
                          : 'text-[#0B57D0]'
                    }`}
                  >
                    {revealed ? formatINR(b.balance) : 'Check balance'}
                  </button>
                </div>
              );
            })}

            {/* CIBIL Row (PIN protected) */}
            <button
              type="button"
              onClick={onRequestCibil}
              className="w-full flex items-center justify-between pt-1 text-left"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    isDark ? 'bg-[#1E1F20] text-[#A8C7FA]' : 'bg-[#F0F4F9] text-[#0B57D0]'
                  }`}
                >
                  <Gauge className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[14px] font-medium">CIBIL score</p>
                  <p className="text-xs opacity-65">Tap & enter PIN to view report</p>
                </div>
              </div>
              <span className={`text-xs font-semibold ${isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'}`}>
                Check →
              </span>
            </button>
          </div>

          {/* Transaction History */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[17px] font-medium">Transaction history</h2>
              <button
                type="button"
                onClick={() => setShowAllHistory((v) => !v)}
                className={`text-xs font-medium flex items-center gap-0.5 ${
                  isDark ? 'text-[#A8C7FA]' : 'text-[#0B57D0]'
                }`}
              >
                {showAllHistory ? 'Show less' : 'See all'}{' '}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="relative mb-3">
              <Search className="w-4 h-4 opacity-50 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by name, UPI ID, or UTR"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={`w-full rounded-full pl-9 pr-4 py-2 text-xs border outline-none ${
                  isDark
                    ? 'bg-[#1E1F20] border-[#333537] text-[#E3E3E3] focus:border-[#A8C7FA]'
                    : 'bg-[#F8FAFD] border-[#E0E3E7] text-[#1F1F1F] focus:border-[#0B57D0]'
                }`}
              />
            </div>

            <div className="space-y-1">
              {shownTxs.length === 0 ? (
                <p className="text-xs opacity-60 text-center py-6">No matching transactions</p>
              ) : (
                shownTxs.map((tx) => {
                  const dateStr = new Date(tx.timestamp).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                  });
                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => onSelectTransaction(tx)}
                      className={`w-full py-2.5 px-2 -mx-2 rounded-xl flex items-center justify-between text-left transition ${
                        isDark ? 'hover:bg-[#1E1F20]' : 'hover:bg-[#F8FAFD]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-3">
                        <div className="w-10 h-10 rounded-full bg-[#0B57D0] text-white text-sm font-medium flex items-center justify-center shrink-0">
                          {tx.payeeName[0]?.toUpperCase() || 'U'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium truncate">{tx.payeeName}</p>
                          <p className="text-[11px] font-mono-code opacity-65 truncate">
                            {tx.upiId} • {dateStr}
                          </p>
                        </div>
                      </div>
                      <p className="text-[14px] font-medium tabular-nums shrink-0">
                        {formatINR(tx.amount, tx.amount % 1 !== 0)}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      <BottomNav active="money" theme={theme} userProfile={userProfile} onNavigate={onNavigateTab} />
    </div>
  );
};
