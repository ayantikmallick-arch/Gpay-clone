import {
  buildUpiIntentUri,
  getHandleInfo,
  isValidUpiId as libIsValidUpiId,
  parseUpiIntentUri,
  validateUpiId,
} from 'upi-validator';
import { ParsedUpiData } from '../types';

export function getPspLabel(upiId: string): string {
  const res = validateUpiId(upiId.trim());
  if (!res.isValid || !res.handle) return 'UPI Verified';
  const info = getHandleInfo(res.handle);
  if (info?.provider && info?.bank && info.provider !== info.bank) {
    return `${info.provider} • ${info.bank}`;
  }
  if (info?.bank) return info.bank;
  if (info?.provider) return info.provider;
  return `UPI (${res.handle.toUpperCase()})`;
}

export function isValidUpiId(value: string): boolean {
  return libIsValidUpiId(value.trim());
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

  if (/^upi:\/\//i.test(trimmed)) {
    let pa = '';
    let rawPn = '';
    let amountVal: number | undefined;
    let cu = 'INR';
    let tn: string | undefined;
    let tr: string | undefined;
    let mc: string | undefined;

    try {
      const parsed = parseUpiIntentUri(trimmed);
      pa = (parsed.pa || '').trim();
      rawPn = (parsed.pn || '').replace(/\+/g, ' ').trim();
      amountVal = parsed.am && parsed.am > 0 ? parsed.am : undefined;
      cu = (parsed.cu || 'INR').toUpperCase();
      tn = parsed.tn ? parsed.tn.replace(/\+/g, ' ').trim() : undefined;
      tr = parsed.tr || undefined;
      mc = parsed.mc || undefined;
    } catch {
      // Many real UPI QRs (e.g. FamPay) omit optional/mandatory 'pn'; parse query params directly
      try {
        const queryIdx = trimmed.indexOf('?');
        if (queryIdx !== -1) {
          const params = new URLSearchParams(trimmed.slice(queryIdx + 1));
          pa = (params.get('pa') || '').trim();
          rawPn = (params.get('pn') || '').replace(/\+/g, ' ').trim();
          const amNum = Number(params.get('am'));
          amountVal = Number.isFinite(amNum) && amNum > 0 ? amNum : undefined;
          cu = (params.get('cu') || 'INR').toUpperCase();
          tn = params.get('tn')?.replace(/\+/g, ' ').trim() || undefined;
          tr = params.get('tr')?.trim() || undefined;
          mc = params.get('mc')?.trim() || undefined;
        }
      } catch {
        return null;
      }
    }

    if (!pa || !libIsValidUpiId(pa)) return null;

    const payeeName = rawPn || deriveNameFromUpiId(pa);

    return {
      upiId: pa,
      payeeName,
      amount: amountVal !== undefined ? String(amountVal) : undefined,
      currency: cu,
      note: tn,
      transactionRef: tr,
      merchantCode: mc,
      pspLabel: getPspLabel(pa),
      isMerchant: Boolean(mc && mc !== '0000') || Boolean(tr),
      rawPayload: trimmed,
    };
  }

  // Fallback: raw UPI ID directly encoded in QR
  if (libIsValidUpiId(trimmed)) {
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
  return buildUpiIntentUri({
    pa: params.upiId.trim(),
    pn: params.payeeName.trim() || deriveNameFromUpiId(params.upiId),
    am: params.amount && Number(params.amount) > 0 ? Number(params.amount) : undefined,
    cu: 'INR',
    tn: params.note?.trim() || undefined,
  });
}
