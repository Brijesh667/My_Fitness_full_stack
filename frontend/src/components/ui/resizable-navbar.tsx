"use client";

import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { Menu, X } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

export interface NavItem {
  name: string;
  link: string;
  dot?: boolean;
}

interface NavbarProps {
  children: React.ReactNode;
  className?: string;
}

interface NavBodyProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

interface NavItemsProps {
  items: NavItem[];
  activeLink?: string;
  className?: string;
  onItemClick?: (event: React.MouseEvent<HTMLAnchorElement>, item: NavItem) => void;
}

interface MobileNavProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

interface MobileNavHeaderProps {
  children: React.ReactNode;
  className?: string;
}

interface MobileNavMenuProps {
  children: React.ReactNode;
  className?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const Navbar = ({ children, className }: NavbarProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({
    target: ref,
    offset: ['start start', 'end start']
  });
  const [visible, setVisible] = useState(false);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setVisible(latest > 100);
  });

  return (
    <motion.div
      ref={ref}
      className={cn('fixed inset-x-0 top-0 z-50 w-full', className)}
    >
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(child as React.ReactElement<{ visible?: boolean }>, { visible })
          : child
      )}
    </motion.div>
  );
};

export const NavBody = ({ children, className, visible }: NavBodyProps) => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? 'blur(16px) saturate(140%)' : 'blur(0px)',
        boxShadow: visible
          ? '0 20px 50px -24px rgba(0, 0, 0, 0.9), 0 1px 0 rgba(255, 255, 255, 0.06) inset'
          : '0 0 0 rgba(0, 0, 0, 0)',
        width: visible ? '78%' : '100%',
        y: visible ? 12 : 0
      }}
      transition={{ type: 'spring', stiffness: 220, damping: 32 }}
      style={{ minWidth: '660px' }}
      className={cn(
        'relative z-[60] mx-auto hidden w-full flex-row items-center justify-between self-start rounded-full border border-transparent px-4 py-2.5 lg:flex',
        visible && 'border-white/10 bg-[#08080a]/85',
        className
      )}
    >
      {children}
    </motion.div>
  );
};

export const NavItems = ({ items, activeLink, className, onItemClick }: NavItemsProps) => {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <motion.nav
      aria-label="Primary"
      onMouseLeave={() => setHovered(null)}
      className={cn(
        'absolute inset-0 hidden flex-1 flex-row items-center justify-center gap-1 text-sm font-medium lg:flex',
        className
      )}
    >
      {items.map((item, idx) => {
        const active = activeLink === item.link;
        return (
          <a
            key={`link-${item.link}`}
            href={item.link}
            onMouseEnter={() => setHovered(idx)}
            onClick={(event) => onItemClick?.(event, item)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative rounded-full px-4 py-2 text-white/60 transition-colors duration-200 hover:text-white',
              active && 'text-white'
            )}
          >
            {hovered === idx && (
              <motion.div
                layoutId="nav-hover"
                className="absolute inset-0 h-full w-full rounded-full bg-white/[0.07]"
              />
            )}
            {active && hovered !== idx ? (
              <span
                aria-hidden="true"
                className="absolute inset-x-4 -bottom-0.5 h-px bg-[#e11d2e]"
              />
            ) : null}
            <span className="relative z-20 inline-flex items-center gap-1.5">
              {item.name}
              {item.dot ? (
                <span className="size-1.5 rounded-full bg-[#e11d2e]" aria-hidden="true" />
              ) : null}
            </span>
          </a>
        );
      })}
    </motion.nav>
  );
};

export const MobileNav = ({ children, className, visible }: MobileNavProps) => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? 'blur(16px)' : 'blur(0px)',
        boxShadow: visible ? '0 18px 40px -24px rgba(0, 0, 0, 0.9)' : '0 0 0 rgba(0, 0, 0, 0)',
        width: visible ? '94%' : '100%',
        paddingRight: visible ? '10px' : '0px',
        paddingLeft: visible ? '10px' : '0px',
        borderRadius: visible ? '999px' : '0px',
        y: visible ? 10 : 0
      }}
      transition={{ type: 'spring', stiffness: 220, damping: 32 }}
      className={cn(
        'relative z-50 mx-auto flex w-full max-w-[calc(100vw-1.5rem)] flex-col items-center justify-between border border-transparent bg-transparent py-2.5 lg:hidden',
        visible && 'border-white/10 bg-[#08080a]/90',
        className
      )}
    >
      {children}
    </motion.div>
  );
};

export const MobileNavHeader = ({ children, className }: MobileNavHeaderProps) => {
  return (
    <div className={cn('relative z-50 flex w-full flex-row items-center justify-between', className)}>
      {children}
    </div>
  );
};

export const MobileNavMenu = ({
  children,
  className,
  isOpen,
  onClose
}: MobileNavMenuProps) => {
  if (!isOpen) return null;

  return (
    <>
      {createPortal(
        <button
          type="button"
          aria-label="Dismiss navigation menu"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px] lg:hidden"
        />,
        document.body
      )}
      <div
        className={cn(
          'absolute inset-x-0 top-[3.75rem] z-50 flex w-full animate-fade-up flex-col items-stretch gap-1 rounded-2xl border border-white/10 bg-[#0b0b0e] p-3 shadow-[0_28px_60px_-30px_rgba(0,0,0,1)] backdrop-blur-xl',
          className
        )}
      >
        {children}
      </div>
    </>
  );
};

export const MobileNavToggle = ({
  isOpen,
  onClick
}: {
  isOpen: boolean;
  onClick: () => void;
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
      aria-expanded={isOpen}
      className="relative z-20 grid size-10 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-white transition-colors hover:border-white/30 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e11d2e]"
    >
      {isOpen ? <X className="size-5" /> : <Menu className="size-5" />}
    </button>
  );
};

export const NavbarButton = ({
  href,
  as: Tag = 'a',
  children,
  className,
  variant = 'primary',
  ...props
}: {
  href?: string;
  as?: React.ElementType;
  children: React.ReactNode;
  className?: string;
  variant?: 'primary' | 'secondary' | 'dark' | 'gradient';
} & (
  | React.ComponentPropsWithoutRef<'a'>
  | React.ComponentPropsWithoutRef<'button'>
)) => {
  const baseStyles =
    'relative inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-[transform,background-color,color,box-shadow] duration-200 hover:-translate-y-0.5 active:translate-y-0';

  const variantStyles = {
    primary:
      'bg-[#e11d2e] text-white shadow-[0_14px_30px_-12px_rgba(225,29,46,0.8)] hover:bg-[#f12a3d]',
    secondary: 'bg-transparent text-white/70 hover:text-white',
    dark: 'bg-white/10 text-white hover:bg-white/15',
    gradient: 'bg-gradient-to-b from-[#f12a3d] to-[#b51222] text-white'
  };

  return (
    <Tag
      href={href || undefined}
      className={cn(baseStyles, variantStyles[variant], className)}
      {...props}
    >
      {children}
    </Tag>
  );
};
