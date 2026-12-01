import { Monitor, Moon, Sun } from 'lucide-react';
import type { ThemePreference } from '../hooks/useTheme';
import { formatTaiwanHourMinute } from '../utils/formatTime';

interface MastheadProps {
  editionLabel?: string;
  generatedAt?: string;
  themePreference: ThemePreference;
  resolvedDark: boolean;
  onCycleTheme: () => void;
}

const THEME_LABELS: Record<ThemePreference, string> = {
  system: '跟隨系統',
  light: '晨紙淺色',
  dark: '夜讀深色',
};

export function Masthead({
  editionLabel,
  generatedAt,
  themePreference,
  resolvedDark,
  onCycleTheme,
}: MastheadProps) {
  const updateTime = generatedAt ? formatTaiwanHourMinute(generatedAt) : '06:30';

  const ThemeIcon =
    themePreference === 'system' ? Monitor : resolvedDark ? Moon : Sun;

  return (
    <header className="mx-auto max-w-[660px] px-4 pt-5 pb-3 sm:px-6 sm:pt-7">
      {/* Top editorial metadata strip */}
      <div
        className="flex items-center justify-between gap-2 pb-2.5 text-[11.5px] tracking-wide"
        style={{ color: 'var(--ink-muted)' }}
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
          <span className="font-medium" style={{ color: 'var(--ink-secondary)' }}>
            {editionLabel ?? '每日晨報'}
          </span>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <span>台灣時間 {updateTime} 更新</span>
        </div>

        <button
          id="theme-toggle-btn"
          type="button"
          onClick={onCycleTheme}
          title={`切換外觀模式（目前：${THEME_LABELS[themePreference]}）`}
          aria-label={`切換外觀模式，目前為${THEME_LABELS[themePreference]}`}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors"
          style={{
            borderColor: 'var(--rule-hairline)',
            backgroundColor: 'var(--bg-card)',
            color: 'var(--ink-secondary)',
          }}
        >
          <ThemeIcon className="h-3.5 w-3.5" strokeWidth={1.7} />
          <span>{THEME_LABELS[themePreference]}</span>
        </button>
      </div>

      {/* Double editorial rule + Newspaper Title */}
      <div
        className="border-t-2 border-b py-4 text-center sm:py-5"
        style={{
          borderTopColor: 'var(--rule-strong)',
          borderBottomColor: 'var(--rule-hairline)',
        }}
      >
        <div className="mb-1.5 flex items-center justify-center gap-2 text-[10.5px] font-medium tracking-[0.26em] uppercase">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: 'var(--accent-vermilion)' }}
            aria-hidden="true"
          />
          <span style={{ color: 'var(--accent-vermilion)' }}>MORNING BRIEF</span>
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: 'var(--accent-vermilion)' }}
            aria-hidden="true"
          />
        </div>

        <h1
          className="font-editorial text-[1.95rem] font-black tracking-[0.14em] sm:text-[2.35rem]"
          style={{ color: 'var(--ink-primary)' }}
        >
          早安三分鐘
        </h1>

        <p
          className="mt-1.5 text-[12px] tracking-[0.06em]"
          style={{ color: 'var(--ink-muted)' }}
        >
          台灣 5 則 · 世界 5 則 · 白名單媒體查證
        </p>
      </div>
    </header>
  );
}
