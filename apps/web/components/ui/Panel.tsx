import { ReactNode } from 'react';

interface PanelProps {
  title?: string;
  icon?: string;   // Tabler icon class e.g. "ti-rss"
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Padding of the body. Use "none" for edge-to-edge lists. */
  padding?: 'default' | 'none';
}

export default function Panel({ title, icon, action, children, className, padding = 'default' }: PanelProps) {
  const hasHeader = !!title || !!action;
  return (
    // shrink-0: panels live inside vertical flex scroll areas. Without it the
    // panel (which has overflow-hidden) shrinks to the viewport and clips its
    // own content instead of letting the parent scroll.
    <section
      className={`rounded-card overflow-hidden shrink-0 bg-card border border-border ${className ?? ''}`}
    >
      {hasHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border">
          {title ? (
            <h2 className="flex items-center gap-[7px] text-[13px] font-[600]">
              {icon && <i className={`ti ${icon} text-accent text-[14px]`} aria-hidden />}
              {title}
            </h2>
          ) : <span />}
          {action}
        </div>
      )}
      <div className={padding === 'none' ? '' : 'p-4'}>{children}</div>
    </section>
  );
}
