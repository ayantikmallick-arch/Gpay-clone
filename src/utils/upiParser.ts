import { ParsedUpiData } from '../types';

const HANDLE_MAP: Record<string, string> = {
  ybl: 'PhonePe • Yes Bank',
  ibl: 'PhonePe • IndusInd Bank',
  axl: 'PhonePe • Axis Bank',
  okaxis: 'Google Pay • Axis Bank',
  okicici: 'Google Pay • ICICI Bank',
  okhdfcbank: 'Google Pay • HDFC Bank',
  oksbi: 'Google Pay • SBI',
  paytm: 'Paytm Payments',
  ptyes: 'Paytm • Yes Bank',
  ptaxis: 'Paytm • Axis Bank',
  pthdfc: 'Paytm • HDFC Bank',
  ptsbi: 'Paytm • SBI',
  upi: 'BHIM UPI',
  apl: 'Amazon Pay • Axis',
  rapl: 'Amazon Pay • RBL',
  icici: 'iMobile • ICICI Bank',
  hdfcbank: 'HDFC Bank UPI',
  sbi: 'YONO • SBI',
  axisbank: 'Axis Bank UPI',
  kotak: 'Kotak Mahindra Bank',
  indus: 'IndusInd Bank',
  freecharge: 'Freecharge • Axis',
  ikwik: 'MobiKwik UPI',
  jupiteraxis: 'Jupiter • Axis Bank',
  slice: 'Slice UPI',
  fam: 'FamPay • IDFC',
  naviaxis: 'Navi • Axis Bank',
};

export function getPspLabel(upiId: string): string {
  const parts = upiId.trim().toLowerCase().split('@');
  if (parts.length !== 2) return 'UPI Verified';
  const handle = parts[1];
  return HANDLE_MAP[handle] || `UPI (${handle.toUpperCase()})`;
}

export function isValidUpiId(value: string): boolean {
  return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9.-]{2,64}$/.test(value.trim());
}

export function deriveNameFromUpiId(upiId: string): string {
  const local = upiId.split('@')[0] || 'Merchant';
  if (/^\d{10}$/.test(local)) {
    return `User ••${local.slice(-4)}`;
  }
  return local
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

export function parseUpiQrPayload(raw: string): ParsedUpiData | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Handle standard upi://pay?... or upi://mandate?...
  if (/^upi:\/\//i.test(trimmed)) {
    const queryIndex = trimmed.indexOf('?');
    if (queryIndex === -1) return null;
    const queryString = trimmed.slice(queryIndex + 1);
    const params = new URLSearchParams(queryString);

    const pa = (params.get('pa') || '').trim();
    if (!pa || !isValidUpiId(pa)) return null;

    const rawPn = (params.get('pn') || '').replace(/\+/g, ' ').trim();
    const payeeName = rawPn || deriveNameFromUpiId(pa);
    const am = (params.get('am') || '').trim();
    const cu = (params.get('cu') || 'INR').trim().toUpperCase();
    const tn = (params.get('tn') || '').replace(/\+/g, ' ').trim();
    const tr = (params.get('tr') || '').trim();
    const mc = (params.get('mc') || '').trim();

    return {
      upiId: pa,
      payeeName,
      amount: am && !isNaN(Number(am)) && Number(am) > 0 ? am : undefined,
      currency: cu || 'INR',
      note: tn || undefined,
      transactionRef: tr || undefined,
      merchantCode: mc || undefined,
      pspLabel: getPspLabel(pa),
      isMerchant: Boolean(mc && mc !== '0000') || Boolean(tr),
      rawPayload: trimmed,
    };
  }

  // Fallback: raw UPI ID directly encoded in QR
  if (isValidUpiId(trimmed)) {
    return {
      upiId: trimmed,
      payeeName: deriveNameFromUpiId(trimmed),
      currency: 'INR',
      pspLabel: getPspLabel(trimmed),
      isMerchant: false,
      rawPayload: trimmed,
    };
  }

  return null;
}

export function formatINR(amount: number, showDecimals = true): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function generateUtr(): string {
  const prefix = '4342';
  let rest = '';
  for (let i = 0; i < 8; i++) {
    rest += Math.floor(Math.random() * 10).toString();
  }
  return prefix + rest;
}

export function buildUpiUri(params: {
  upiId: string;
  payeeName: string;
  amount?: string;
  note?: string;
}): string {
  const search = new URLSearchParams();
  search.set('pa', params.upiId.trim());
  search.set('pn', params.payeeName.trim() || deriveNameFromUpiId(params.upiId));
  if (params.amount && Number(params.amount) > 0) {
    search.set('am', Number(params.amount).toFixed(2));
  }
  search.set('cu', 'INR');
  if (params.note?.trim()) {
    search.set('tn', params.note.trim());
  }
  return `upi://pay?${search.toString()}`;
}
