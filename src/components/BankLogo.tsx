import React from 'react';

interface BankLogoProps {
  shortName: string;
  className?: string;
}

export const BankLogo: React.FC<BankLogoProps> = ({ shortName, className = 'w-10 h-10' }) => {
  const key = shortName.toUpperCase();

  if (key === 'HDFC') {
    return (
      <div
        className={`${className} rounded-full bg-white border border-black/10 flex items-center justify-center shrink-0 overflow-hidden p-1.5`}
        aria-label="HDFC Bank"
      >
        <svg viewBox="0 0 32 32" className="w-full h-full" aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="2" fill="#ED1C24" />
          <rect x="7" y="7" width="18" height="18" fill="#FFFFFF" />
          <rect x="14.5" y="2" width="3" height="28" fill="#FFFFFF" />
          <rect x="2" y="14.5" width="28" height="3" fill="#FFFFFF" />
          <rect x="10.5" y="10.5" width="11" height="11" fill="#004C8F" />
        </svg>
      </div>
    );
  }

  if (key === 'AXIS') {
    return (
      <div
        className={`${className} rounded-full bg-white border border-black/10 flex items-center justify-center shrink-0 overflow-hidden p-1.5`}
        aria-label="Axis Bank"
      >
        <svg viewBox="0 0 32 32" className="w-full h-full" aria-hidden="true">
          <path d="M16 4L4 27h6.6l5.4-10.6L21.4 27H28L16 4z" fill="#97144D" />
          <path d="M16 16.4L12.6 23h6.8L16 16.4z" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }

  // ICICI Bank official orange/maroon stylized 'i' mark
  return (
    <div
      className={`${className} rounded-full bg-white border border-black/10 flex items-center justify-center shrink-0 overflow-hidden p-1.5`}
      aria-label="ICICI Bank"
    >
      <svg viewBox="0 0 32 32" className="w-full h-full" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="#F37E20" />
        <circle cx="17.2" cy="9.2" r="2.2" fill="#FFFFFF" />
        <path
          d="M14.5 13.5c1.8-0.6 4.1 0.2 3.6 2.5l-1.5 6.8c-0.3 1.2 0.5 1.8 1.6 1.4l-0.4 1.9c-2.2 0.8-4.5-0.2-3.9-2.8l1.4-6.4c0.2-0.9-0.3-1.4-1.3-1.2l0.5-2.2z"
          fill="#FFFFFF"
        />
        <path d="M5 24c4-3.2 13-3.2 22 0-4.5 3.5-17.5 3.5-22 0z" fill="#B02A30" opacity="0.9" />
      </svg>
    </div>
  );
};
