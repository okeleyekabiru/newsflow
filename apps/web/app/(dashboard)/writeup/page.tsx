'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Topbar from '@/components/layout/Topbar';
import { api, type Article } from '@/lib/api';

const TEMPLATES = [
  { id: 'breaking',  label: '⚡ Breaking', desc: 'Fast, punchy, single-source' },
  { id: 'analysis',  label: '🔬 Analysis', desc: 'Deep dive, multi-source' },
  { id: 'thread',    label: '🧵 Thread',   desc: 'Twitter-optimised sequence' },
  { id: 'script',    label: '🎬 Script',   desc: 'Video narration script' },
];

const INITIAL_MD = `# G7 Digital Trade Summit — Full Analysis

The G7 summit concluded with a landmark agreement on digital trade regulations that will reshape cross-border data flows for decades...

## Key Outcomes

- Unified framework for cross-border data transfers
- New AI governance standards agreed by all members
- Digital tax harmonisation scheduled for 2026

## Market Reaction

*NASDAQ responded positively*, surging 2.3% in pre-market trading as investors welcomed the regulatory clarity.

---

*Sources: Reuters, Bloomberg, AP News*
`;

const PUBLISH_ACCOUNTS = [
  { id: 'tiktok-1',    icon: 'ti-brand-tiktok',    style: 'plat-tiktok',    handle: '@worldnewsnow',   defaultChecked: true },
  { id: 'twitter-1',  icon: 'ti-brand-twitter',   style: 'plat-twitter',   handle: '@breakingnews_x', defaultChecked: true },
  { id: 'instagram-1',icon: 'ti-brand-instagram', style: 'plat-instagram', handle: '@reelsnews',      defaultChecked: false },
];

function mapTemplate(apiTemplate: string): string {
  const map: Record<string, string> = {
    breakingnews: 'breaking',
    analysis:     'analysis',
    opinion:      'analysis',
    explainer:    'analysis',
    socialcaption:'thread',
    interview:    'analysis',
  };
  return map[apiTemplate.toLowerCase()] ?? 'analysis';
}

