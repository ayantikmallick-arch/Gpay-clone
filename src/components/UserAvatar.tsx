import React, { useState } from 'react';

interface UserAvatarProps {
  name: string;
  photoURL: string | null;
  className?: string;
  textClassName?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  photoURL,
  className = 'w-9 h-9',
  textClassName = 'text-sm',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const initial = (name.trim()[0] || 'G').toUpperCase();

  if (photoURL && !imgFailed) {
    return (
      <img
        src={photoURL}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} rounded-full object-cover shrink-0 border border-black/10`}
      />
    );
  }

  return (
    <div
      className={`${className} rounded-full bg-[#0B57D0] text-white font-bold ${textClassName} flex items-center justify-center shrink-0`}
    >
      {initial}
    </div>
  );
};
