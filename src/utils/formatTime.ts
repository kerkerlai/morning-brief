const TAIPEI_TZ = 'Asia/Taipei';

/**
 * Format an ISO timestamp in Taiwan time (MM/DD HH:mm) for source badges.
 */
export function formatTaiwanShortTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: TAIPEI_TZ,
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((p) => [p.type, p.value]),
  );
  const hour = parts.hour === '24' ? '00' : parts.hour;
  return `${parts.month}/${parts.day} ${hour}:${parts.minute}`;
}

/**
 * Format the brief's generation time in Taiwan time (HH:mm).
 */
export function formatTaiwanHourMinute(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '06:30';

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: TAIPEI_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((p) => [p.type, p.value]),
  );
  const hour = parts.hour === '24' ? '00' : parts.hour;
  return `${hour}:${parts.minute}`;
}
