'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, apiFetch, getCurrentUser, type CurrentUser, type FeedPage } from '@/lib/api';
import { useNav } from './NavContext';

interface NavItem {
  href: string;
  icon: string;
  label: string;
  badge?: { text: string; color?: 'green' | 'red' | 'purple' };
}

const NAV: { section: string; items: NavItem[] }[] = [
  {
    section: 'Automation',
    items: [
      { href: '/',          icon: 'ti-dashboard',       label: 'Dashboard' },
      { href: '/feed',      icon: 'ti-rss',             label: 'Live feed' },
      { href: '/sources',   icon: 'ti-broadcast',       label: 'Feed sources' },
      { href: '/review',    icon: 'ti-shield-check',    label: 'Review queue' },
      { href: '/scheduler', icon: 'ti-calendar-event',  label: 'Scheduler' },
    ],
  },
  {
    section: 'Content',
    items: [
      { href: '/writeup',  icon: 'ti-pencil',          label: 'Write-up studio' },
      { href: '/video',    icon: 'ti-player-play',     label: 'Video engine',  badge: { text: 'AI', color: 'purple' } },
    ],
  },
  {
    section: 'Distribution',
    items: [
      { href: '/accounts',  icon: 'ti-users',           label: 'Accounts' },
      { href: '/analytics', icon: 'ti-chart-bar',       label: 'Analytics' },
      { href: '/monetize',  icon: 'ti-currency-dollar', label: 'Monetisation' },
    ],
  },
  {
    section: 'System',
    items: [
      { href: '/settings',  icon: 'ti-settings',        label: 'Settings' },
      { href: '/profile',   icon: 'ti-user-circle',     label: 'Profile' },
    ],
  },
];

// Dark text on bright fills keeps small badge text readable (WCAG AA).
const BADGE_COLORS: Record<string, string> = {
  green:  'bg-accent text-black',
  red:    'bg-red text-black',
  purple: 'bg-purple text-black',
};

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?';
}

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

export default function Sidebar() {
  const pathname  = usePathname();
  const router    = useRouter();
  const { open, setOpen } = useNav();
  const [loggingOut, setLoggingOut] = useState(false);
  const [feedCount,   setFeedCount]   = useState<number | null>(null);
  const [reviewCount, setReviewCount] = useState<number | null>(null);
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => { setUser(getCurrentUser()); }, []);

  useEffect(() => {
    // Fetch feed total with perPage=1 to keep payload minimal
    apiFetch<FeedPage>('/api/feed?perPage=1')
      .then((p) => setFeedCount(p.total))
      .catch(() => {});

    api.getFlags()
      .then((flags) => setReviewCount(flags.length))
      .catch(() => {});
  }, [pathname]); // re-fetch whenever the user navigates

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const refresh = localStorage.getItem('refresh_token');
      if (refresh) await api.logout(refresh).catch(() => {});
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      router.replace('/login');
    }
  }

  return (
    <>
      {/* Backdrop for the mobile drawer */}
      <div
        className={`fixed inset-0 z-40 bg-black/60 lg:hidden transition-opacity ${open ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setOpen(false)}
        aria-hidden
      />
      <aside
        aria-label="Main navigation"
        className={`fixed inset-y-0 left-0 z-50 w-[240px] lg:static lg:z-auto lg:w-[210px] lg:min-w-[210px]
          flex flex-col bg-bg2 border-r border-border transition-transform duration-200
          ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        {/* Logo */}
        <div className="flex items-start justify-between px-[18px] py-[16px] pb-[14px] border-b border-border">
          <div>
            <div className="font-display text-[17px] font-[800] tracking-[-0.5px]">
              News<span className="text-accent">Flow</span>
            </div>
            <div className="font-mono text-[11px] text-text3 tracking-[2px] uppercase mt-[2px]">
              Media Automation
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden w-8 h-8 -mr-2 flex items-center justify-center rounded-btn text-text2 hover:text-text hover:bg-white/5"
          >
            <i className="ti ti-x text-[16px]" aria-hidden />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-[10px] overflow-y-auto">
          {NAV.map(({ section, items }) => (
            <div key={section}>
              <div className="font-mono text-[11px] text-text3 tracking-[2px] uppercase px-4 pt-[6px] pb-[3px] mt-[6px]">
                {section}
              </div>
              {items.map(({ href, icon, label, badge }) => {
                const active = isActive(pathname, href);
                const count = href === '/feed' ? feedCount : href === '/review' ? reviewCount : null;
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-[9px] px-[18px] py-[9px] text-[13px] relative transition-colors duration-[120ms] ${
                      active ? 'text-accent' : 'text-text2 hover:text-text hover:bg-white/[0.03]'
                    }`}
                    style={active ? { background: 'rgba(0,229,160,0.07)' } : {}}
                  >
                    {active && <span className="nav-active-bar" />}
                    <i className={`ti ${icon} w-[15px] text-center text-[15px]`} aria-hidden />
                    <span className="flex-1">{label}</span>
                    {count !== null && (
                      <span className={`font-mono text-[11px] px-[6px] py-[1px] rounded-[10px] font-[600] ${
                        count > 0
                          ? href === '/review' ? 'bg-red text-black' : 'bg-accent text-black'
                          : 'text-text3 border border-border'
                      }`}>
                        {count}
                      </span>
                    )}
                    {badge && (
                      <span className={`font-mono text-[11px] px-[6px] py-[1px] rounded-[10px] font-[600] ${BADGE_COLORS[badge.color ?? 'green']}`}>
                        {badge.text}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Account pill */}
        <div className="p-3 border-t border-border">
          <div className="flex items-center gap-[9px] rounded-[9px] p-[9px] pr-[8px] bg-bg3 border border-border">
            <div
              className="w-[28px] h-[28px] rounded-[7px] flex items-center justify-center text-[11px] font-[700] text-black font-mono flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))' }}
              aria-hidden
            >
              {initials(user?.name || user?.email || '')}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[12px] font-[500] truncate">{user?.name || user?.email || 'Signed in'}</div>
              {user?.plan && <div className="text-[11px] text-accent font-mono capitalize">{user.plan} plan</div>}
            </div>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Log out"
              title="Log out"
              className="flex items-center justify-center w-[32px] h-[32px] rounded-[6px] text-text3 hover:text-red hover:bg-white/5 transition-colors flex-shrink-0 disabled:opacity-50"
            >
              <i className={`ti ${loggingOut ? 'ti-loader-2 animate-spin' : 'ti-logout'} text-[15px]`} aria-hidden />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
