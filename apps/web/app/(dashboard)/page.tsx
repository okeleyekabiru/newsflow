'use client';

import { useState, useEffect, useCallback } from 'react';
import Topbar from '@/components/layout/Topbar';
import StatCard from '@/components/ui/StatCard';
import Panel from '@/components/ui/Panel';
import Badge from '@/components/ui/Badge';
import Link from 'next/link';
import CategoryIcon from '@/components/ui/CategoryIcon';
import { api, type OverviewStats, type FeedItem, type Account } from '@/lib/api';
import { relativeTime } from '@/lib/format';

/** Counts items per day for the last 7 days (oldest first). */
function lastSevenDays(items: FeedItem[]) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    return d;
  });
  return days.map((day) => {
    const next = new Date(day); next.setDate(day.getDate() + 1);
    const count = items.filter((it) => { const t = new Date(it.updatedAt); return t >= day && t < next; }).length;
    return { label: day.toLocaleDateString('en-GB', { weekday: 'short' }), count, isToday: next > new Date() };
  });
}

const PLAT_META: Record<string, { icon: string; style: string }> = {
  tiktok:    { icon: 'ti-brand-tiktok',    style: 'plat-tiktok' },
  twitter:   { icon: 'ti-brand-twitter',   style: 'plat-twitter' },
  instagram: { icon: 'ti-brand-instagram', style: 'plat-instagram' },
  youtube:   { icon: 'ti-brand-youtube',   style: 'plat-youtube' },
};

