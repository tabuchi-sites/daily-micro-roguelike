import { TRANSLATIONS, type Locale } from './i18n';
import type { RunResult } from './types';

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

/**
 * Generates a spoiler-free Wordle-style emoji summary for sharing.
 * Does NOT reveal relic choices or tile layouts.
 */
export function buildShareText(result: RunResult, locale: Locale = 'en'): string {
  const t = TRANSLATIONS[locale].share;
  const header =
    result.mode === 'daily' ? t.dailyTitle(result.dailyNumber) : t.practiceTitle;

  const statusBadge = result.victory ? t.cleared : t.defeated;

  const waveLines = result.waves.map((wave) => {
    const totalPips = 5;
    const efficiency = wave.passed
      ? Math.max(
          1,
          Math.min(
            totalPips,
            Math.round(((wave.maxTurns - wave.turnsUsed + 1) / wave.maxTurns) * totalPips),
          ),
        )
      : 0;

    let blocks: string;
    if (!wave.passed) {
      const progressRatio = Math.min(1, wave.score / Math.max(1, wave.targetScore));
      const filled = Math.round(progressRatio * totalPips);
      blocks = '🟧'.repeat(filled) + '⬛'.repeat(totalPips - filled);
    } else if (wave.boardCleared) {
      blocks = '🟩'.repeat(totalPips);
    } else {
      blocks = '🟦'.repeat(efficiency) + '⬜'.repeat(totalPips - efficiency);
    }

    const clearTag = wave.boardCleared ? ' ★' : '';
    return `W${wave.waveNumber} ${blocks}${clearTag}`;
  });

  // Pad unreached waves on early defeat
  for (let w = result.waves.length + 1; w <= 3; w++) {
    waveLines.push(`W${w} ⬛⬛⬛⬛⬛`);
  }

  return [
    `${header} • ${statusBadge}`,
    ...waveLines,
    `${t.score}: ${result.totalScore.toLocaleString()} | ${t.maxCombo}: x${result.bestCombo} | ${t.time}: ${formatDuration(result.elapsedSeconds)}`,
  ].join('\n');
}
