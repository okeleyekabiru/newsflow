'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import Topbar from '@/components/layout/Topbar';
import Panel from '@/components/ui/Panel';
import Badge from '@/components/ui/Badge';
import CategoryIcon from '@/components/ui/CategoryIcon';
import { api, ARTICLE_CATEGORIES, type FeedItem } from '@/lib/api';
import { relativeTime, categoryLabel, categoryMeta, tint } from '@/lib/format';

const PER_PAGE = 25;

const STATUSES = [
  { value: '',          label: 'All' },
  { value: 'Draft',     label: 'Drafts' },
  { value: 'Published', label: 'Published' },
] as const;

function StatusBadge({ status }: { status: string }) {
  const s = status?.toLowerCase();
  if (s === 'draft')     return <Badge variant="review" icon="ti-pencil">Draft</Badge>;
  if (s === 'published') return <Badge variant="auto" icon="ti-check">Published</Badge>;
  if (s === 'archived')  return <Badge variant="blocked" icon="ti-archive">Archived</Badge>;
  return null;
}

function SkeletonRow() {
  return (
    <div className="flex gap-3 px-4 py-3 animate-pulse" aria-hidden>
      <div className="w-[64px] h-[44px] rounded-[7px] bg-bg3 flex-shrink-0" />
      <div className="flex-1 flex flex-col gap-2 pt-1">
        <div className="h-[12px] rounded bg-bg3 w-3/4" />
        <div className="h-[10px] rounded bg-bg3 w-1/3" />
      </div>
    </div>
  );
}

