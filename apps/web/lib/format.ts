/**
 * Shared display helpers: relative time, enum labels, category styling and
 * clean-up of scraped article text. Keep page components free of copies of these.
 */

// ── Time ─────────────────────────────────────────────────────────────────────

/** "just now", "5m ago", "3h ago", "2d ago", then a short date ("14 Jun" / "14 Jun 2025"). */
export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return 'never';
  const date = new Date(iso);
  const m = Math.floor((Date.now() - date.getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (m < 60 * 24) return `${Math.floor(m / 60)}h ago`;
  if (m < 60 * 24 * 7) return `${Math.floor(m / 1440)}d ago`;
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('en-GB', sameYear
    ? { day: 'numeric', month: 'short' }
    : { day: 'numeric', month: 'short', year: 'numeric' });
}

// ── Enum labels ──────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  conflictandwar: 'Conflict & war',
};

/** "ConflictAndWar" → "Conflict & war", "Technology" → "Technology". */
export function categoryLabel(category: string | null | undefined): string {
  if (!category) return '';
  return CATEGORY_LABELS[category.toLowerCase()] ?? humanize(category);
}

/** "BreakingNews" → "Breaking news". */
export function humanize(value: string | null | undefined): string {
  if (!value) return '';
  const spaced = value.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

// ── Category styling ─────────────────────────────────────────────────────────

export interface CategoryMeta { icon: string; color: string }

export const CATEGORY_META: Record<string, CategoryMeta> = {
  politics:       { icon: 'ti-building-bank',      color: 'var(--accent2)' },
  finance:        { icon: 'ti-trending-up',        color: 'var(--accent)' },
  technology:     { icon: 'ti-cpu',                color: 'var(--purple)' },
  sports:         { icon: 'ti-ball-football',      color: 'var(--yellow)' },
  health:         { icon: 'ti-heart-rate-monitor', color: 'var(--cyan)' },
  entertainment:  { icon: 'ti-movie',              color: 'var(--accent3)' },
  weather:        { icon: 'ti-cloud-storm',        color: 'var(--text2)' },
  science:        { icon: 'ti-planet',             color: 'var(--purple)' },
  conflictandwar: { icon: 'ti-alert-triangle',     color: 'var(--red)' },
  terrorism:      { icon: 'ti-shield-x',           color: 'var(--red)' },
  general:        { icon: 'ti-world',              color: 'var(--text2)' },
};

export function categoryMeta(category: string | null | undefined): CategoryMeta {
  return CATEGORY_META[(category ?? '').toLowerCase()] ?? { icon: 'ti-news', color: 'var(--text2)' };
}

/** Translucent tint of any CSS colour (works with var(--x), unlike appending hex alpha). */
export function tint(color: string, percent: number): string {
  return `color-mix(in srgb, ${color} ${percent}%, transparent)`;
}

// ── Links ────────────────────────────────────────────────────────────────────

/**
 * True when a URL points at an RSS/Atom feed rather than an article page.
 * Older ingested articles stored the feed URL instead of the item link.
 */
export function isFeedUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return /(\.xml|\.rss)(\?|$)|\/(rss|feed|feeds|atom)(\/|\.|\?|$)|[?&](feed|rss)=/i.test(url);
}

// ── Scraped text ─────────────────────────────────────────────────────────────

const CAPTION_PATTERNS: RegExp[] = [
  /View image in fullscreen/gi,
  // "Photograph: Toby Shepheard/Reuters" or ".../Getty Images", often glued to the next word.
  /Photograph:\s*[^/\n]{1,60}\/\s*[A-Z][A-Za-z]+?(?:\s?Images)?(?=[A-Z]|\s|$)/g,
  /\bAdvertisement\b/g,
];

// Whole paragraphs that are page-widget labels, not article text (e.g. Al Jazeera's
// "Save" / "Share" buttons and "Recommended Stories" list in already-scraped articles).
const WIDGET_LINES =
  /^(save|share|share this|bookmark|recommended stories|list of \d+ items|list \d+ of \d+.*|read more|explore more on these topics|get our .{0,80}(email|app|podcast)|sign up (for|to) .{0,80}(newsletter|email)( here)?)$/i;

// Headings that start a page's trailing link section (e.g. BBC's "Related topics" and
// "More on this story"); the heading and everything after it is dropped.
const TRAILER_HEADINGS = /^(#{1,3}\s*)?(related topics|more on this story|related stories|more stories)$/i;

/**
 * Turns scraped article text into readable paragraphs:
 * removes photo credits/captions, re-inserts spaces lost between sentences
 * ("London.About" → "London. About"), and splits wall-of-text into paragraphs.
 */
export function toParagraphs(raw: string | null | undefined): string[] {
  if (!raw) return [];
  let text = raw.replace(/\r\n/g, '\n');
  for (const p of CAPTION_PATTERNS) text = text.replace(p, ' ');
  // Space after sentence punctuation glued to the next sentence.
  // A straight quote only counts as an opening quote when a capital follows it, so a
  // closing quote ('commitment."') is not split off as 'commitment. "'.
  text = text.replace(/([a-z0-9%)][.!?]["”’]?)(“|"(?=[A-Z])|[A-Z])/g, '$1 $2');

  let blocks = text
    .split(/\n{2,}/)
    .map((b) => b.replace(/\s+/g, ' ').trim())
    .filter((b) => b && !WIDGET_LINES.test(b));
  const trailer = blocks.findIndex((b) => TRAILER_HEADINGS.test(b));
  if (trailer > 0) blocks = blocks.slice(0, trailer);

  const out: string[] = [];
  for (const block of blocks) {
    if (/^#{1,3}\s/.test(block) || block.length < 600) { out.push(block); continue; }
    // Long unbroken block: group sentences into ~3-sentence paragraphs.
    const sentences = block.match(/[^.!?]+[.!?]+["”’]?(\s+|$)|[^.!?]+$/g) ?? [block];
    let para = '';
    let count = 0;
    for (const s of sentences) {
      para += s;
      count++;
      if (count >= 3 && para.length > 280) { out.push(para.trim()); para = ''; count = 0; }
    }
    if (para.trim()) out.push(para.trim());
  }
  return out;
}
