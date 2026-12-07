import React from 'react';
import { Home, IndianRupee } from 'lucide-react';
import { ThemeMode, UserProfile } from '../types';
import { UserAvatar } from './UserAvatar';

interface BottomNavProps {
  active: 'home' | 'money' | 'you';
  theme: ThemeMode;
  userProfile: UserProfile;
  onNavigate: (tab: 'home' | 'money' | 'you') => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  active,
  theme,
  userProfile,
  onNavigate,
}) => {
  const isDark = theme === 'dark';

  return (
    <nav
      aria-label="Primary navigation"
      className={`shrink-0 border-t px-4 py-2 flex items-center justify-around ${
        isDark
          ? 'bg-[#1E1F20] border-[#333537] text-[#C4C7C5]'
          : 'bg-[#F0F4F9] border-[#E0E3E7] text-[#444746]'
      }`}
    >
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="flex flex-col items-center gap-1 min-w-[72px] py-0.5"
      >
        <div
          className={`w-16 h-8 rounded-full flex items-center justify-center transition-colors ${
            active === 'home'
              ? isDark
                ? 'bg-[#004A77] text-[#C2E7FF]'
                : 'bg-[#C2E7FF] text-[#001D35]'
              : 'hover:bg-black/5'
          }`}
        >
          <Home className="w-5 h-5" />
        </div>
        <span
          className={`text-[11px] font-semibold ${
            active === 'home'
              ? isDark
                ? 'text-[#E3E3E3]'
                : 'text-[#1F1F1F]'
              : ''
          }`}
        >
          Home
        </span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('money')}
        className="flex flex-col items-center gap-1 min-w-[72px] py-0.5"
      >
        <div
          className={`w-16 h-8 rounded-full flex items-center justify-center transition-colors ${
            active === 'money'
              ? isDark
                ? 'bg-[#004A77] text-[#C2E7FF]'
                : 'bg-[#C2E7FF] text-[#001D35]'
              : 'hover:bg-black/5'
          }`}
        >
          <div className="w-5 h-5 rounded-full border-[1.75px] border-current flex items-center justify-center">
            <IndianRupee className="w-3 h-3" />
          </div>
        </div>
        <span
          className={`text-[11px] font-semibold ${
            active === 'money'
              ? isDark
                ? 'text-[#E3E3E3]'
                : 'text-[#1F1F1F]'
              : ''
          }`}
        >
          Money
        </span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('you')}
        className="flex flex-col items-center gap-1 min-w-[72px] py-0.5"
      >
        <div
          className={`w-16 h-8 rounded-full flex items-center justify-center transition-colors ${
            active === 'you'
              ? isDark
                ? 'bg-[#004A77] text-[#C2E7FF]'
                : 'bg-[#C2E7FF] text-[#001D35]'
              : 'hover:bg-black/5'
          }`}
        >
          <UserAvatar
            name={userProfile.name}
            photoURL={userProfile.photoURL}
            className="w-6 h-6"
            textClassName="text-[11px]"
          />
        </div>
        <span
          className={`text-[11px] font-semibold ${
            active === 'you'
              ? isDark
                ? 'text-[#E3E3E3]'
                : 'text-[#1F1F1F]'
              : ''
          }`}
        >
          You
        </span>
      </button>
    </nav>
  );
};

export const UpiBadge: React.FC<{ theme?: ThemeMode }> = ({ theme = 'light' }) => (
  <div className="flex flex-col items-center justify-center select-none">
    <span
      className={`text-[7px] font-bold tracking-widest uppercase ${
        theme === 'dark' ? 'text-[#9AA0A6]' : 'text-[#5F6368]'
      }`}
    >
      POWERED BY
    </span>
    <span
      className={`text-xs font-extrabold italic tracking-tight ${
        theme === 'dark' ? 'text-[#E3E3E3]' : 'text-[#3C4043]'
      }`}
    >
      UPI▸
    </span>
  </div>
);
