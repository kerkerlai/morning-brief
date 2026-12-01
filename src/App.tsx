import { useCallback, useEffect, useRef, useState } from 'react';
import { ColophonFooter } from './components/ColophonFooter';
import { Masthead } from './components/Masthead';
import { NewsCard } from './components/NewsCard';
import { OfflineBanner } from './components/OfflineBanner';
import { ReadingProgressBar } from './components/ReadingProgressBar';
import { RegionTabs } from './components/RegionTabs';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useScrollProgress } from './hooks/useScrollProgress';
import { useSwipeTabs } from './hooks/useSwipeTabs';
import { useTheme } from './hooks/useTheme';
import { MorningBriefSchema, type MorningBrief, type NewsRegion } from './types/news';

const DATA_URL = `${import.meta.env.BASE_URL}data/latest.json`;

function LoadingSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="載入今日晨報中">
      {[1, 2, 3].map((idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--rule-hairline)',
          }}
        >
          <div className="mb-3 flex items-center justify-between">
            <div
              className="h-4 w-20 rounded"
              style={{ backgroundColor: 'var(--bg-pill)' }}
            />
            <div
              className="h-4 w-24 rounded-full"
              style={{ backgroundColor: 'var(--bg-pill)' }}
            />
          </div>
          <div
            className="h-6 w-11/12 rounded"
            style={{ backgroundColor: 'var(--bg-pill)' }}
          />
          <div className="mt-4 space-y-2.5">
            <div
              className="h-4 w-full rounded"
              style={{ backgroundColor: 'var(--bg-pill)' }}
            />
            <div
              className="h-4 w-5/6 rounded"
              style={{ backgroundColor: 'var(--bg-pill)' }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function App() {
  const [brief, setBrief] = useState<MorningBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeRegion, setActiveRegion] = useState<NewsRegion>('taiwan');
  const [slideDirection, setSlideDirection] = useState<'left' | 'right' | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const feedAnchorRef = useRef<HTMLDivElement | null>(null);
  const isOnline = useOnlineStatus();
  const isOffline = !isOnline;
  const { preference, resolvedDark, cycleTheme } = useTheme();
  const { canPromptInstall, showIosHint, triggerInstall } = usePwaInstall();
  const scrollProgress = useScrollProgress(activeRegion);

  const loadBrief = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMessage(null);

    try {
      const response = await fetch(DATA_URL, {
        cache: isManualRefresh ? 'no-cache' : 'default',
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`無法載入晨報資料（HTTP ${response.status}）`);
      }

      const rawJson: unknown = await response.json();
      const validated = MorningBriefSchema.parse(rawJson);
      setBrief(validated);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : '載入晨報時發生未知錯誤，請稍後再試。';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadBrief(false);
  }, [loadBrief]);

  const switchRegion = useCallback(
    (next: NewsRegion) => {
      if (next === activeRegion) return;
      setSlideDirection(next === 'world' ? 'right' : 'left');
      setActiveRegion(next);

      // Keep commuter scroll position aligned with the top of the news feed
      if (feedAnchorRef.current) {
        const anchorTop =
          feedAnchorRef.current.getBoundingClientRect().top + window.scrollY - 64;
        if (window.scrollY > anchorTop) {
          window.scrollTo({ top: Math.max(0, anchorTop), behavior: 'smooth' });
        }
      }
    },
    [activeRegion],
  );

  // Desktop keyboard navigation between Taiwan and World tabs
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLElement &&
        (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (event.key === 'ArrowRight' && activeRegion === 'taiwan') {
        switchRegion('world');
      } else if (event.key === 'ArrowLeft' && activeRegion === 'world') {
        switchRegion('taiwan');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeRegion, switchRegion]);

  const { dragOffset, swipeHandlers } = useSwipeTabs({
    canSwipeLeft: activeRegion === 'taiwan',
    canSwipeRight: activeRegion === 'world',
    onSwipeLeft: () => switchRegion('world'),
    onSwipeRight: () => switchRegion('taiwan'),
  });

  const toggleCard = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const currentItems = brief ? brief[activeRegion] : [];
  const slideAnimClass =
    slideDirection === 'right'
      ? 'animate-feed-right'
      : slideDirection === 'left'
        ? 'animate-feed-left'
        : '';

  return (
    <div className="min-h-dvh">
      <ReadingProgressBar progress={scrollProgress} />
      <OfflineBanner isOffline={isOffline} />

      <Masthead
        editionLabel={brief?.editionLabel}
        generatedAt={brief?.generatedAt}
        themePreference={preference}
        resolvedDark={resolvedDark}
        onCycleTheme={cycleTheme}
      />

      <RegionTabs
        activeRegion={activeRegion}
        taiwanCount={brief?.taiwan.length ?? 5}
        worldCount={brief?.world.length ?? 5}
        onSelect={switchRegion}
      />

      <main
        id="panel-news-feed"
        role="tabpanel"
        aria-labelledby={activeRegion === 'taiwan' ? 'tab-taiwan' : 'tab-world'}
        className="mx-auto max-w-[660px] px-4 pt-5 pb-4 sm:px-6 sm:pt-6"
        {...swipeHandlers}
      >
        <div ref={feedAnchorRef} aria-hidden="true" />

        {loading && !brief ? (
          <LoadingSkeleton />
        ) : errorMessage && !brief ? (
          <div
            className="rounded-xl border p-6 text-center"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--rule-hairline)',
            }}
          >
            <p
              className="font-editorial text-lg font-bold"
              style={{ color: 'var(--ink-primary)' }}
            >
              暫時無法讀取今日晨報
            </p>
            <p className="mt-2 text-sm" style={{ color: 'var(--ink-muted)' }}>
              {isOffline
                ? '目前處於離線狀態且本機尚未建立快取，請於連線後重新整理一次。'
                : errorMessage}
            </p>
            <button
              type="button"
              onClick={() => void loadBrief(true)}
              className="mt-4 cursor-pointer rounded-full px-4 py-2 text-sm font-medium text-white"
              style={{ backgroundColor: 'var(--accent-vermilion)' }}
            >
              重新嘗試載入
            </button>
          </div>
        ) : (
          <div
            key={activeRegion}
            className={`space-y-4 sm:space-y-5 ${slideAnimClass}`}
            style={{
              transform: dragOffset !== 0 ? `translateX(${dragOffset}px)` : undefined,
              transition: dragOffset === 0 ? 'transform 200ms ease-out' : 'none',
            }}
          >
            {currentItems.map((item) => (
              <NewsCard
                key={item.id}
                item={item}
                isExpanded={expandedIds.has(item.id)}
                onToggle={toggleCard}
              />
            ))}
          </div>
        )}
      </main>

      <ColophonFooter
        brief={brief}
        activeRegion={activeRegion}
        isRefreshing={refreshing}
        isOffline={isOffline}
        canPromptInstall={canPromptInstall}
        showIosHint={showIosHint}
        onSwitchRegion={switchRegion}
        onRefresh={() => void loadBrief(true)}
        onInstall={triggerInstall}
      />
    </div>
  );
}

export default App;
