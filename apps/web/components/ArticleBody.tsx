import { toParagraphs } from '@/lib/format';

/** Renders scraped/markdown article text as readable paragraphs. */
export default function ArticleBody({ content, empty = 'No content available.' }: { content: string | null | undefined; empty?: string }) {
  const paragraphs = toParagraphs(content);
  if (paragraphs.length === 0) {
    return <p className="text-text3 text-[13px] italic">{empty}</p>;
  }
  return (
    <div className="flex flex-col gap-[14px] max-w-[68ch]">
      {paragraphs.map((para, i) => {
        if (/^#{1,3}\s/.test(para)) {
          const level = para.match(/^(#+)/)?.[1].length ?? 1;
          const text = para.replace(/^#+\s+/, '');
          const size = level === 1 ? 'text-[17px]' : level === 2 ? 'text-[15px]' : 'text-[14px]';
          return <p key={i} className={`font-display font-[700] ${size} text-text`}>{text}</p>;
        }
        return <p key={i} className="text-[14px] text-text2 leading-[1.75]">{para}</p>;
      })}
    </div>
  );
}
