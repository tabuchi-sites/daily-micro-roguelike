import type { RunResult, StoredStats } from './types';

const STORAGE_KEY = 'daily-micro-roguelike:v1';

const DEFAULT_STATS: StoredStats = {
  currentStreak: 0,
  bestStreak: 0,
  lastWinDateKey: null,
  bestDailyScore: 0,
  gamesPlayed: 0,
  gamesWon: 0,
  dailyResults: {},
  muted: false,
};

export function loadStats(): StoredStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS, dailyResults: {} };
    const parsed = JSON.parse(raw) as Partial<StoredStats>;
    return {
      ...DEFAULT_STATS,
      ...parsed,
      dailyResults: parsed.dailyResults ?? {},
    };
  } catch {
    return { ...DEFAULT_STATS, dailyResults: {} };
  }
}

export function saveStats(stats: StoredStats): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - 1));
  const py = dt.getUTCFullYear();
  const pm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const pd = String(dt.getUTCDate()).padStart(2, '0');
  return `${py}-${pm}-${pd}`;
}

export function recordDailyResult(result: RunResult): StoredStats {
  const stats = loadStats();
  if (result.mode !== 'daily') {
    return stats;
  }

  // Prevent overwriting an already completed official daily run
  if (stats.dailyResults[result.dateKey]) {
    return stats;
  }

  const nextDailyResults = {
    ...stats.dailyResults,
    [result.dateKey]: result,
  };

  // Trim history to latest 60 entries to keep storage tidy
  const keys = Object.keys(nextDailyResults).sort();
  if (keys.length > 60) {
    for (const oldKey of keys.slice(0, keys.length - 60)) {
      delete nextDailyResults[oldKey];
    }
  }

  let currentStreak = stats.currentStreak;
  let lastWinDateKey = stats.lastWinDateKey;

  if (result.victory) {
    const yesterday = getPreviousDateKey(result.dateKey);
    if (stats.lastWinDateKey === yesterday) {
      currentStreak += 1;
    } else if (stats.lastWinDateKey !== result.dateKey) {
      currentStreak = 1;
    }
    lastWinDateKey = result.dateKey;
  } else {
    currentStreak = 0;
  }

  const nextStats: StoredStats = {
    ...stats,
    currentStreak,
    bestStreak: Math.max(stats.bestStreak, currentStreak),
    lastWinDateKey,
    bestDailyScore: Math.max(stats.bestDailyScore, result.totalScore),
    gamesPlayed: stats.gamesPlayed + 1,
    gamesWon: stats.gamesWon + (result.victory ? 1 : 0),
    dailyResults: nextDailyResults,
  };

  saveStats(nextStats);
  return nextStats;
}

export function setMutedPreference(muted: boolean): StoredStats {
  const stats = loadStats();
  const next = { ...stats, muted };
  saveStats(next);
  return next;
}
