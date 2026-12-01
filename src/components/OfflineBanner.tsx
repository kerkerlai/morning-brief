import { WifiOff } from 'lucide-react';

interface OfflineBannerProps {
  isOffline: boolean;
}

export function OfflineBanner({ isOffline }: OfflineBannerProps) {
  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b px-4 py-2.5 text-center text-xs font-medium tracking-wide"
      style={{
        backgroundColor: 'var(--offline-bg)',
        color: 'var(--offline-ink)',
        borderColor: 'var(--rule-hairline)',
      }}
    >
      <div className="mx-auto flex max-w-[660px] items-center justify-center gap-2">
        <WifiOff className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
        <span>離線閱讀模式 · 目前顯示快取的最近一期晨報內容</span>
      </div>
    </div>
  );
}
