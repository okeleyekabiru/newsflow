'use client';

import { ReactNode } from 'react';
import { useNav } from './NavContext';

interface TopbarProps {
  title: string;
  children?: ReactNode; // action buttons / controls
  live?: boolean;       // show pulsing live dot
}

export default function Topbar({ title, children, live }: TopbarProps) {
  const { setOpen } = useNav();
  return (
    <header className="flex flex-wrap items-center gap-2 px-4 lg:px-5 py-[10px] flex-shrink-0 bg-bg2 border-b border-border">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
        className="lg:hidden -ml-1 w-9 h-9 flex items-center justify-center rounded-btn text-text2 hover:text-text hover:bg-white/5"
      >
        <i className="ti ti-menu-2 text-[18px]" aria-hidden />
      </button>
      {live && <span className="status-dot" aria-hidden />}
      <h1 className="font-display text-[15px] font-[800] flex-1 min-w-0 truncate">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-[6px]">{children}</div>}
    </header>
  );
}
