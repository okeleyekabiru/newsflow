'use client';

import { useState } from 'react';
import { categoryMeta, tint } from '@/lib/format';

interface Props {
  category: string;
  thumbnailUrl?: string | null;
  hasVideo?: boolean;
  size?: 'sm' | 'md';
}

/** Article thumbnail, falling back to a tinted category icon when there is no image or it fails to load. */
export default function CategoryIcon({ category, thumbnailUrl, hasVideo, size = 'md' }: Props) {
  const [broken, setBroken] = useState(false);
  const meta = categoryMeta(category);
  const box = size === 'sm' ? 'w-8 h-8' : 'w-[64px] h-[44px]';

  if (thumbnailUrl && !broken) {
    return (
      <div className={`relative ${box} rounded-[7px] overflow-hidden flex-shrink-0 bg-bg3`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumbnailUrl} alt="" loading="lazy" className="w-full h-full object-cover" onError={() => setBroken(true)} />
        {hasVideo && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45">
            <i className="ti ti-player-play-filled text-white text-[14px]" aria-hidden />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`${box} rounded-[7px] flex items-center justify-center flex-shrink-0`}
      style={{ background: tint(meta.color, 12) }}
      aria-hidden
    >
      <i className={`ti ${meta.icon} text-[16px]`} style={{ color: meta.color }} />
    </div>
  );
}
