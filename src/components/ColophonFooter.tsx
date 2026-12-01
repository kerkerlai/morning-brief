import { ArrowLeft, ArrowRight, Download, RefreshCw, Share } from 'lucide-react';
import { useState } from 'react';
import type { MorningBrief, NewsRegion } from '../types/news';

interface ColophonFooterProps {
  brief: MorningBrief | null;
  activeRegion: NewsRegion;
  isRefreshing: boolean;
  isOffline: boolean;
  canPromptInstall: boolean;
  showIosHint: boolean;
  onSwitchRegion: (region: NewsRegion) => void;
  onRefresh: () => void;
  onInstall: () => Promise<boolean>;
}

export function ColophonFooter({
  brief,
  activeRegion,
  isRefreshing,
  isOffline,
  canPromptInstall,
  showIosHint,
  onSwitchRegion,
  onRefresh,
  onInstall,
}: ColophonFooterProps) {
  const [iosTipOpen, setIosTipOpen] = useState(false);
  const nextRegion: NewsRegion = activeRegion === 'taiwan' ? 'world' : 'taiwan';

  return (
    <footer className="mx-auto max-w-[660px] px-4 pt-4 pb-12 sm:px-6 sm:pb-16">
      {/* One-thumb section continuation button */}
      {brief && (
        <div className="mb-8 flex justify-center">
          <button
            id="switch-other-region-btn"
            type="button"
            onClick={() => onSwitchRegion(nextRegion)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border px-5 py-2.5 text-[13.5px] font-medium tracking-wide transition-colors hover:border-[var(--accent-vermilion)]"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--rule-hairline)',
              color: 'var(--ink-primary)',
            }}
          >
            {nextRegion === 'world' ? (
              <>
                <span>繼續閱讀世界 {brief.world.length} 則</span>
                <ArrowRight
                  className="h-4 w-4"
                  strokeWidth={1.75}
                  style={{ color: 'var(--accent-vermilion)' }}
                />
              </>
            ) : (
              <>
                <ArrowLeft
                  className="h-4 w-4"
                  strokeWidth={1.75}
                  style={{ color: 'var(--accent-vermilion)' }}
                />
                <span>回到台灣 {brief.taiwan.length} 則</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Editorial Colophon */}
      <div
        className="border-t pt-6 text-center"
        style={{ borderColor: 'var(--rule-hairline)' }}
      >
        <p
          className="font-editorial text-[14px] font-medium tracking-[0.14em]"
          style={{ color: 'var(--ink-secondary)' }}
        >
          早安三分鐘 · 祝你有清醒而美好的一天
        </p>

        <p
          className="mx-auto mt-2 max-w-[460px] text-[12px] leading-relaxed"
          style={{ color: 'var(--ink-muted)' }}
        >
          每日台灣時間 06:30 自動更新。所有連結均來自白名單媒體 RSS 並經 HTTP 200
          直連驗證，由系統反查對應原網址，杜絕 AI 臆造連結。
        </p>

        {brief && (
          <p
            className="mt-1.5 tabular-nums text-[11px]"
            style={{ color: 'var(--ink-muted)' }}
          >
            本期掃描 {brief.generator.feedCount} 組白名單來源 · 驗證{' '}
            {brief.generator.totalVerifiedUrls} 筆有效連結
          </p>
        )}

        {/* Action controls: refresh + PWA install */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            id="refresh-brief-btn"
            type="button"
            disabled={isRefreshing || isOffline}
            onClick={onRefresh}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
            style={{
              borderColor: 'var(--rule-hairline)',
              backgroundColor: 'var(--bg-card)',
              color: 'var(--ink-secondary)',
            }}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              strokeWidth={1.75}
            />
            <span>{isRefreshing ? '檢查更新中…' : '檢查最新晨報'}</span>
          </button>

          {canPromptInstall && (
            <button
              id="pwa-install-btn"
              type="button"
              onClick={() => void onInstall()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-vermilion)' }}
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.85} />
              <span>加入主畫面</span>
            </button>
          )}

          {showIosHint && (
            <button
              id="ios-install-hint-btn"
              type="button"
              onClick={() => setIosTipOpen((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-medium"
              style={{
                borderColor: 'var(--rule-hairline)',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--ink-secondary)',
              }}
            >
              <Share className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>加入 iPhone 主畫面</span>
            </button>
          )}
        </div>

        {iosTipOpen && showIosHint && (
          <p
            className="mx-auto mt-3 max-w-[340px] rounded-lg border px-3 py-2 text-[12px] leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-context)',
              borderColor: 'var(--rule-hairline)',
              color: 'var(--ink-secondary)',
            }}
          >
            點擊 Safari 底部「分享」圖示，再選擇「加入主畫面」，即可像原生 App 一樣離線閱讀早報。
          </p>
        )}
      </div>
    </footer>
  );
}
