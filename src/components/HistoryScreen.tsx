import React, { useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { Transaction } from '../types';
import { formatINR } from '../utils/upiParser';

interface HistoryScreenProps {
  transactions: Transaction[];
  onBack: () => void;
  onSelectTransaction: (tx: Transaction) => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  transactions,
  onBack,
  onSelectTransaction,
}) => {
  const [query, setQuery] = useState('');

  const filtered = transactions.filter((tx) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      tx.payeeName.toLowerCase().includes(q) ||
      tx.upiId.toLowerCase().includes(q) ||
      tx.utr.includes(q)
    );
  });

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
        <h1 className="text-sm font-bold text-slate-900">Transaction History</h1>
      </div>

      <div className="px-4 pt-3 pb-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, UPI ID, or UTR..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#5F259F]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-2 space-y-2.5">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-xs text-slate-400">
            No matching transactions found
          </div>
        ) : (
          filtered.map((tx) => {
            const dateStr = new Date(tx.timestamp).toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <button
                key={tx.id}
                onClick={() => onSelectTransaction(tx)}
                className="w-full bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-2xs flex items-center justify-between text-left hover:border-slate-300 transition"
              >
                <div className="min-w-0 pr-3">
                  <p className="text-xs font-bold text-slate-900 truncate">{tx.payeeName}</p>
                  <p className="text-[11px] font-mono-code text-slate-500 truncate mt-0.5">
                    {tx.upiId}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    {dateStr} • UTR {tx.utr}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                    -{formatINR(tx.amount)}
                  </p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                    Success
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
