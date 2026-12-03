'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Topbar from '@/components/layout/Topbar';
import Panel from '@/components/ui/Panel';
import ArticleBody from '@/components/ArticleBody';
import { api, type Article } from '@/lib/api';
import { categoryLabel, categoryMeta, humanize, isFeedUrl, tint } from '@/lib/format';

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function hostname(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
}

export default function FeedDetailPage() {
  const params  = useParams<{ id: string }>();
  const router  = useRouter();
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api.getArticle(params.id)
      .then(setArticle)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [params.id]);

  useEffect(() => { load(); }, [load]);

  function goBack() {
    // Fall back to the feed when the page was opened directly (no history).
    if (window.history.length > 1) router.back(); else router.push('/feed');
  }

  const meta = categoryMeta(article?.category);
  const published = article?.status?.toLowerCase() === 'published';
  const articleLink = article?.sourceUrl && !isFeedUrl(article.sourceUrl) ? article.sourceUrl : null;

  return (
    <>
      <Topbar title="Article">
        <button
          onClick={goBack}
          className="flex items-center gap-[5px] px-[11px] py-[6px] rounded-btn border border-border text-text2 hover:text-text text-[12px] font-[500]"
        >
          <i className="ti ti-arrow-left text-[12px]" aria-hidden /> Back to feed
        </button>
      </Topbar>

      <div className="flex-1 overflow-y-auto p-3 sm:p-[18px_20px]">
        {loading && (
          <div className="max-w-[780px] mx-auto flex flex-col gap-3 animate-pulse" aria-label="Loading article">
            <div className="h-[140px] rounded-card bg-card" />
            <div className="h-[220px] rounded-card bg-card" />
          </div>
        )}
        {!loading && error && (
          <div className="max-w-[780px] mx-auto flex flex-wrap items-center gap-3 p-[12px] rounded-[8px] text-[13px]"
            style={{ background: 'rgba(255,69,96,.1)', border: '1px solid rgba(255,69,96,.3)', color: 'var(--red)' }}>
            <i className="ti ti-alert-circle" aria-hidden /> <span className="flex-1">{error}</span>
            <button onClick={load} className="px-3 py-[5px] rounded-btn border border-current text-[12px]">Retry</button>
          </div>
        )}

        {article && !loading && (
          <article className="max-w-[780px] mx-auto flex flex-col gap-[14px]">
            {/* Header */}
            <Panel>
              {article.thumbnailUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={article.thumbnailUrl} alt="" className="w-full max-h-[320px] object-cover rounded-[8px] mb-4 bg-bg3"
                  onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
              )}
              <div className="flex flex-wrap items-center gap-[8px] mb-[12px]">
                <span
                  className="flex items-center gap-[5px] text-[11px] font-[600] px-[9px] py-[3px] rounded-[10px]"
                  style={{ color: meta.color, background: tint(meta.color, 12), border: `1px solid ${tint(meta.color, 30)}` }}
                >
                  <i className={`ti ${meta.icon}`} aria-hidden /> {categoryLabel(article.category)}
                </span>
                {article.template && <span className="text-[12px] text-text3">{humanize(article.template)}</span>}
              </div>

              <h2 className="font-display text-[20px] sm:text-[22px] font-[800] leading-[1.3] mb-[14px]">
                {article.title}
              </h2>

              <div className="flex flex-wrap items-center gap-x-[16px] gap-y-[6px] text-[12px] text-text3 pt-[12px] border-t border-border">
                {article.sourceName && (
                  <span className="flex items-center gap-[5px] text-text2">
                    <i className="ti ti-news text-[13px]" aria-hidden /> {article.sourceName}
                  </span>
                )}
                <span className="flex items-center gap-[5px]">
                  <i className="ti ti-clock text-[13px]" aria-hidden />
                  <time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time>
                </span>
                <span className="flex items-center gap-[5px]">
                  <i className="ti ti-file-text text-[13px]" aria-hidden /> {article.wordCount} words
                </span>
                <span
                  className="flex items-center gap-[5px] px-[8px] py-[2px] rounded-[6px] text-[11px] font-[600]"
                  style={published
                    ? { background: 'rgba(0,229,160,.12)', color: 'var(--accent)' }
                    : { background: 'rgba(255,183,0,.10)', color: 'var(--yellow)' }}
                >
                  <i className={`ti ${published ? 'ti-check' : 'ti-pencil'}`} aria-hidden /> {humanize(article.status)}
                </span>
              </div>
            </Panel>

            {/* Body */}
            <Panel title={article.wordCount > 120 ? 'Article' : 'Summary'} icon="ti-article">
              <ArticleBody content={article.contentMd} empty="No text was captured for this article." />
            </Panel>

            {/* Original article */}
            {articleLink ? (
              <a
                href={articleLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-[12px] p-[14px] rounded-[10px] hover:brightness-110 transition"
                style={{ background: 'rgba(0,136,255,.06)', border: '1px solid rgba(0,136,255,.25)' }}
              >
                <i className="ti ti-external-link text-[18px] flex-shrink-0 text-accent2" aria-hidden />
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] font-[600] text-text">Read the full article</span>
                  <span className="block text-[12px] text-text3 truncate">{hostname(articleLink)}</span>
                </span>
                <i className="ti ti-arrow-up-right text-[16px] text-accent2" aria-hidden />
              </a>
            ) : article.sourceName && (
              <p className="text-[12px] text-text3 px-1">
                The original link wasn&apos;t saved for this article. Articles fetched from now on keep a link to the source page.
              </p>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-[8px]">
              <Link
                href={`/writeup?id=${article.id}`}
                className="flex items-center gap-[6px] px-[14px] py-[9px] rounded-btn text-[13px] font-[600] text-black bg-accent"
              >
                <i className="ti ti-pencil text-[13px]" aria-hidden /> Edit in Write-up studio
              </Link>
              <Link
                href="/feed"
                className="flex items-center gap-[6px] px-[14px] py-[9px] rounded-btn border border-border text-text2 hover:text-text text-[13px] font-[500]"
              >
                <i className="ti ti-layout-list text-[13px]" aria-hidden /> All articles
              </Link>
            </div>
          </article>
        )}
      </div>
    </>
  );
}
