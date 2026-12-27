interface TemporalPlainDateLike {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly dayOfWeek: number;
  add(duration: { days: number }): TemporalPlainDateLike;
  subtract(duration: { days: number }): TemporalPlainDateLike;
  equals(other: TemporalPlainDateLike): boolean;
  toString(): string;
}

interface TemporalNamespaceLike {
  PlainDate: {
    from(input: string | { year: number; month: number; day: number }): TemporalPlainDateLike;
    compare(a: TemporalPlainDateLike, b: TemporalPlainDateLike): number;
  };
  Now: {
    plainDateISO(): TemporalPlainDateLike;
    plainTimeISO(): { hour: number; minute: number };
  };
}

declare global {
  // eslint-disable-next-line no-var
  var Temporal: TemporalNamespaceLike | undefined;
}

let initPromise: Promise<void> | null = null;

/**
 * Ensures `globalThis.Temporal` is available, conditionally loading
 * `temporal-polyfill` only when native Temporal support is absent.
 */
export function initTemporal(): Promise<void> {
  if (typeof globalThis.Temporal !== 'undefined') {
    return Promise.resolve();
  }
  if (!initPromise) {
    initPromise = import('temporal-polyfill').then((mod) => {
      globalThis.Temporal = mod.Temporal as unknown as TemporalNamespaceLike;
    });
  }
  return initPromise;
}

function getTemporal(): TemporalNamespaceLike {
  if (typeof globalThis.Temporal === 'undefined') {
    throw new Error('Temporal API not initialized yet. Call initTemporal() before rendering.');
  }
  return globalThis.Temporal;
}

export function getTodayIso(): string {
  return getTemporal().Now.plainDateISO().toString();
}

export function getCurrentHourMinute(): { hour: number; minute: number; text: string } {
  const t = getTemporal().Now.plainTimeISO();
  const hh = String(t.hour).padStart(2, '0');
  const mm = String(t.minute).padStart(2, '0');
  return { hour: t.hour, minute: t.minute, text: `${hh}:${mm}` };
}

export function shiftIsoDate(iso: string, deltaDays: number): string {
  const T = getTemporal();
  const pd = T.PlainDate.from(iso);
  return deltaDays >= 0 ? pd.add({ days: deltaDays }).toString() : pd.subtract({ days: -deltaDays }).toString();
}

export function getLastNDates(endIso: string, count: number): string[] {
  const T = getTemporal();
  const end = T.PlainDate.from(endIso);
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    result.push(end.subtract({ days: i }).toString());
  }
  return result;
}

export function isTodayIso(iso: string): boolean {
  const T = getTemporal();
  return T.PlainDate.from(iso).equals(T.Now.plainDateISO());
}

export function isYesterdayIso(iso: string): boolean {
  const T = getTemporal();
  return T.PlainDate.from(iso).equals(T.Now.plainDateISO().subtract({ days: 1 }));
}

export function isFutureIso(iso: string): boolean {
  const T = getTemporal();
  return T.PlainDate.compare(T.PlainDate.from(iso), T.Now.plainDateISO()) > 0;
}

const WEEKDAYS_SHORT_CS = ['po', 'út', 'st', 'čt', 'pá', 'so', 'ne'] as const;
const WEEKDAYS_FULL_CS = [
  'pondělí',
  'úterý',
  'středa',
  'čtvrtek',
  'pátek',
  'sobota',
  'neděle',
] as const;
const MONTHS_GENITIVE_CS = [
  'ledna',
  'února',
  'března',
  'dubna',
  'května',
  'června',
  'července',
  'srpna',
  'září',
  'října',
  'listopadu',
  'prosince',
] as const;

export function getWeekdayShortCs(iso: string): string {
  const pd = getTemporal().PlainDate.from(iso);
  return WEEKDAYS_SHORT_CS[pd.dayOfWeek - 1] ?? '';
}

export function formatCzechShortDate(iso: string): string {
  const pd = getTemporal().PlainDate.from(iso);
  return `${pd.day}. ${pd.month}.`;
}

export function formatCzechFullDate(iso: string): { label: string; subtitle: string } {
  const pd = getTemporal().PlainDate.from(iso);
  const weekdayFull = WEEKDAYS_FULL_CS[pd.dayOfWeek - 1] ?? '';
  const monthGen = MONTHS_GENITIVE_CS[pd.month - 1] ?? '';
  const dateText = `${pd.day}. ${monthGen}`;

  if (isTodayIso(iso)) {
    return { label: `Dnes, ${dateText}`, subtitle: weekdayFull };
  }
  if (isYesterdayIso(iso)) {
    return { label: `Včera, ${dateText}`, subtitle: weekdayFull };
  }
  const capitalized = weekdayFull.charAt(0).toUpperCase() + weekdayFull.slice(1);
  return { label: `${capitalized}, ${dateText}`, subtitle: String(pd.year) };
}

export function getWeekStartIso(iso: string): string {
  const pd = getTemporal().PlainDate.from(iso);
  const offset = pd.dayOfWeek - 1; // Monday = 1 -> 0
  return offset === 0 ? iso : pd.subtract({ days: offset }).toString();
}

export function formatNumberCs(value: number, maxDigits = 0): string {
  return new Intl.NumberFormat('cs-CZ', {
    maximumFractionDigits: maxDigits,
    minimumFractionDigits: 0,
  }).format(value);
}

export function suggestMealSlotNow(): 'snidane' | 'obed' | 'vecere' | 'svacina' {
  const { hour } = getCurrentHourMinute();
  if (hour >= 5 && hour < 10) return 'snidane';
  if (hour >= 11 && hour < 14) return 'obed';
  if (hour >= 17 && hour < 22) return 'vecere';
  return 'svacina';
}
