'use client';

import { useState, useEffect, useCallback } from 'react';
import Topbar from '@/components/layout/Topbar';
import Badge from '@/components/ui/Badge';
import ArticleBody from '@/components/ArticleBody';
import { api, type Flag, type FlagDetail } from '@/lib/api';
import { relativeTime, categoryLabel, isFeedUrl } from '@/lib/format';

function sevVariant(score: number): 'sev-high' | 'sev-mid' | 'sev-low' {
  return score >= 8 ? 'sev-high' : score >= 4 ? 'sev-mid' : 'sev-low';
}

function DetailDrawer({
  flagId,
  onClose,
  onAction,
}: {
  flagId: string;
  onClose: () => void;
  onAction: (id: string, action: 'approve' | 'reject' | 'escalate') => Promise<void>;
}) {
  const [detail, setDetail] = useState<FlagDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [acting, setActing] = useState<string | null>(null);
  const [actError, setActError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setDetail(null);
    setLoadError('');
    api.getFlag(flagId)
      .then(setDetail)
      .catch((e: Error) => setLoadError(e.message || 'Could not load this article.'))
      .finally(() => setLoading(false));
  }, [flagId]);

  useEffect(() => { load(); }, [load]);

  // Close on Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function act(action: 'approve' | 'reject' | 'escalate') {
    setActing(action);
    setActError('');
    try {
      await onAction(flagId, action);
      onClose();
    } catch (e) {
      // Keep the drawer open so the reviewer can retry.
      setActError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setActing(null);
    }
  }

  // Actions stay disabled until the article has loaded, so nothing is approved unseen.
  const busy = acting !== null || !detail;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      style={{ background: 'rgba(0,0,0,0.55)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-drawer-title"
        className="h-full flex flex-col overflow-hidden"
        style={{
          width: 'min(680px, 100vw)',
          background: 'var(--bg2)',
          borderLeft: '1px solid var(--border)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer header */}
        <div
          className="flex items-center justify-between flex-shrink-0 px-[18px] py-[12px]"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <div id="review-drawer-title" className="text-[13px] font-[600] text-text">Review article</div>
          <button
            onClick={onClose}
            aria-label="Close"
            autoFocus
            className="w-[32px] h-[32px] flex items-center justify-center rounded-[6px] text-text3 hover:text-text hover:bg-white/5 text-[16px]"
          >
            <i className="ti ti-x" aria-hidden />
          </button>
        </div>

        {/* Drawer body */}
        <div className="flex-1 overflow-y-auto p-[18px] flex flex-col gap-[14px]">
          {loading && (
            <div className="flex flex-col gap-3 animate-pulse" aria-label="Loading">
              <div className="h-[16px] w-3/4 rounded bg-bg3" />
              <div className="h-[50px] rounded bg-bg3" />
              <div className="h-[200px] rounded bg-bg3" />
            </div>
          )}

          {!loading && loadError && (
            <div className="flex flex-wrap items-center gap-3 text-[13px] p-[12px] rounded-[8px]"
              style={{ background: 'rgba(255,69,96,.1)', border: '1px solid rgba(255,69,96,.3)', color: 'var(--red)' }}>
              <i className="ti ti-alert-circle" aria-hidden />
              <span className="flex-1">Couldn&apos;t load this article: {loadError}</span>
              <button onClick={load} className="px-3 py-[5px] rounded-btn border border-current text-[12px]">Retry</button>
            </div>
          )}

          {!loading && detail && (
            <>
              {/* Title + severity */}
              <div className="flex items-start gap-[10px]">
                <div className="flex-1">
                  <div className="text-[16px] font-[600] text-text leading-[1.4] mb-[4px]">
                    {detail.articleTitle}
                  </div>
                  <div className="text-[12px] text-text3">
                    {detail.sourceName} · {categoryLabel(detail.category)}
                  </div>
                </div>
                <Badge variant={sevVariant(detail.severityScore)}>
                  Severity {detail.severityScore}/10
                </Badge>
              </div>

              {/* Flag reason */}
              <div
                className="text-[11px] text-text2 p-[10px] rounded-[7px]"
                style={{ background: 'var(--bg3)', border: '1px solid var(--border)' }}
              >
                <div className="text-[11px] font-mono text-text3 mb-[4px] uppercase tracking-wider">
                  Flag reason
                </div>
                <i className="ti ti-info-circle text-text3 mr-[5px]" />
                {detail.flagReason}
              </div>

              {/* Trigger keywords */}
              {detail.triggerKeywords?.length > 0 && (
                <div>
                  <div className="text-[11px] font-mono text-text3 mb-[6px] uppercase tracking-wider">
                    Trigger keywords
                  </div>
                  <div className="flex flex-wrap gap-[4px]">
                    {detail.triggerKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="text-[10px] font-mono px-[6px] py-[2px] rounded-[4px]"
                        style={{
                          background: 'rgba(255,183,0,.1)',
                          color: 'var(--yellow)',
                          border: '1px solid rgba(255,183,0,.25)',
                        }}
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Article content */}
              <div>
                <div className="text-[11px] font-mono text-text3 mb-[6px] uppercase tracking-wider">
                  Article content
                </div>
                <div
                  className="p-[16px] rounded-[7px]"
                  style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}
                >
                  <ArticleBody content={detail.contentMd} />
                </div>
              </div>

              {/* Audit log */}
              {detail.auditLogs?.length > 0 && (
                <div>
                  <div className="text-[11px] font-mono text-text3 mb-[6px] uppercase tracking-wider">
                    Audit log
                  </div>
                  <div className="flex flex-col gap-[4px]">
                    {detail.auditLogs.map((log, i) => (
                      <div
                        key={i}
                        className="text-[11px] font-mono text-text3 px-[10px] py-[6px] rounded-[5px]"
                        style={{ background: 'var(--bg3)', border: '1px solid var(--border)' }}
                      >
                        <span className="text-text2 font-[500]">{log.action}</span>
                        {log.notes && <span className="ml-[8px] text-text3">— {log.notes}</span>}
                        <span className="ml-[8px]">{relativeTime(log.timestamp)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {actError && (
          <div role="alert" className="flex-shrink-0 px-[18px] py-[8px] text-[12px]"
            style={{ background: 'rgba(255,69,96,.1)', color: 'var(--red)', borderTop: '1px solid rgba(255,69,96,.3)' }}>
            <i className="ti ti-alert-circle mr-[6px]" aria-hidden />{actError}
          </div>
        )}

        {/* Drawer actions */}
        <div
          className="flex-shrink-0 flex flex-wrap gap-[6px] px-[18px] py-[12px]"
          style={{ borderTop: '1px solid var(--border)', background: 'var(--bg3)' }}
        >
          <button
            onClick={() => act('approve')}
            disabled={busy}
            className="text-[11px] px-[12px] py-[6px] rounded-[6px] font-[500] cursor-pointer disabled:opacity-50"
            style={{
              background: 'rgba(0,229,160,.15)',
              color: 'var(--accent)',
              border: '1px solid rgba(0,229,160,.3)',
            }}
          >
            <i className="ti ti-check mr-[4px]" />
            {acting === 'approve' ? 'Approving…' : 'Approve & post'}
          </button>
          <button
            onClick={() => act('reject')}
            disabled={busy}
            className="text-[11px] px-[12px] py-[6px] rounded-[6px] font-[500] cursor-pointer disabled:opacity-50"
            style={{
              background: 'rgba(255,69,96,.1)',
              color: 'var(--red)',
              border: '1px solid rgba(255,69,96,.2)',
            }}
          >
            <i className="ti ti-x mr-[4px]" />
            {acting === 'reject' ? 'Rejecting…' : 'Reject'}
          </button>
          <button
            onClick={() => act('escalate')}
            disabled={busy}
            className="text-[11px] px-[12px] py-[6px] rounded-[6px] font-[500] cursor-pointer disabled:opacity-50"
            style={{
              background: 'var(--bg2)',
              color: 'var(--text2)',
              border: '1px solid var(--border)',
            }}
          >
            <i className="ti ti-arrow-up mr-[4px]" />
            {acting === 'escalate' ? 'Escalating…' : 'Escalate'}
          </button>
          <button
            onClick={onClose}
            disabled={busy}
            className="ml-auto text-[11px] px-[10px] py-[6px] rounded-[6px] text-text3 cursor-pointer disabled:opacity-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ReviewPage() {
  const [queue, setQueue] = useState<Flag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [acting, setActing] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [openDetailId, setOpenDetailId] = useState<string | null>(null);
  const closeDrawer = useCallback(() => setOpenDetailId(null), []);

  useEffect(() => {
    api.getFlags()
      .then(setQueue)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function act(id: string, action: 'approve' | 'reject' | 'escalate') {
    setActing(id);
    setActionError('');
    try {
      if (action === 'approve') await api.approveFlag(id);
      else if (action === 'reject') await api.rejectFlag(id);
      else await api.escalateFlag(id);
      setQueue((q) => q.filter((f) => f.id !== id));
    } catch (e) {
      setActionError(`Couldn't ${action} that item: ${e instanceof Error ? e.message : 'unknown error'}`);
      throw e; // keeps the drawer open so the reviewer can retry
    } finally {
      setActing(null);
    }
  }

  function actFromList(id: string, action: 'approve' | 'reject' | 'escalate') {
    act(id, action).catch(() => {});
  }

  return (
    <>
      {openDetailId && (
        <DetailDrawer
          flagId={openDetailId}
          onClose={closeDrawer}
          onAction={act}
        />
      )}

      <Topbar title="Review queue">
        <span className="font-mono text-[11px] text-yellow bg-[rgba(255,183,0,0.10)] border border-[rgba(255,183,0,0.3)] px-[8px] py-[3px] rounded-[20px]">
          {queue.length} pending
        </span>
      </Topbar>

      <div className="flex-1 overflow-y-auto p-3 sm:p-[18px_20px] flex flex-col gap-[10px]">
        <div
          className="flex gap-[10px] items-start p-[12px_14px] rounded-[9px] shrink-0"
          style={{ background: 'rgba(255,183,0,.06)', border: '1px solid rgba(255,183,0,.2)' }}
        >
          <i className="ti ti-alert-triangle text-yellow text-[15px] flex-shrink-0 mt-[1px]" aria-hidden />
          <div className="text-[12px] text-text2">
            <strong className="text-text">Manual review</strong> — these articles matched your content rules
            and won&apos;t auto-post. Check the severity and source, then approve, reject or escalate.
          </div>
        </div>

        {actionError && (
          <div role="alert" className="flex items-center gap-3 text-[13px] p-[10px] rounded-[8px] shrink-0"
            style={{ background: 'rgba(255,69,96,.1)', border: '1px solid rgba(255,69,96,.3)', color: 'var(--red)' }}>
            <i className="ti ti-alert-circle" aria-hidden /> <span className="flex-1">{actionError}</span>
            <button onClick={() => setActionError('')} aria-label="Dismiss" className="text-[14px]"><i className="ti ti-x" aria-hidden /></button>
          </div>
        )}

        {loading && (
          <div className="text-text3 text-[12px] font-mono py-4">Loading queue…</div>
        )}
        {error && (
          <div
            className="text-[12px] p-[10px] rounded-[8px]"
            style={{ background: 'rgba(255,69,96,.1)', border: '1px solid rgba(255,69,96,.3)', color: 'var(--red)' }}
          >
            {error}
          </div>
        )}
        {!loading && !error && queue.length === 0 && (
          <div className="text-text3 text-[12px] font-mono text-center py-8">
            No items pending review.
          </div>
        )}

        {queue.map((item) => {
          const busy = acting === item.id;
          return (
            <div
              key={item.id}
              className="rounded-[9px] p-[12px] shrink-0"
              style={{ background: 'var(--bg3)', border: '1px solid var(--border)' }}
            >
              {/* Header row */}
              <div className="flex items-start justify-between gap-[8px] mb-[4px]">
                <div className="text-[14px] font-[500] text-text leading-[1.4]">{item.title}</div>
                <Badge variant={sevVariant(item.severity)}>
                  Severity {item.severity}/10
                </Badge>
              </div>

              {/* Meta row */}
              <div className="text-[12px] text-text3 mb-[8px]">
                {item.source} · <time dateTime={item.time}>{relativeTime(item.time)}</time> · {categoryLabel(item.category)}
              </div>

              {/* Reason */}
              <div
                className="text-[11px] text-text2 mb-[6px] p-[8px] rounded-[7px]"
                style={{ background: 'var(--bg2)', border: '1px solid var(--border)' }}
              >
                <i className="ti ti-info-circle text-text3 mr-[5px]" />
                {item.reason}
              </div>

              {/* Trigger keywords */}
              {item.triggerKeywords?.length > 0 && (
                <div className="flex flex-wrap gap-[4px] mb-[10px]">
                  {item.triggerKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="text-[10px] font-mono px-[6px] py-[2px] rounded-[4px]"
                      style={{
                        background: 'rgba(255,183,0,.1)',
                        color: 'var(--yellow)',
                        border: '1px solid rgba(255,183,0,.25)',
                      }}
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-[6px] flex-wrap">
                <button
                  onClick={() => setOpenDetailId(item.id)}
                  className="text-[11px] px-[10px] py-[4px] rounded-[6px] font-[500] cursor-pointer"
                  style={{ background: 'var(--bg2)', color: 'var(--text2)', border: '1px solid var(--border)' }}
                >
                  <i className="ti ti-eye mr-[4px]" />View full article
                </button>
                <button
                  onClick={() => actFromList(item.id, 'approve')}
                  disabled={busy}
                  className="text-[11px] px-[10px] py-[4px] rounded-[6px] font-[500] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: 'rgba(0,229,160,.15)', color: 'var(--accent)', border: '1px solid rgba(0,229,160,.3)' }}
                >
                  <i className="ti ti-check mr-[4px]" />{busy ? 'Working…' : 'Approve & post'}
                </button>
                <button
                  onClick={() => actFromList(item.id, 'reject')}
                  disabled={busy}
                  className="text-[11px] px-[10px] py-[4px] rounded-[6px] font-[500] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: 'rgba(255,69,96,.1)', color: 'var(--red)', border: '1px solid rgba(255,69,96,.2)' }}
                >
                  <i className="ti ti-x mr-[4px]" />Reject
                </button>
                <button
                  onClick={() => actFromList(item.id, 'escalate')}
                  disabled={busy}
                  className="text-[11px] px-[10px] py-[4px] rounded-[6px] font-[500] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: 'var(--bg2)', color: 'var(--text2)', border: '1px solid var(--border)' }}
                >
                  <i className="ti ti-arrow-up mr-[4px]" />Escalate
                </button>
                {item.sourceUrl && !isFeedUrl(item.sourceUrl) && (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] px-[10px] py-[4px] rounded-[6px] font-[500] cursor-pointer ml-auto"
                    style={{ color: 'var(--text3)' }}
                  >
                    View source →
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