function fmtNum(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

export default function DashboardPage() {
  const [stats, setStats]       = useState<OverviewStats | null>(null);
  const [feed, setFeed]         = useState<FeedItem[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [feedTotal, setFeedTotal] = useState(0);
  const [loading, setLoading]   = useState(true);
  const [statsError, setStatsError] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setStatsError(false);
    Promise.all([
      api.getOverview().catch(() => { setStatsError(true); return null; }),
      api.getFeedPage({ perPage: 100 }).catch(() => null),
      api.getAccounts().catch(() => [] as Account[]),
    ]).then(([s, f, a]) => {
      setStats(s);
      setFeed(f?.items ?? []);
      setFeedTotal(f?.total ?? 0);
      setAccounts(a as Account[]);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const week = lastSevenDays(feed);
  const weekMax = Math.max(1, ...week.map((d) => d.count));
  const weekTotal = week.reduce((n, d) => n + d.count, 0);
  const preview = feed.slice(0, 5);

  return (
    <>
      <Topbar title="Dashboard" live>
        <button
          onClick={load}
          disabled={loading}
          className="btn-ghost flex items-center gap-[5px] px-[11px] py-[6px] rounded-btn border border-border text-text2 text-[12px] font-[500] disabled:opacity-50">
          <i className={`ti ti-refresh ${loading ? 'animate-spin' : ''} text-[12px]`} aria-hidden /> Refresh
        </button>
      </Topbar>

      <div className="flex-1 overflow-y-auto p-3 sm:p-[18px_20px] flex flex-col gap-[14px]">
        {statsError && (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-[13px] p-[10px] rounded-[8px] shrink-0"
            style={{ background: 'rgba(255,69,96,.1)', border: '1px solid rgba(255,69,96,.3)', color: 'var(--red)' }}>
            <i className="ti ti-alert-circle" aria-hidden /> <span className="flex-1">Couldn&apos;t load your stats.</span>
            <button onClick={load} className="px-3 py-[5px] rounded-btn border border-current text-[12px]">Retry</button>
          </div>
        )}

        {/* Stats row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-[10px] shrink-0">
          <StatCard
            label="Total posts"
            value={stats ? String(stats.totalPosts) : '—'}
            subHighlight={stats ? String(stats.totalPublished) : undefined}
            sub="published"
            color="var(--accent)"
          />
          <StatCard
            label="Total views"
            value={stats ? fmtNum(stats.totalViews) : '—'}
            subHighlight={stats ? fmtNum(stats.totalLikes) : undefined}
            sub="likes"
            color="var(--accent2)"
          />
          <StatCard
            label="Est. revenue"
            value={stats ? `$${(stats.totalRevenue ?? 0).toLocaleString()}` : '—'}
            sub="all time"
            color="var(--yellow)"
          />
          <StatCard
            label="Total shares"
            value={stats ? fmtNum(stats.totalShares) : '—'}
            sub="across all posts"
            color="var(--purple)"
          />
        </div>

        {/* Two-column body */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-[14px] items-start">
          <div className="flex flex-col gap-[14px] min-w-0">
            {/* Live feed preview */}
            <Panel
              title="Latest articles"
              icon="ti-rss"
              padding="none"
              action={
                <Link href="/feed" className="flex items-center gap-[5px] px-[10px] py-[5px] rounded-btn border border-border text-text2 hover:text-text text-[12px] font-[500]">
                  View all{feedTotal > 0 ? ` ${feedTotal}` : ''} <i className="ti ti-arrow-right" aria-hidden />
                </Link>
              }>
              {loading && (
                <div className="p-4 flex flex-col gap-3 animate-pulse" aria-label="Loading">
                  {[0, 1, 2].map((i) => <div key={i} className="h-[36px] rounded bg-bg3" />)}
                </div>
              )}
              {!loading && preview.length === 0 && (
                <div className="p-4 text-[13px] text-text2">
                  No articles yet. New articles from your sources appear here within a few minutes.{' '}
                  <Link href="/sources" className="text-accent hover:underline">Check your sources →</Link>
                </div>
              )}
              <ul className="divide-y divide-border">
                {!loading && preview.map((item) => (
                  <li key={item.id}>
                    <Link href={`/feed/${item.id}`}
                      className="flex gap-3 px-4 py-3 hover:bg-white/[0.025] transition-colors">
                      <CategoryIcon category={item.category} thumbnailUrl={item.thumbnailUrl} size="sm" />
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] font-[500] leading-[1.4] mb-[3px] truncate">{item.title}</div>
                        <div className="flex items-center gap-[6px] text-[12px] text-text3 flex-wrap">
                          <span className="text-text2">{item.sourceName ?? 'Manual'}</span><span aria-hidden>·</span>
                          <time dateTime={item.updatedAt}>{relativeTime(item.updatedAt)}</time>
                          {item.status?.toLowerCase() === 'published' && <Badge variant="auto" icon="ti-check">Published</Badge>}
                          {item.status?.toLowerCase() === 'draft' && <Badge variant="review" icon="ti-pencil">Draft</Badge>}
                        </div>
                      </div>
                      <i className="ti ti-chevron-right text-[12px] text-text3 self-center flex-shrink-0" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>

            {/* Recent write-ups */}
            <Panel title="Recent write-ups" icon="ti-pencil" action={
              <Link href="/writeup" className="flex items-center gap-[5px] px-[9px] py-[4px] rounded-btn border border-border text-text2 text-[11px] font-[500]">
                <i className="ti ti-plus" /> New article
              </Link>
            }>
              <div className="text-text3 text-[12px] font-mono py-1">
                <Link href="/writeup" className="text-accent hover:underline">Open write-up studio →</Link>
              </div>
            </Panel>
          </div>

          {/* Right column */}
          <div className="flex flex-col gap-[14px]">
            {/* Connected accounts */}
            <Panel title="Connected accounts" icon="ti-users">
              {loading && <div className="text-text3 text-[12px] font-mono py-2">Loading…</div>}
              <div className="flex flex-col divide-y divide-border -mt-[6px] -mb-[6px]">
                {accounts.map((a) => {
                  const meta = PLAT_META[a.platform] ?? { icon: 'ti-world', style: '' };
                  return (
                    <div key={a.id} className="flex items-center gap-[10px] py-[10px]">
                      <div className={`w-[30px] h-[30px] rounded-[7px] flex items-center justify-center flex-shrink-0 ${meta.style}`}>
                        <i className={`ti ${meta.icon} text-white text-[14px]`} />
                      </div>
                      <div className="flex-1">
                        <div className="font-display text-[16px] font-[700]">{a.followers}</div>
                        <div className="text-[11px] text-text3 font-mono">{a.handle}</div>
                        <div className="text-[11px] font-[600] text-accent font-mono">{a.estimatedRevenue}</div>
                      </div>
                      <span className="text-[11px] font-mono flex-shrink-0" style={{ color: a.active ? 'var(--accent)' : 'var(--text3)' }}>
                        {a.active ? 'Active' : 'Paused'}
                      </span>
                    </div>
                  );
                })}
                {!loading && accounts.length === 0 && (
                  <div className="text-text3 text-[11px] font-mono py-2">
                    <Link href="/accounts" className="text-accent hover:underline">Connect your first account →</Link>
                  </div>
                )}
              </div>
            </Panel>

            {/* Articles this week (real data from the feed) */}
            <Panel title="Articles this week" icon="ti-chart-bar"
              action={<span className="text-[12px] text-text3 font-mono">{loading ? '' : `${weekTotal} total`}</span>}>
              {!loading && weekTotal === 0 ? (
                <p className="text-[13px] text-text2">No new articles in the last 7 days.</p>
              ) : (
                <>
                  <div className="flex items-end gap-[4px] h-[64px]" role="img"
                    aria-label={`Articles per day: ${week.map((d) => `${d.label} ${d.count}`).join(', ')}`}>
                    {week.map((d) => (
                      <div key={d.label} className="flex-1 flex flex-col justify-end h-full" title={`${d.label}: ${d.count}`}>
                        <div
                          className="rounded-t-[3px]"
                          style={{
                            height: `${Math.max(d.count ? 6 : 2, (d.count / weekMax) * 100)}%`,
                            background: d.isToday ? 'rgba(0,136,255,.25)' : 'rgba(0,229,160,.3)',
                            borderTop: `2px solid ${d.isToday ? 'var(--accent2)' : 'var(--accent)'}`,
                          }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between mt-[4px] text-[11px] text-text3 font-mono">
                    {week.map((d) => (
                      <span key={d.label} className="flex-1 text-center" style={d.isToday ? { color: 'var(--accent2)' } : {}}>{d.label}</span>
                    ))}
                  </div>
                </>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}
