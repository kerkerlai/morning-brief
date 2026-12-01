const TAIPEI_TZ = 'Asia/Taipei';

const WEEKDAYS_ZH = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'] as const;

/**
 * Format a Date as ISO-8601 string with explicit +08:00 offset (Asia/Taipei).
 */
export function formatTaipeiIso(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: TAIPEI_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value]),
  );

  const hour = parts.hour === '24' ? '00' : parts.hour;
  return `${parts.year}-${parts.month}-${parts.day}T${hour}:${parts.minute}:${parts.second}+08:00`;
}

/**
 * Return Taiwan calendar date string (YYYY-MM-DD) and Chinese edition label (e.g. 2026年12月1日 週二).
 */
export function getTaipeiEditionInfo(date: Date = new Date()): {
  editionDate: string;
  editionLabel: string;
} {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: TAIPEI_TZ,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value]),
  );

  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);

  const weekdayMap: Record<string, (typeof WEEKDAYS_ZH)[number]> = {
    Sun: WEEKDAYS_ZH[0],
    Mon: WEEKDAYS_ZH[1],
    Tue: WEEKDAYS_ZH[2],
    Wed: WEEKDAYS_ZH[3],
    Thu: WEEKDAYS_ZH[4],
    Fri: WEEKDAYS_ZH[5],
    Sat: WEEKDAYS_ZH[6],
  };

  const weekdayZh = weekdayMap[parts.weekday] ?? '';
  const editionDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const editionLabel = `${year}年${month}月${day}日 ${weekdayZh}`.trim();

  return { editionDate, editionLabel };
}
