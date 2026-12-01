import { ArrowUpRight, ChevronDown, ShieldCheck } from 'lucide-react';
import type { NewsItem } from '../types/news';
import { formatTaiwanShortTime } from '../utils/formatTime';

interface NewsCardProps {
  item: NewsItem;
  isExpanded: boolean;
  onToggle: (id: string) => void;
}

export function NewsCard({ item, isExpanded, onToggle }: NewsCardProps) {
  const rankDisplay = String(item.rank).padStart(2, '0');
  const contextPanelId = `context-panel-${item.id}`;
  const isCrossVerified = item.distinctOutletCount >= 2;

  return (
    <article
      id={`story-${item.id}`}
      className="group rounded-xl border transition-colors duration-200"
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--rule-hairline)',
        boxShadow: 'var(--card-shadow)',
      }}
    >
      {/* Main clickable body (toggles background context drawer) */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        aria-controls={contextPanelId}
        onClick={() => onToggle(item.id)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onToggle(item.id);
          }
        }}
        className="cursor-pointer px-4 pt-4 pb-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-vermilion)] focus-visible:ring-offset-2 sm:px-6 sm:pt-5 sm:pb-4"
      >
        {/* Top meta bar: editorial index, category tag, verification badge */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="font-editorial tabular-nums text-[15px] font-bold tracking-wider"
              style={{ color: 'var(--accent-vermilion)' }}
            >
              {rankDisplay}
            </span>
            <span
              className="h-3 w-px"
              style={{ backgroundColor: 'var(--rule-hairline)' }}
              aria-hidden="true"
            />
            <span
              className="text-[12px] font-medium tracking-[0.08em]"
              style={{ color: 'var(--ink-muted)' }}
            >
              {item.category}
            </span>
          </div>

          {isCrossVerified ? (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide"
              style={{
                backgroundColor: 'var(--verified-bg)',
                color: 'var(--verified-ink)',
              }}
              title={`由 ${item.sources.map((s) => s.outletName).join('、')} 交叉查證`}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
              <span>{item.distinctOutletCount} 家媒體查證</span>
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] tracking-wide"
              style={{
                backgroundColor: 'var(--bg-pill)',
                color: 'var(--ink-muted)',
              }}
            >
              白名單直連
            </span>
          )}
        </div>

        {/* Headline */}
        <h2
          className="font-editorial text-[1.2rem] font-bold leading-[1.48] tracking-[0.01em] sm:text-[1.32rem]"
          style={{ color: 'var(--ink-primary)' }}
        >
          {item.title}
        </h2>

        {/* Summary Bullets (2-3 concise points) */}
        <ul
          className="mt-3 space-y-2 text-[15px] leading-[1.78] sm:text-[15.5px]"
          style={{ color: 'var(--ink-secondary)' }}
        >
          {item.summaryBullets.map((bullet, index) => (
            <li key={index} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-[0.68em] h-[5px] w-[5px] shrink-0 rounded-full"
                style={{ backgroundColor: 'var(--accent-vermilion)', opacity: 0.78 }}
              />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>

        {/* Verified Source Links — click stops propagation to open original article directly */}
        <div
          className="mt-4 flex flex-wrap items-center gap-2"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          {item.sources.map((source) => (
            <a
              key={source.refId}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              title={`${source.outletName}：${source.articleTitle}`}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] transition-colors hover:border-[var(--accent-vermilion)]"
              style={{
                backgroundColor: 'var(--bg-pill)',
                borderColor: 'var(--rule-hairline)',
                color: 'var(--ink-primary)',
              }}
            >
              <span className="font-medium">{source.outletName}</span>
              <span
                className="tabular-nums text-[11px]"
                style={{ color: 'var(--ink-muted)' }}
              >
                {formatTaiwanShortTime(source.publishedAt)}
              </span>
              <ArrowUpRight
                className="h-3.5 w-3.5 shrink-0 opacity-65"
                strokeWidth={1.75}
                style={{ color: 'var(--accent-vermilion)' }}
              />
            </a>
          ))}
        </div>

        {/* Context Expand / Collapse Trigger Hint */}
        <div
          className="mt-4 flex items-center justify-between border-t pt-2.5 text-[12px] font-medium"
          style={{
            borderColor: 'var(--rule-hairline)',
            color: isExpanded ? 'var(--accent-vermilion)' : 'var(--ink-muted)',
          }}
        >
          <span className="tracking-wide">
            {isExpanded ? '收合背景脈絡' : '點擊展開背景脈絡'}
          </span>
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-300 ${
              isExpanded ? 'rotate-180' : 'rotate-0'
            }`}
            strokeWidth={1.75}
          />
        </div>
      </div>

      {/* Expandable Background Context Drawer */}
      <div
        id={contextPanelId}
        className="context-accordion"
        data-open={isExpanded ? 'true' : 'false'}
        aria-hidden={!isExpanded}
      >
        <div className="context-accordion-inner">
          <div
            className="mx-3 mb-3 rounded-lg border px-4 py-3.5 sm:mx-5 sm:mb-5 sm:px-5 sm:py-4"
            style={{
              backgroundColor: 'var(--bg-context)',
              borderColor: 'var(--rule-hairline)',
            }}
          >
            <div className="mb-2 flex items-center gap-2">
              <span
                className="h-3.5 w-[2.5px] rounded-full"
                style={{ backgroundColor: 'var(--accent-vermilion)' }}
                aria-hidden="true"
              />
              <span
                className="text-[11px] font-bold tracking-[0.18em] uppercase"
                style={{ color: 'var(--accent-vermilion)' }}
              >
                背景脈絡 · CONTEXT
              </span>
            </div>

            <p
              className="text-[14.5px] leading-[1.88]"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {item.context}
            </p>

            {/* Full verified original article titles for transparency */}
            <div
              className="mt-3.5 border-t pt-2.5"
              style={{ borderColor: 'var(--rule-hairline)' }}
            >
              <p
                className="mb-1.5 text-[11px] font-medium tracking-wider"
                style={{ color: 'var(--ink-muted)' }}
              >
                原始查證報導
              </p>
              <ul className="space-y-1">
                {item.sources.map((source) => (
                  <li key={`${source.refId}-orig`} className="text-[12.5px] leading-snug">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-baseline gap-1.5 underline decoration-transparent underline-offset-4 transition-colors hover:decoration-current"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      <span
                        className="shrink-0 font-medium"
                        style={{ color: 'var(--ink-primary)' }}
                      >
                        [{source.outletName}]
                      </span>
                      <span>{source.articleTitle}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
