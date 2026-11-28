import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

const BRAND_RED = '#e11d2e';

function FitZoneMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 128 58"
      className={cn('shrink-0', className)}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g fill={BRAND_RED}>
        <rect x="1" y="15" width="7" height="28" rx="3.5" />
        <rect x="10" y="8" width="10" height="42" rx="4" />
        <rect x="108" y="8" width="10" height="42" rx="4" />
        <rect x="120" y="15" width="7" height="28" rx="3.5" />
        <rect x="20" y="26" width="15" height="6" rx="3" />
        <rect x="93" y="26" width="15" height="6" rx="3" />
      </g>
      <path
        d="M34 29h9l6-17 8 34 7-28 4 11h25"
        stroke={BRAND_RED}
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ to = '/', className }: { to?: string; className?: string }) {
  return (
    <Link
      to={to}
      className={cn('inline-flex items-center gap-2.5 rounded-lg', className)}
      aria-label="FitZone home"
    >
      <FitZoneMark className="h-7 w-auto drop-shadow-[0_0_10px_rgba(225,29,46,0.35)]" />
      <span className="font-display text-[1.7rem] font-extrabold italic leading-none tracking-tight">
        Fit<span className="text-[#e11d2e]">Zone</span>
      </span>
    </Link>
  );
}

export function FitZoneLogo({ to = '/', className }: { to?: string; className?: string }) {
  return (
    <Link
      to={to}
      className={cn('group inline-flex w-fit flex-col items-center', className)}
      aria-label="FitZone home"
    >
      <FitZoneMark className="h-9 w-auto drop-shadow-[0_0_14px_rgba(225,29,46,0.4)] transition-transform duration-200 group-hover:scale-[1.03] sm:h-10" />
      <span className="mt-1.5 pr-1 font-display text-[2.5rem] font-extrabold italic leading-[0.8] tracking-tight text-[#f7f2e8] sm:text-[2.85rem]">
        Fit<span className="text-[#e11d2e]">Zone</span>
      </span>
      <span className="mt-1.5 text-[9px] font-medium tracking-[0.17em] text-white/55 sm:text-[10px]">
        Train&nbsp;&nbsp;•&nbsp;&nbsp;Transform&nbsp;&nbsp;•&nbsp;&nbsp;Thrive
      </span>
    </Link>
  );
}