export default function FeedPage() {
  const [items, setItems]         = useState<FeedItem[]>([]);
  const [total, setTotal]         = useState(0);
  const [hidden, setHidden]       = useState(0);
  const [page, setPage]           = useState(1);
  const [loading, setLoading]     = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError]         = useState('');
  const [category, setCategory]   = useState<string>('');
  const [status, setStatus]       = useState<string>('');
  const [posting, setPosting]     = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState<string | null>(null);
  const [reviewCount, setReviewCount] = useState(0);
  const [toast, setToast]         = useState<{ msg: string; kind: 'ok' | 'err' } | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async (opts: { reset: boolean; page: number }) => {
    const id = ++requestId.current;
    if (opts.reset) { setLoading(true); setError(''); } else { setLoadingMore(true); }
    try {
      const res = await api.getFeedPage({ category, status, page: opts.page, perPage: PER_PAGE });
      if (id !== requestId.current) return; // a newer filter change won
      setItems((prev) => (opts.reset ? res.items : [...prev, ...res.items]));
      setTotal(res.total);
      setHidden(res.hiddenCount ?? 0);
      setPage(opts.page);
    } catch (e) {
      if (id !== requestId.current) return;
      setError(e instanceof Error ? e.message : 'Could not load the feed.');
    } finally {
      if (id === requestId.current) { setLoading(false); setLoadingMore(false); }
    }
  }, [category, status]);

  useEffect(() => { load({ reset: true, page: 1 }); }, [load]);

  useEffect(() => {
    api.getFlags().then((f) => setReviewCount(f.length)).catch(() => {});
  }, []);

  function showToast(msg: string, kind: 'ok' | 'err' = 'ok') {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 3500);
  }

  async function postDraft(id: string) {
    setConfirming(null);
    setPosting((prev) => new Set(prev).add(id));
    try {
      await api.publishArticle(id, []);
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status: 'Published' } : i)));
      showToast('Article published.');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Post failed', 'err');
    } finally {
      setPosting((prev) => { const n = new Set(prev); n.delete(id); return n; });
    }
  }

  const filtered = !!category || !!status;
  const hasMore = items.length < total;

  return (
    <>
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 px-4 py-[10px] rounded-[8px] text-[13px] font-[500] bg-bg3 border text-text"
          style={{ borderColor: toast.kind === 'err' ? 'var(--red)' : 'var(--border)' }}
        >
          {toast.msg}
        </div>
      )}

      <Topbar title="Live news feed" live>
        <button
          onClick={() => load({ reset: true, page: 1 })}
          disabled={loading}
          className="flex items-center gap-[5px] px-[11px] py-[6px] rounded-btn border border-border text-text2 hover:text-text text-[12px] disabled:opacity-50"
        >
          <i className={`ti ti-refresh ${loading ? 'animate-spin' : ''}`} aria-hidden /> Refresh
        </button>
      </Topbar>

      <div className="flex-1 overflow-y-auto p-3 sm:p-[18px_20px] flex flex-col gap-[14px]">
        {reviewCount > 0 && (
          <div className="flex flex-wrap gap-x-[10px] gap-y-1 items-center p-[10px_14px] rounded-[9px] text-[12px] text-text2 shrink-0"
            style={{ background: 'rgba(255,183,0,.06)', border: '1px solid rgba(255,183,0,.2)' }}>
            <i className="ti ti-alert-triangle text-yellow text-[15px] flex-shrink-0" aria-hidden />
            {reviewCount} {reviewCount === 1 ? 'article needs' : 'articles need'} manual review before posting.
            <Link href="/review" className="text-yellow hover:underline">Open review queue →</Link>
          </div>
        )}

        <Panel padding="none">
          {/* Filters */}
          <div className="flex flex-col gap-[10px] p-4 border-b border-border">
            <div className="flex flex-wrap items-center gap-2 justify-between">
              <div role="radiogroup" aria-label="Status" className="inline-flex rounded-btn border border-border p-[2px] bg-bg2">
                {STATUSES.map((s) => (
                  <button
                    key={s.value}
                    role="radio"
                    aria-checked={status === s.value}
                    onClick={() => setStatus(s.value)}
                    className={`px-[12px] py-[5px] rounded-[5px] text-[12px] font-[500] transition-colors ${
                      status === s.value ? 'bg-bg3 text-text' : 'text-text2 hover:text-text'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <div className="text-[12px] text-text3 font-mono" aria-live="polite">
                {!loading && !error && (total > 0 ? `Showing ${items.length} of ${total}` : '')}
              </div>
            </div>

            <div className="flex gap-[6px] overflow-x-auto sm:flex-wrap -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 sm:pb-0" aria-label="Category">
              {['', ...ARTICLE_CATEGORIES].map((c) => {
                const active = category === c;
                const meta = c ? categoryMeta(c) : { icon: 'ti-layout-list', color: 'var(--accent)' };
                return (
                  <button
                    key={c || 'all'}
                    onClick={() => setCategory(c)}
                    aria-pressed={active}
                    className="flex items-center gap-[5px] px-[10px] py-[6px] rounded-btn border text-[12px] font-[500] whitespace-nowrap flex-shrink-0 transition-colors"
                    style={active
                      ? { borderColor: meta.color, background: tint(meta.color, 12), color: meta.color }
                      : { borderColor: 'var(--border)', background: 'var(--bg3)', color: 'var(--text2)' }}
                  >
                    <i className={`ti ${meta.icon}`} aria-hidden /> {c ? categoryLabel(c) : 'All'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hidden-by-source notice */}
          {hidden > 0 && !loading && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-4 py-[10px] text-[12px] text-text2 border-b border-border bg-bg2">
              <i className="ti ti-eye-off text-text3" aria-hidden />
              {hidden} {hidden === 1 ? 'article is' : 'articles are'} hidden because {hidden === 1 ? 'its source is' : 'their sources are'} paused or removed.
              <Link href="/sources" className="text-accent hover:underline">Manage sources</Link>
            </div>
          )}

          {/* States */}
          {loading && <div>{Array.from({ length: 6 }, (_, i) => <SkeletonRow key={i} />)}</div>}

          {!loading && error && (
            <div className="m-4 flex flex-wrap items-center gap-3 text-[13px] p-[12px] rounded-[8px]"
              style={{ background: 'rgba(255,69,96,.1)', border: '1px solid rgba(255,69,96,.3)', color: 'var(--red)' }}>
              <i className="ti ti-alert-circle" aria-hidden /> <span className="flex-1">{error}</span>
              <button onClick={() => load({ reset: true, page: 1 })} className="px-3 py-[5px] rounded-btn border border-current text-[12px]">
                Retry
              </button>
            </div>
          )}

          {!loading && !error && items.length === 0 && (
            filtered ? (
              <div className="px-4 py-10 text-center">
                <i className="ti ti-filter-off text-[26px] text-text3" aria-hidden />
                <p className="text-[14px] text-text mt-2">No articles match these filters.</p>
                <button onClick={() => { setCategory(''); setStatus(''); }} className="mt-3 text-[13px] text-accent hover:underline">
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="px-4 py-10 text-center max-w-[460px] mx-auto">
                <i className="ti ti-rss text-[28px] text-accent" aria-hidden />
                <p className="text-[15px] text-text font-[600] mt-2">Your feed is empty for now</p>
                <p className="text-[13px] text-text2 mt-2 leading-[1.6]">
                  NewsFlow checks your sources every 5 minutes and new articles appear here automatically.
                  Make sure you have at least one active source and that the Workers service is running.
                </p>
                <Link href="/sources" className="inline-flex items-center gap-[6px] mt-4 px-[14px] py-[8px] rounded-btn text-[13px] font-[600] text-black bg-accent">
                  <i className="ti ti-broadcast" aria-hidden /> Manage feed sources
                </Link>
              </div>
            )
          )}

          {/* Rows */}
          {!loading && items.length > 0 && (
            <ul className="divide-y divide-border">
              {items.map((item) => {
                const isDraft = item.status?.toLowerCase() === 'draft';
                const isBusy = posting.has(item.id);
                return (
                  <li key={item.id} className="group relative flex gap-3 px-4 py-3 hover:bg-white/[0.025] focus-within:bg-white/[0.025] transition-colors">
                    <CategoryIcon category={item.category} thumbnailUrl={item.thumbnailUrl} hasVideo={!!item.videoUrl} />

                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/feed/${item.id}`}
                        className="block text-[14px] font-[500] leading-[1.4] text-text line-clamp-2 outline-none focus-visible:ring-2 focus-visible:ring-accent after:absolute after:inset-0 after:content-[''] focus-visible:underline"
                      >
                        {item.title}
                      </Link>
                      <div className="flex items-center gap-[6px] mt-[4px] text-[12px] text-text3 flex-wrap">
                        <span className="text-text2">{item.sourceName ?? 'Manual'}</span>
                        <span aria-hidden>·</span>
                        <time dateTime={item.updatedAt} title={new Date(item.updatedAt).toLocaleString()}>{relativeTime(item.updatedAt)}</time>
                        <span aria-hidden>·</span>
                        <span>{categoryLabel(item.category)}</span>
                        <StatusBadge status={item.status} />
                        {item.videoUrl && (
                          <span className="flex items-center gap-[3px] text-accent2"><i className="ti ti-player-play" aria-hidden /> video</span>
                        )}
                      </div>
                    </div>

                    {/* Row actions: always visible on touch screens, on hover/focus on desktop */}
                    <div className="relative z-10 flex items-start gap-[6px] flex-shrink-0 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                      {isDraft && confirming !== item.id && (
                        <>
                          <Link
                            href={`/writeup?id=${item.id}`}
                            aria-label={`Edit "${item.title}"`}
                            className="flex items-center gap-[4px] text-[12px] px-[9px] py-[6px] rounded-btn bg-bg2 text-text2 hover:text-text border border-border"
                          >
                            <i className="ti ti-pencil" aria-hidden /><span className="hidden md:inline">Edit</span>
                          </Link>
                          <button
                            onClick={() => setConfirming(item.id)}
                            disabled={isBusy}
                            aria-label={`Post "${item.title}"`}
                            className="flex items-center gap-[4px] text-[12px] px-[9px] py-[6px] rounded-btn disabled:opacity-50"
                            style={{ background: 'rgba(0,229,160,.12)', color: 'var(--accent)', border: '1px solid rgba(0,229,160,.3)' }}
                          >
                            <i className={`ti ${isBusy ? 'ti-loader-2 animate-spin' : 'ti-send'}`} aria-hidden />
                            <span className="hidden md:inline">{isBusy ? 'Posting…' : 'Post'}</span>
                          </button>
                        </>
                      )}
                      {confirming === item.id && (
                        <div className="flex items-center gap-[6px] text-[12px]">
                          <span className="text-text2 hidden md:inline">Post now?</span>
                          <button onClick={() => postDraft(item.id)} className="px-[9px] py-[6px] rounded-btn bg-accent text-black font-[600]">Post</button>
                          <button onClick={() => setConfirming(null)} className="px-[9px] py-[6px] rounded-btn border border-border text-text2">Cancel</button>
                        </div>
                      )}
                      {item.videoUrl && (
                        <a href={item.videoUrl} target="_blank" rel="noopener noreferrer"
                          aria-label="Watch video"
                          className="flex items-center gap-[4px] text-[12px] px-[9px] py-[6px] rounded-btn"
                          style={{ background: 'rgba(0,136,255,.1)', color: 'var(--accent2)', border: '1px solid rgba(0,136,255,.25)' }}>
                          <i className="ti ti-player-play" aria-hidden />
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {!loading && hasMore && (
            <div className="p-4 border-t border-border flex justify-center">
              <button
                onClick={() => load({ reset: false, page: page + 1 })}
                disabled={loadingMore}
                className="flex items-center gap-[6px] px-[16px] py-[8px] rounded-btn border border-border text-text2 hover:text-text text-[13px] font-[500] disabled:opacity-50"
              >
                {loadingMore
                  ? <><i className="ti ti-loader-2 animate-spin" aria-hidden /> Loading…</>
                  : <>Load more <span className="text-text3">({total - items.length} left)</span></>}
              </button>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