function WriteupContent() {
  const searchParams = useSearchParams();
  const idParam = searchParams.get('id');

  const [content, setContent]             = useState(INITIAL_MD);
  const [activeTemplate, setActiveTemplate] = useState('analysis');
  const [articleId, setArticleId]         = useState<string | null>(null);
  const [loadedArticle, setLoadedArticle] = useState<Article | null>(null);
  const [loadingArticle, setLoadingArticle] = useState(false);
  const [selectedAccounts, setSelectedAccounts] = useState<Set<string>>(
    new Set(PUBLISH_ACCOUNTS.filter((a) => a.defaultChecked).map((a) => a.id)),
  );
  const [saving, setSaving]     = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [aiWorking, setAiWorking] = useState<string | null>(null);
  const [toast, setToast]       = useState('');

  useEffect(() => {
    if (!idParam) return;
    setLoadingArticle(true);
    api.getArticle(idParam)
      .then((article) => {
        setContent(article.contentMd);
        setArticleId(article.id);
        setActiveTemplate(mapTemplate(article.template));
        setLoadedArticle(article);
      })
      .catch((e: Error) => showToast(e.message))
      .finally(() => setLoadingArticle(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idParam]);

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  function extractTitle(md: string) {
    const match = md.match(/^#\s+(.+)$/m);
    return match ? match[1].trim() : 'Untitled';
  }

  function extractCategory() {
    return activeTemplate === 'breaking' ? 'Breaking' : 'Analysis';
  }

  async function saveDraft() {
    setSaving(true);
    try {
      const title = extractTitle(content);
      if (articleId) {
        await api.updateArticle(articleId, { title, contentMd: content, template: activeTemplate });
        showToast('Draft saved.');
      } else {
        const article = await api.createArticle({ title, contentMd: content, category: extractCategory(), template: activeTemplate });
        setArticleId(article.id);
        showToast('Draft saved.');
      }
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    setPublishing(true);
    try {
      let id = articleId;
      if (!id) {
        const article = await api.createArticle({
          title: extractTitle(content),
          contentMd: content,
          category: extractCategory(),
          template: activeTemplate,
        });
        id = article.id;
        setArticleId(id);
      } else {
        await api.updateArticle(id, { title: extractTitle(content), contentMd: content });
      }
      await api.publishArticle(id, Array.from(selectedAccounts));
      showToast('Published successfully!');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Publish failed');
    } finally {
      setPublishing(false);
    }
  }

  async function rewriteHeadline() {
    setAiWorking('rewrite');
    try {
      const title = extractTitle(content);
      const { headline } = await api.rewriteHeadline(title);
      setContent((c) => c.replace(/^#\s+.+$/m, `# ${headline}`));
      showToast('Headline rewritten.');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'AI request failed');
    } finally {
      setAiWorking(null);
    }
  }

  async function generateScript() {
    setAiWorking('script');
    try {
      let id = articleId;
      if (!id) {
        const article = await api.createArticle({
          title: extractTitle(content),
          contentMd: content,
          category: extractCategory(),
          template: activeTemplate,
        });
        id = article.id;
        setArticleId(id);
      }
      const { script } = await api.generateScript(id);
      setContent((c) => `${c}\n\n---\n## Video Script\n\n${script}`);
      showToast('Video script appended.');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'AI request failed');
    } finally {
      setAiWorking(null);
    }
  }

  function toggleAccount(id: string) {
    setSelectedAccounts((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  const aiTools = [
    { key: 'rewrite', icon: 'ti-wand',        label: 'Rewrite headline',      color: 'var(--accent)',  action: rewriteHeadline },
    { key: 'script',  icon: 'ti-player-play',  label: 'Generate video script', color: 'var(--yellow)', action: generateScript },
  ];

  return (
    <>
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 px-4 py-2 rounded-[8px] text-[12px] font-[500]"
          style={{ background: 'var(--bg3)', border: '1px solid var(--border)', color: 'var(--text)' }}>
          {toast}
        </div>
      )}

      <Topbar title={loadedArticle ? 'Edit article' : 'Write-up studio'}>
        <button
          onClick={() => showToast('AI assist chat coming soon.')}
          className="flex items-center gap-[5px] px-[9px] py-[4px] rounded-btn border border-border text-text2 text-[11px]">
          <i className="ti ti-sparkles text-purple" /> AI assist
        </button>
        <button
          onClick={saveDraft}
          disabled={saving || loadingArticle}
          className="flex items-center gap-[5px] px-[9px] py-[4px] rounded-btn border border-border text-text2 text-[11px] disabled:opacity-50">
          <i className="ti ti-device-floppy" /> {saving ? 'Saving…' : 'Save draft'}
        </button>
        <button
          onClick={publish}
          disabled={publishing || saving || loadingArticle}
          className="flex items-center gap-[5px] px-[11px] py-[6px] rounded-btn text-[11px] font-[500] text-black disabled:opacity-50"
          style={{ background: 'var(--accent)' }}>
          <i className="ti ti-send" /> {publishing ? 'Publishing…' : 'Publish'}
        </button>
      </Topbar>

      <div className="flex-1 overflow-y-auto lg:overflow-hidden flex flex-col lg:flex-row gap-0">
        {/* Editor */}
        <div className="flex-1 flex flex-col min-h-[60vh] lg:min-h-0 lg:overflow-hidden border-b lg:border-b-0 lg:border-r border-border">
          <div className="flex items-center gap-[4px] px-4 py-[8px] flex-shrink-0 overflow-x-auto"
            style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg2)' }}>
            {['B', 'I', 'H1', 'H2', '"', '—'].map((t) => (
              <button key={t}
                onClick={() => {
                  const ta = document.querySelector('textarea');
                  if (!ta) return;
                  const { selectionStart: s, selectionEnd: e, value: v } = ta;
                  const sel = v.slice(s, e);
                  const wrap: Record<string, string> = { B: '**', I: '_', '"': '> ', H1: '# ', H2: '## ', '—': '— ' };
                  const w = wrap[t] ?? '';
                  const newVal = v.slice(0, s) + w + sel + (t === 'B' || t === 'I' ? w : '') + v.slice(e);
                  setContent(newVal);
                }}
                className="px-[8px] py-[4px] rounded-[5px] text-[11px] font-mono text-text2 hover:text-text hover:bg-white/5">
                {t}
              </button>
            ))}
            <div className="w-[1px] h-[16px] bg-border mx-[4px]" />
            {([
              { ic: 'ti-list',         label: 'Bulleted list', insert: (sel: string) => `- ${sel || 'Item'}` },
              { ic: 'ti-list-numbers', label: 'Numbered list', insert: (sel: string) => `1. ${sel || 'Item'}` },
              { ic: 'ti-link',         label: 'Link',          insert: (sel: string) => `[${sel || 'link text'}](https://)` },
              { ic: 'ti-photo',        label: 'Image',         insert: (sel: string) => `![${sel || 'description'}](https://)` },
            ]).map(({ ic, label, insert }) => (
              <button
                key={ic}
                type="button"
                aria-label={label}
                title={label}
                onClick={() => {
                  const ta = document.querySelector('textarea');
                  if (!ta) return;
                  const { selectionStart: s, selectionEnd: e, value: v } = ta;
                  setContent(v.slice(0, s) + insert(v.slice(s, e)) + v.slice(e));
                }}
                className="p-[6px] rounded-[5px] text-text3 hover:text-text hover:bg-white/5"
              >
                <i className={`ti ${ic} text-[14px]`} aria-hidden />
              </button>
            ))}
            <div className="flex-1" />
            <span className="font-mono text-[11px] text-text3">{wordCount} words</span>
          </div>

          {loadingArticle ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-text3 text-[12px] font-mono">Loading article…</div>
            </div>
          ) : (
            <textarea
              className="flex-1 p-6 font-mono text-[13px] text-text2 leading-[1.8] resize-none outline-none focus-visible:ring-2 focus-visible:ring-accent border-none"
              style={{ background: 'var(--bg)', caretColor: 'var(--accent)' }}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              spellCheck={false}
            />
          )}
        </div>

        {/* Right panel */}
        <div className="w-full lg:w-[280px] flex flex-col flex-shrink-0 lg:overflow-y-auto">
          {/* Article metadata (when editing an existing article) */}
          {loadedArticle && (
            <div className="p-[14px]" style={{ borderBottom: '1px solid var(--border)' }}>
              <div className="text-[11px] font-[600] mb-[8px]">Article info</div>
              <div className="flex flex-col gap-[4px]">
                {loadedArticle.sourceName && (
                  <div className="flex items-center gap-[6px] text-[11px]">
                    <i className="ti ti-rss text-text3 text-[11px]" />
                    <span className="text-text3">Source:</span>
                    <span className="text-text2 truncate">{loadedArticle.sourceName}</span>
                  </div>
                )}
                <div className="flex items-center gap-[6px] text-[11px]">
                  <i className="ti ti-tag text-text3 text-[11px]" />
                  <span className="text-text3">Category:</span>
                  <span className="text-text2">{loadedArticle.category}</span>
                </div>
                <div className="flex items-center gap-[6px] text-[11px]">
                  <i className="ti ti-circle-dot text-text3 text-[11px]" />
                  <span className="text-text3">Status:</span>
                  <span className="text-text2 capitalize">{loadedArticle.status?.toLowerCase()}</span>
                </div>
                {loadedArticle.sourceUrl && (
                  <a
                    href={loadedArticle.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-[6px] text-[11px] text-accent hover:underline mt-[2px]"
                  >
                    <i className="ti ti-external-link text-[11px]" />
                    View original source
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Template selector */}
          <div className="p-[14px]" style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="text-[11px] font-[600] mb-[8px]">Template</div>
            <div className="flex flex-col gap-[6px]">
              {TEMPLATES.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setActiveTemplate(t.id)}
                  className="px-[10px] py-[8px] rounded-[7px] cursor-pointer text-[11px] flex items-center gap-[8px]"
                  style={activeTemplate === t.id
                    ? { background: 'rgba(0,229,160,.08)', border: '1px solid rgba(0,229,160,.3)', color: 'var(--accent)' }
                    : { background: 'var(--bg3)', border: '1px solid var(--border)', color: 'var(--text2)' }}>
                  <span className="flex-1">{t.label}</span>
                  {activeTemplate === t.id && <i className="ti ti-check text-[12px]" />}
                </div>
              ))}
            </div>
          </div>

          {/* AI tools */}
          <div className="p-[14px]" style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="text-[11px] font-[600] mb-[8px]">AI tools</div>
            <div className="flex flex-col gap-[6px]">
              {aiTools.map((tool) => (
                <button
                  key={tool.key}
                  onClick={tool.action}
                  disabled={aiWorking !== null || loadingArticle}
                  className="flex items-center gap-[8px] px-[10px] py-[8px] rounded-[7px] text-[11px] text-text2 hover:text-text transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: 'var(--bg3)', border: '1px solid var(--border)' }}>
                  <i className={`ti ${tool.icon} text-[13px]`} style={{ color: tool.color }} />
                  {aiWorking === tool.key ? 'Working…' : tool.label}
                </button>
              ))}
              {[
                { icon: 'ti-sparkles', label: 'Expand section', color: 'var(--purple)' },
                { icon: 'ti-scissors', label: 'Summarise',       color: 'var(--accent2)' },
              ].map((tool) => (
                <button
                  key={tool.label}
                  onClick={() => showToast(`${tool.label} coming soon.`)}
                  className="flex items-center gap-[8px] px-[10px] py-[8px] rounded-[7px] text-[11px] text-text2 hover:text-text transition-all"
                  style={{ background: 'var(--bg3)', border: '1px solid var(--border)' }}>
                  <i className={`ti ${tool.icon} text-[13px]`} style={{ color: tool.color }} />
                  {tool.label}
                </button>
              ))}
            </div>
          </div>

          {/* Publish targets */}
          <div className="p-[14px]">
            <div className="text-[11px] font-[600] mb-[8px]">Publish to</div>
            {PUBLISH_ACCOUNTS.map((a) => (
              <label key={a.id} className="flex items-center gap-[8px] py-[6px] cursor-pointer">
                <div className={`w-[24px] h-[24px] rounded-[5px] flex items-center justify-center ${a.style}`}>
                  <i className={`ti ${a.icon} text-white text-[11px]`} />
                </div>
                <span className="text-[11px] text-text2 flex-1">{a.handle}</span>
                <input
                  type="checkbox"
                  checked={selectedAccounts.has(a.id)}
                  onChange={() => toggleAccount(a.id)}
                  className="accent-[var(--accent)]"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

export default function WriteupPage() {
  return (
    <Suspense fallback={null}>
      <WriteupContent />
    </Suspense>
  );
}
