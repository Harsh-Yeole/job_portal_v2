import { cn } from '@/lib/utils';

interface UserAvatarProps {
  name: string;
  photoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function UserAvatar({
  name,
  photoUrl,
  size = 'md',
  className,
}: UserAvatarProps) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const sizeClass =
    size === 'sm'
      ? 'size-8 text-xs'
      : size === 'lg'
        ? 'size-20 text-xl'
        : 'size-9 text-xs';

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        className={cn(
          'rounded-full object-cover border border-border shrink-0',
          sizeClass,
          className
        )}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={cn(
        'flex items-center justify-center rounded-full bg-primary/10 font-semibold text-primary border border-primary/20 shrink-0',
        sizeClass,
        className
      )}
    >
      {initials || '?'}
    </div>
  );
}
