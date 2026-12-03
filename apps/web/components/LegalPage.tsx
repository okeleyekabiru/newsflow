import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Operator details shown on the public legal pages.
 * TODO before going live: replace CONTACT_EMAIL with a real, monitored address.
 */
export const LEGAL = {
  product: 'NewsFlow',
  contactEmail: 'privacy@example.com',
  effectiveDate: '3 December 2026',
};

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh" style={{ background: 'var(--bg)' }}>
      <div className="mx-auto w-full max-w-[720px] px-4 py-10 sm:py-14">
        <Link href="/login" className="font-display text-[22px] font-[800] tracking-[-0.5px]">
          News<span className="text-accent">Flow</span>
        </Link>

        <article
          className="mt-8 rounded-card p-5 sm:p-8 text-[14px] leading-[1.7] text-text2
                     [&_h2]:font-display [&_h2]:text-[17px] [&_h2]:font-[700] [&_h2]:text-text [&_h2]:mt-8 [&_h2]:mb-2
                     [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mb-1 [&_a]:text-accent [&_a:hover]:underline
                     [&_strong]:text-text"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
        >
          <h1 className="font-display text-[24px] font-[800] text-text">{title}</h1>
          <p className="font-mono text-[11px] uppercase tracking-[1px] text-text3 mt-1 mb-6">
            Effective {LEGAL.effectiveDate}
          </p>
          {children}
        </article>

        <nav className="mt-6 flex gap-4 text-[12px] text-text3" aria-label="Legal">
          <Link href="/terms" className="hover:text-text">Terms of Service</Link>
          <Link href="/privacy" className="hover:text-text">Privacy Policy</Link>
          <Link href="/login" className="hover:text-text">Sign in</Link>
        </nav>
      </div>
    </div>
  );
}
