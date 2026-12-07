export interface ParsedUpiData {
  upiId: string; // pa
  payeeName: string; // pn
  amount?: string; // am
  currency: string; // cu
  note?: string; // tn
  transactionRef?: string; // tr
  merchantCode?: string; // mc
  pspLabel: string;
  isMerchant: boolean;
  rawPayload: string;
}

export interface BankAccount {
  id: string;
  bankName: string;
  shortName: string;
  accountLast4: string;
  ifsc: string;
  upiHandle: string;
  balance: number;
  accentColor: string;
  isPrimary?: boolean;
}

export interface Transaction {
  id: string;
  utr: string;
  googleTxId: string;
  payeeName: string;
  upiId: string;
  amount: number;
  note?: string;
  bankId: string;
  bankLabel: string;
  timestamp: string;
  status: 'SUCCESS' | 'FAILED';
  type: 'DEBIT' | 'CREDIT';
  pspLabel: string;
}

export interface QuickContact {
  id: string;
  name: string;
  upiId: string;
  phone: string;
  initials: string;
  color: string;
  pspLabel: string;
}

export interface UserProfile {
  isSignedIn: boolean;
  name: string;
  email: string;
  photoURL: string | null;
  upiLocal: string;
  upiId: string;
  upiNumber: string;
}

export type ThemeMode = 'light' | 'dark';

export type AppScreen =
  | 'home'
  | 'money'
  | 'you'
  | 'scan'
  | 'search'
  | 'pay-anyone'
  | 'bank-transfer'
  | 'mobile-recharge'
  | 'bills'
  | 'your-qr'
  | 'rewards'
  | 'chat'
  | 'pay'
  | 'pin'
  | 'transferring'
  | 'success'
  | 'receipt';
