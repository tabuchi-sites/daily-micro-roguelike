import { describe, expect, it } from 'vitest';
import {
  GRID_SIZE,
  generateWaveGrid,
  getElementalTargets,
  resolveTurn,
} from '../engine';
import { createSeededRng, getDailyNumber } from '../prng';
import { draftRelics, RELIC_POOL } from '../relics';
import { TRANSLATIONS, type Locale } from '../i18n';
import { buildShareText } from '../share';
import type { Grid, RunResult, Tile } from '../types';

function makeUniformGrid(type: Tile['type'], hp: number): Grid {
  const grid: Grid = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const row: Tile[] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      row.push({
        id: `t-${r}-${c}`,
        row: r,
        col: c,
        type,
        hp,
        maxHp: hp,
        frozen: false,
        alive: true,
      });
    }
    grid.push(row);
  }
  return grid;
}

describe('PRNG & Daily determinism', () => {
  it('produces identical sequences for the same YYYY-MM-DD seed', () => {
    const a = createSeededRng('2026-12-20');
    const b = createSeededRng('2026-12-20');
    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('generates identical grids and relic drafts for the same date', () => {
    const g1 = generateWaveGrid('2026-12-20', 1);
    const g2 = generateWaveGrid('2026-12-20', 1);
    expect(g1).toEqual(g2);

    const r1 = draftRelics('2026-12-20', 1, []);
    const r2 = draftRelics('2026-12-20', 1, []);
    expect(r1).toEqual(r2);
    expect(r1).toHaveLength(3);
  });

  it('computes sequential daily challenge numbers', () => {
    expect(getDailyNumber('2026-12-20')).toBe(1);
    expect(getDailyNumber('2026-12-21')).toBe(2);
  });
});

describe('Chain reaction engine', () => {
  it('expands fire blast radius from 3x3 to 5x5 with Pyroclast Core', () => {
    const base = getElementalTargets('fire', 3, 3, []);
    const expanded = getElementalTargets('fire', 3, 3, ['pyroclast_core']);
    expect(base).toHaveLength(9);
    expect(expanded).toHaveLength(25);
  });

  it('freezes neighbors on Ice hit and doubles next damage', () => {
    const grid = makeUniformGrid('neutral', 3);
    grid[2][2].type = 'ice';

    const turn1 = resolveTurn(grid, 2, 2, [], 'seed-1');
    expect(turn1.nextGrid[2][3].frozen).toBe(true);
    expect(turn1.nextGrid[2][3].hp).toBe(2);

    // Hit frozen neighbor directly (neutral takes 2 base * 2x frozen = 4 -> destroyed)
    const turn2 = resolveTurn(turn1.nextGrid, 2, 3, [], 'seed-2');
    expect(turn2.nextGrid[2][3].alive).toBe(false);
    expect(turn2.steps[0].hits[0].wasFrozen).toBe(true);
    expect(turn2.steps[0].hits[0].damage).toBe(4);
  });

  it('triggers cascading chain reactions across 1-HP fire tiles without infinite loops', () => {
    const grid = makeUniformGrid('fire', 1);
    const res = resolveTurn(grid, 0, 0, [], 'chain-seed');
    expect(res.remainingAlive).toBe(0);
    expect(res.destroyedCount).toBe(36);
    expect(res.maxCombo).toBe(36);
    expect(res.scoreGained).toBeGreaterThan(0);
  });

  it('strikes full row for Lightning and row+col with Cross-Circuit', () => {
    const base = getElementalTargets('lightning', 2, 2, []);
    const cross = getElementalTargets('lightning', 2, 2, ['cross_circuit']);
    expect(base).toHaveLength(6);
    expect(cross).toHaveLength(11);
  });
});

describe('Spoiler-free share summary', () => {
  it('formats share text without leaking relic names', () => {
    const result: RunResult = {
      dateKey: '2026-12-20',
      dailyNumber: 1,
      mode: 'daily',
      victory: true,
      totalScore: 4120,
      bestCombo: 9,
      elapsedSeconds: 134,
      relicIds: ['pyroclast_core', 'cross_circuit'],
      completedAt: '2026-12-20T05:00:00.000Z',
      waves: [
        {
          waveNumber: 1,
          score: 980,
          targetScore: 550,
          turnsUsed: 6,
          maxTurns: 10,
          boardCleared: true,
          passed: true,
          bestCombo: 5,
        },
        {
          waveNumber: 2,
          score: 1410,
          targetScore: 1000,
          turnsUsed: 8,
          maxTurns: 10,
          boardCleared: false,
          passed: true,
          bestCombo: 7,
        },
        {
          waveNumber: 3,
          score: 1730,
          targetScore: 1550,
          turnsUsed: 9,
          maxTurns: 10,
          boardCleared: false,
          passed: true,
          bestCombo: 9,
        },
      ],
    };

    const textEn = buildShareText(result, 'en');
    expect(textEn).toContain('Daily Micro-Roguelike #1');
    expect(textEn).toContain('4,120');
    expect(textEn).toContain('x9');
    expect(textEn).toContain('2:14');
    expect(textEn).not.toContain('Pyroclast');
    expect(textEn).not.toContain('Cross-Circuit');

    const textPt = buildShareText(result, 'pt');
    expect(textPt).toContain('VITÓRIA');
    expect(textPt).toContain('Pontos:');

    const textEs = buildShareText(result, 'es');
    expect(textEs).toContain('VICTORIA');
    expect(textEs).toContain('Tiempo:');
  });

  it('provides complete translations for all relics in EN, PT, and ES', () => {
    const locales: Locale[] = ['en', 'pt', 'es'];
    for (const locale of locales) {
      for (const relic of RELIC_POOL) {
        const entry = TRANSLATIONS[locale].relics[relic.id];
        expect(entry.name.length).toBeGreaterThan(0);
        expect(entry.description.length).toBeGreaterThan(0);
      }
    }
  });
});
