import { MoveHorizontal } from 'lucide-react';
import type { NewsRegion } from '../types/news';

interface RegionTabsProps {
  activeRegion: NewsRegion;
  taiwanCount: number;
  worldCount: number;
  onSelect: (region: NewsRegion) => void;
}

export function RegionTabs({
  activeRegion,
  taiwanCount,
  worldCount,
  onSelect,
}: RegionTabsProps) {
  const isWorld = activeRegion === 'world';

  return (
    <nav
      aria-label="新聞分區切換"
      className="sticky top-[2.5px] z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'var(--bg-paper-translucent)',
        borderColor: 'var(--rule-hairline)',
      }}
    >
      <div className="mx-auto max-w-[660px] px-4 sm:px-6">
        <div
          role="tablist"
          aria-label="台灣與世界新聞分頁"
          className="relative grid grid-cols-2"
        >
          <button
            id="tab-taiwan"
            role="tab"
            type="button"
            aria-selected={activeRegion === 'taiwan'}
            aria-controls="panel-news-feed"
            onClick={() => onSelect('taiwan')}
            className="flex cursor-pointer items-baseline justify-center gap-2 py-3.5 transition-colors"
            style={{
              color:
                activeRegion === 'taiwan' ? 'var(--ink-primary)' : 'var(--ink-muted)',
            }}
          >
            <span className="font-editorial text-[16px] font-bold tracking-[0.12em]">
              台灣
            </span>
            <span
              className="tabular-nums text-[12px] font-semibold"
              style={{
                color:
                  activeRegion === 'taiwan'
                    ? 'var(--accent-vermilion)'
                    : 'var(--ink-muted)',
              }}
            >
              {taiwanCount}
            </span>
          </button>

          <button
            id="tab-world"
            role="tab"
            type="button"
            aria-selected={activeRegion === 'world'}
            aria-controls="panel-news-feed"
            onClick={() => onSelect('world')}
            className="flex cursor-pointer items-baseline justify-center gap-2 py-3.5 transition-colors"
            style={{
              color:
                activeRegion === 'world' ? 'var(--ink-primary)' : 'var(--ink-muted)',
            }}
          >
            <span className="font-editorial text-[16px] font-bold tracking-[0.12em]">
              世界
            </span>
            <span
              className="tabular-nums text-[12px] font-semibold"
              style={{
                color:
                  activeRegion === 'world'
                    ? 'var(--accent-vermilion)'
                    : 'var(--ink-muted)',
              }}
            >
              {worldCount}
            </span>
          </button>

          {/* Animated vermilion active underline */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-[2.5px] w-1/2 transition-transform duration-300 ease-out"
            style={{
              transform: isWorld ? 'translateX(100%)' : 'translateX(0%)',
            }}
          >
            <span
              className="mx-auto block h-full w-20 rounded-full"
              style={{ backgroundColor: 'var(--accent-vermilion)' }}
            />
          </span>
        </div>

        {/* Subtle one-handed swipe hint */}
        <div
          className="flex items-center justify-center gap-1 pb-1.5 text-[10.5px] sm:hidden"
          style={{ color: 'var(--ink-muted)' }}
          aria-hidden="true"
        >
          <MoveHorizontal className="h-3 w-3 opacity-70" strokeWidth={1.5} />
          <span className="opacity-75">左右滑動切換台灣與世界</span>
        </div>
      </div>
    </nav>
  );
}
