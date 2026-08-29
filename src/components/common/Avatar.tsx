import React from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  isBot?: boolean;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  isOnline,
  isBot,
  className = '',
}) => {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-14 h-14 text-base',
    xl: 'w-20 h-20 text-xl',
  };

  const getInitials = (n: string) => {
    return n
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <div className={`relative inline-flex items-center justify-center flex-shrink-0 ${className}`}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={`${sizeClasses[size]} rounded-full object-cover shadow-sm bg-neutral-200 dark:bg-neutral-800 ring-1 ring-black/5 dark:ring-white/10`}
          referrerPolicy="no-referrer"
          onError={(e) => {
            // fallback to initials if image fails
            (e.currentTarget as HTMLElement).style.display = 'none';
          }}
        />
      ) : (
        <div
          className={`${sizeClasses[size]} rounded-full bg-emerald-600 text-white font-semibold flex items-center justify-center shadow-sm`}
        >
          {getInitials(name)}
        </div>
      )}

      {isBot && (
        <span
          className="absolute -top-1 -right-1 bg-gradient-to-tr from-amber-400 to-emerald-400 text-neutral-950 p-1 rounded-full text-[10px] shadow-sm flex items-center justify-center ring-2 ring-white dark:ring-neutral-900"
          title="Gemini AI Assistant"
        >
          ✨
        </span>
      )}

      {isOnline && !isBot && (
        <span
          className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-neutral-900 shadow-sm"
          title="Online"
        />
      )}
    </div>
  );
};
