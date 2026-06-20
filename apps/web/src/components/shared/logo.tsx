'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';

interface LogoProps {
  variant?: 'default' | 'white' | 'dark' | 'icon-only';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  href?: string;
  showTM?: boolean;
}

const sizes = {
  sm: { height: 'h-8', imageWidth: 'w-28', iconBox: 'h-10 w-10', iconImageWidth: 'w-[104px]' },
  md: { height: 'h-10', imageWidth: 'w-36', iconBox: 'h-11 w-11', iconImageWidth: 'w-[120px]' },
  lg: { height: 'h-12', imageWidth: 'w-44', iconBox: 'h-14 w-14', iconImageWidth: 'w-[144px]' },
  xl: { height: 'h-14', imageWidth: 'w-52', iconBox: 'h-16 w-16', iconImageWidth: 'w-[168px]' },
};

export function InterviewaxisLogo({
  variant = 'default',
  size = 'md',
  className,
  href = '/',
  showTM = true,
}: LogoProps) {
  const { height, imageWidth, iconBox, iconImageWidth } = sizes[size];
  const whiteCard = variant === 'white';

  const content = variant === 'icon-only' ? (
    <div
      className={cn(
        'flex items-center justify-center overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80',
        iconBox,
        className,
      )}
    >
      <img
        src="/ia-logo.png"
        alt="Interview Axis"
        className={cn(iconImageWidth, 'max-w-none object-contain object-left')}
      />
    </div>
  ) : (
    <div
      className={cn(
        'flex items-center select-none',
        whiteCard && 'rounded-2xl bg-white px-3 py-2 shadow-sm ring-1 ring-slate-200/80',
        className,
      )}
    >
      <img
        src="/ia-logo.png"
        alt="Interview Axis"
        className={cn(imageWidth, height, 'object-contain shrink-0')}
      />
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="focus-visible:ring-0 focus-visible:outline-none">
        {content}
      </Link>
    );
  }

  return content;
}

export { InterviewaxisLogo as Logo };
export default InterviewaxisLogo;
