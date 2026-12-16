const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const time = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

export const formatDateTime = (value: string | null | undefined) =>
  value ? dateTime.format(new Date(value)) : '-';

export const formatTime = (value: string) => time.format(new Date(value));

/** "3 hours", "2 days": the pause between two messages. */
export function formatGap(ms: number) {
  const minutes = Math.round(ms / 60_000);

  if (minutes < 60) return `${minutes} min`;

  const hours = Math.round(minutes / 60);

  if (hours < 24) return `${hours} h`;

  return `${Math.round(hours / 24)} d`;
}

/** Cents as dollars: "$16", "$9.99". */
export function formatMoney(cents: number) {
  return '$' + (cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2));
}
