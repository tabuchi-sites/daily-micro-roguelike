export interface SeededRng {
  /** Returns a float in [0, 1) */
  next: () => number;
  /** Returns an integer in [min, max] inclusive */
  int: (min: number, max: number) => number;
  /** Picks one item deterministically from a non-empty array */
  pick: <T>(items: readonly T[]) => T;
  /** Returns a deterministically shuffled copy of an array */
  shuffle: <T>(items: readonly T[]) => T[];
}

/**
 * cyrb128 hash converts any string seed into four 32-bit unsigned integers.
 */
function cyrb128(str: string): [number, number, number, number] {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

/**
 * Mulberry32 fast, high-quality deterministic PRNG.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSeededRng(seedString: string): SeededRng {
  const [seed] = cyrb128(seedString);
  const rawNext = mulberry32(seed);

  const int = (min: number, max: number): number => {
    const lo = Math.ceil(min);
    const hi = Math.floor(max);
    return Math.floor(rawNext() * (hi - lo + 1)) + lo;
  };

  const pick = <T>(items: readonly T[]): T => {
    return items[Math.floor(rawNext() * items.length)];
  };

  const shuffle = <T>(items: readonly T[]): T[] => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rawNext() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  return { next: rawNext, int, pick, shuffle };
}

/**
 * Returns local calendar date formatted as YYYY-MM-DD.
 */
export function getTodayDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Epoch for Daily Challenge numbering (Day #1 = 2026-12-20).
 */
const DAILY_EPOCH_UTC = Date.UTC(2026, 11, 20);

export function getDailyNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const targetUtc = Date.UTC(y, m - 1, d);
  const diffDays = Math.floor((targetUtc - DAILY_EPOCH_UTC) / 86_400_000);
  return Math.max(1, diffDays + 1);
}

/**
 * Returns HH:MM:SS remaining until local midnight.
 */
export function getTimeUntilNextDaily(now: Date = new Date()): string {
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0,
  );
  const diffMs = Math.max(0, tomorrow.getTime() - now.getTime());
  const totalSec = Math.floor(diffMs / 1000);
  const hours = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const seconds = String(totalSec % 60).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

export function createPracticeSeed(): string {
  return `practice-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}
