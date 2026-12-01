interface ReadingProgressBarProps {
  progress: number;
}

export function ReadingProgressBar({ progress }: ReadingProgressBarProps) {
  return (
    <div
      className="fixed top-0 left-0 right-0 z-50 h-[2.5px] pointer-events-none"
      style={{ backgroundColor: 'var(--rule-hairline)' }}
      aria-hidden="true"
    >
      <div
        className="h-full origin-left transition-transform duration-75 ease-out"
        style={{
          backgroundColor: 'var(--accent-vermilion)',
          transform: `scaleX(${progress})`,
        }}
      />
    </div>
  );
}
