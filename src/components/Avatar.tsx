import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, ShieldCheck } from 'lucide-react';
import type { UserProfile } from '../types/teebox';

interface AvatarProps {
  user?: Pick<
    UserProfile,
    'name' | 'avatarInitials' | 'avatarBg' | 'avatarImage' | 'verifiedCoach' | 'role'
  >;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showRoleBadge?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  user,
  size = 'md',
  showRoleBadge = false,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [user?.avatarImage]);

  const bg = user?.avatarBg ?? '#164234';
  const initials = user?.avatarInitials ?? 'TB';
  const showPhoto = Boolean(user?.avatarImage && !imgError);

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`${SIZE_MAP[size]} flex items-center justify-center overflow-hidden rounded-full font-bold tracking-tight text-white shadow-xs ring-2 ring-white`}
        style={{ backgroundColor: bg }}
        aria-label={user?.name ?? 'Golfer'}
      >
        {showPhoto ? (
          <img
            src={user?.avatarImage}
            alt={user?.name ?? 'Golfer'}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          initials
        )}
      </div>
      {showRoleBadge && user?.verifiedCoach && (
        <span
          title="Verified Coach Pro"
          className="absolute -right-0.5 -bottom-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#D4A359] text-white ring-2 ring-white"
        >
          <Award className="h-2.5 w-2.5" />
        </span>
      )}
      {showRoleBadge && !user?.verifiedCoach && user?.role === 'club_manager' && (
        <span
          title="Verified Club Hub Manager"
          className="absolute -right-0.5 -bottom-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#164234] text-[#D4A359] ring-2 ring-white"
        >
          <ShieldCheck className="h-2.5 w-2.5" />
        </span>
      )}
    </div>
  );
};

export const RoleBadge: React.FC<{ user: UserProfile; compact?: boolean }> = ({ user, compact }) => {
  if (user.verifiedCoach) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF6EC] px-2 py-0.5 text-[11px] font-semibold text-[#9C6D27] ring-1 ring-[#D4A359]/40">
        <Award className="h-3 w-3 text-[#D4A359]" />
        {compact ? 'Coach Pro' : 'Verified Coach Pro'}
      </span>
    );
  }
  if (user.role === 'club_manager') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF4F1] px-2 py-0.5 text-[11px] font-semibold text-[#164234] ring-1 ring-[#164234]/20">
        <ShieldCheck className="h-3 w-3 text-[#D4A359]" />
        {compact ? 'Club Hub' : 'Club Hub Manager'}
      </span>
    );
  }
  if (user.verifiedMember) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF4F1] px-2 py-0.5 text-[11px] font-medium text-[#164234]">
        <CheckCircle2 className="h-3 w-3 text-[#164234]" />
        {compact ? 'Verified' : 'Verified Member'}
      </span>
    );
  }
  return null;
};
