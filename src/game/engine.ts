import { createSeededRng, type SeededRng } from './prng';
import type {
  CellCoord,
  ChainStep,
  Grid,
  HitEffect,
  RelicId,
  Tile,
  TileType,
  TurnResolution,
  WaveConfig,
} from './types';

export const GRID_SIZE = 6;
export const TOTAL_WAVES = 3;

export const WAVE_CONFIGS: readonly WaveConfig[] = [
  {
    waveNumber: 1,
    title: 'Perimeter Breach',
    baseTurns: 10,
    targetScore: 550,
    minHp: 1,
    maxHp: 2,
    clearBonus: 250,
  },
  {
    waveNumber: 2,
    title: 'Core Surge',
    baseTurns: 10,
    targetScore: 1000,
    minHp: 2,
    maxHp: 3,
    clearBonus: 400,
  },
  {
    waveNumber: 3,
    title: 'Apex Protocol',
    baseTurns: 10,
    targetScore: 1550,
    minHp: 2,
    maxHp: 4,
    clearBonus: 650,
  },
] as const;

export function getWaveConfig(waveNumber: number): WaveConfig {
  return WAVE_CONFIGS[Math.min(Math.max(waveNumber - 1, 0), WAVE_CONFIGS.length - 1)];
}

export function getWaveMaxTurns(waveNumber: number, relics: readonly RelicId[]): number {
  const config = getWaveConfig(waveNumber);
  return config.baseTurns + (relics.includes('temporal_cell') ? 2 : 0);
}

export function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.map((tile) => ({ ...tile })));
}

export function countAliveTiles(grid: Grid): number {
  let count = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c].alive) count++;
    }
  }
  return count;
}

/**
 * Generates a deterministic 6x6 board for a given seed and wave.
 * Guarantees balanced elemental distribution so every daily puzzle has strong chain potential.
 */
export function generateWaveGrid(seedKey: string, waveNumber: number): Grid {
  const config = getWaveConfig(waveNumber);
  const rng = createSeededRng(`${seedKey}::grid::wave-${waveNumber}`);

  // Guaranteed balanced bag of 36 tiles: 10 Fire, 8 Ice, 9 Lightning, 9 Neutral
  const typeBag: TileType[] = [
    ...Array<TileType>(10).fill('fire'),
    ...Array<TileType>(8).fill('ice'),
    ...Array<TileType>(9).fill('lightning'),
    ...Array<TileType>(9).fill('neutral'),
  ];
  const shuffledTypes = rng.shuffle(typeBag);

  const grid: Grid = [];
  let idx = 0;
  for (let row = 0; row < GRID_SIZE; row++) {
    const rowTiles: Tile[] = [];
    for (let col = 0; col < GRID_SIZE; col++) {
      const type = shuffledTypes[idx++];
      // Slight bias toward lower HP on wave 1, higher HP on wave 3
      const roll = rng.next();
      let hp = config.minHp;
      if (config.maxHp > config.minHp) {
        const span = config.maxHp - config.minHp;
        hp = config.minHp + Math.floor(Math.pow(roll, 1.15) * (span + 1));
        if (hp > config.maxHp) hp = config.maxHp;
      }

      rowTiles.push({
        id: `w${waveNumber}-${row}-${col}`,
        row,
        col,
        type,
        hp,
        maxHp: hp,
        frozen: false,
        alive: true,
      });
    }
    grid.push(rowTiles);
  }

  return grid;
}

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE;
}

/**
 * Returns the cells affected by a tile's elemental trigger.
 */
export function getElementalTargets(
  type: TileType,
  row: number,
  col: number,
  relics: readonly RelicId[],
): CellCoord[] {
  const targets: CellCoord[] = [];
  const seen = new Set<string>();
  const add = (r: number, c: number) => {
    if (!inBounds(r, c)) return;
    const key = `${r},${c}`;
    if (!seen.has(key)) {
      seen.add(key);
      targets.push({ row: r, col: c });
    }
  };

  if (type === 'fire') {
    const radius = relics.includes('pyroclast_core') ? 2 : 1;
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        add(row + dr, col + dc);
      }
    }
  } else if (type === 'ice') {
    add(row, col);
    const ortho: ReadonlyArray<[number, number]> = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of ortho) {
      add(row + dr, col + dc);
    }
    if (relics.includes('permafrost')) {
      const diag: ReadonlyArray<[number, number]> = [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ];
      for (const [dr, dc] of diag) {
        add(row + dr, col + dc);
      }
    }
  } else if (type === 'lightning') {
    for (let c = 0; c < GRID_SIZE; c++) {
      add(row, c);
    }
    if (relics.includes('cross_circuit')) {
      for (let r = 0; r < GRID_SIZE; r++) {
        add(r, col);
      }
    }
  } else {
    // Neutral tile
    add(row, col);
    if (relics.includes('kinetic_shatter')) {
      add(row - 1, col);
      add(row + 1, col);
      add(row, col - 1);
      add(row, col + 1);
    }
  }

  return targets;
}

/**
 * Preview cells highlighted when hovering a tile on the canvas.
 */
export function getPreviewTargets(
  grid: Grid,
  row: number,
  col: number,
  relics: readonly RelicId[],
): CellCoord[] {
  if (!inBounds(row, col)) return [];
  const tile = grid[row][col];
  if (!tile.alive) return [];
  return getElementalTargets(tile.type, row, col, relics);
}

interface QueuedTrigger {
  row: number;
  col: number;
  type: TileType;
  isDirectClick: boolean;
}

/**
 * Resolves a single player click and all resulting chain reactions deterministically.
 */
export function resolveTurn(
  inputGrid: Grid,
  clickRow: number,
  clickCol: number,
  relics: readonly RelicId[],
  turnSeed: string,
): TurnResolution {
  const grid = cloneGrid(inputGrid);
  const clicked = grid[clickRow]?.[clickCol];

  if (!clicked || !clicked.alive) {
    return {
      steps: [],
      nextGrid: grid,
      scoreGained: 0,
      maxCombo: 0,
      destroyedCount: 0,
      remainingAlive: countAliveTiles(grid),
    };
  }

  const rng: SeededRng = createSeededRng(turnSeed);
  const hasOverclock = relics.includes('overclock_trigger');
  const hasPermafrost = relics.includes('permafrost');
  const hasChainAmp = relics.includes('chain_amplifier');
  const hasScoreMult = relics.includes('score_multiplier');
  const hasThermalShock = relics.includes('thermal_shock');
  const hasStaticDischarge = relics.includes('static_discharge');
  const hasVolatileShards = relics.includes('volatile_shards');
  const hasSuperconductor = relics.includes('superconductor');
  const hasKineticShatter = relics.includes('kinetic_shatter');

  const steps: ChainStep[] = [];
  const detonated = new Set<string>();
  const queue: QueuedTrigger[] = [
    {
      row: clickRow,
      col: clickCol,
      type: clicked.type,
      isDirectClick: true,
    },
  ];
  detonated.add(`${clickRow},${clickCol}`);

  let comboCount = 0;
  let totalScore = 0;
  let totalDestroyed = 0;

  const applyDamage = (
    target: Tile,
    rawDamage: number,
    sourceType: TileType,
    isIceEffect: boolean,
    currentCombo: number,
    hitsOut: HitEffect[],
    newlyDestroyed: Tile[],
  ) => {
    if (!target.alive) return;

    const wasFrozen = target.frozen;
    let finalDamage = rawDamage;

    if (wasFrozen) {
      const mult = hasPermafrost ? 3 : 2;
      finalDamage *= mult;
      if (sourceType === 'fire' && hasThermalShock) {
        finalDamage += 2;
      }
      // Consume freeze after amplifying damage
      target.frozen = false;
    }

    target.hp = Math.max(0, target.hp - finalDamage);
    const destroyed = target.hp === 0;

    let appliedFreeze = false;
    if (!destroyed && isIceEffect) {
      target.frozen = true;
      appliedFreeze = true;
    }

    if (destroyed) {
      target.alive = false;
      target.frozen = false;
      totalDestroyed++;
      newlyDestroyed.push(target);
    }

    const basePoints = destroyed
      ? target.type === 'neutral'
        ? 45
        : 30
      : 10;
    const comboFactor = 1 + (currentCombo - 1) * 0.25;
    const points = Math.round(basePoints * comboFactor);
    totalScore += points;

    hitsOut.push({
      row: target.row,
      col: target.col,
      damage: finalDamage,
      wasFrozen,
      appliedFreeze,
      destroyed,
      points,
    });
  };

  while (queue.length > 0) {
    const trigger = queue.shift()!;
    comboCount++;

    const hits: HitEffect[] = [];
    const newlyDestroyed: Tile[] = [];
    const extraArcs: Array<{ from: CellCoord; to: CellCoord }> = [];

    const chainBonus = hasChainAmp ? Math.floor((comboCount - 1) / 3) : 0;
    const affectedCells = getElementalTargets(
      trigger.type,
      trigger.row,
      trigger.col,
      relics,
    );

    if (trigger.type === 'neutral') {
      const target = grid[trigger.row][trigger.col];
      if (trigger.isDirectClick && target.alive) {
        // Neutral takes extra direct kinetic damage (2 base, 4 with Overclock)
        const dmg = (hasOverclock ? 4 : 2) + chainBonus;
        applyDamage(target, dmg, 'neutral', false, comboCount, hits, newlyDestroyed);
      }
      // Kinetic Shatter splashes to orthogonal neighbors on detonation or destroy
      if (hasKineticShatter && (!target.alive || !trigger.isDirectClick)) {
        const ortho = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ];
        for (const [dr, dc] of ortho) {
          const nr = trigger.row + dr;
          const nc = trigger.col + dc;
          if (inBounds(nr, nc) && grid[nr][nc].alive) {
            applyDamage(
              grid[nr][nc],
              1 + chainBonus,
              'neutral',
              false,
              comboCount,
              hits,
              newlyDestroyed,
            );
          }
        }
      }
    } else {
      for (const cell of affectedCells) {
        const target = grid[cell.row][cell.col];
        if (!target.alive) continue;

        const isSelfDirect =
          trigger.isDirectClick &&
          cell.row === trigger.row &&
          cell.col === trigger.col;

        let dmg = 1 + chainBonus;
        if (trigger.type === 'lightning' && hasSuperconductor) {
          dmg += 1;
        }
        if (isSelfDirect && hasOverclock) {
          dmg *= 2;
        }

        applyDamage(
          target,
          dmg,
          trigger.type,
          trigger.type === 'ice',
          comboCount,
          hits,
          newlyDestroyed,
        );
      }
    }

    // Static Discharge relic: direct click zaps 2 random alive tiles
    if (trigger.isDirectClick && hasStaticDischarge) {
      const aliveCandidates: Tile[] = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (grid[r][c].alive) aliveCandidates.push(grid[r][c]);
        }
      }
      const zapped = rng.shuffle(aliveCandidates).slice(0, 2);
      for (const target of zapped) {
        extraArcs.push({
          from: { row: trigger.row, col: trigger.col },
          to: { row: target.row, col: target.col },
        });
        applyDamage(
          target,
          1 + chainBonus,
          'lightning',
          false,
          comboCount,
          hits,
          newlyDestroyed,
        );
      }
    }

    // Volatile Shards relic: each destroyed tile splashes 1 damage to 1 adjacent alive tile
    if (hasVolatileShards && newlyDestroyed.length > 0) {
      const shardSources = [...newlyDestroyed];
      for (const dead of shardSources) {
        const neighbors: Tile[] = [];
        for (const [dr, dc] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]) {
          const nr = dead.row + dr;
          const nc = dead.col + dc;
          if (inBounds(nr, nc) && grid[nr][nc].alive) {
            neighbors.push(grid[nr][nc]);
          }
        }
        if (neighbors.length > 0) {
          const shardTarget = rng.pick(neighbors);
          extraArcs.push({
            from: { row: dead.row, col: dead.col },
            to: { row: shardTarget.row, col: shardTarget.col },
          });
          applyDamage(
            shardTarget,
            1,
            'neutral',
            false,
            comboCount,
            hits,
            newlyDestroyed,
          );
        }
      }
    }

    // Queue chain detonations for any newly destroyed tiles that haven't detonated yet
    for (const dead of newlyDestroyed) {
      const key = `${dead.row},${dead.col}`;
      if (!detonated.has(key)) {
        // Neutral only chains if Kinetic Shatter is owned
        if (dead.type === 'neutral' && !hasKineticShatter) {
          detonated.add(key);
          continue;
        }
        detonated.add(key);
        queue.push({
          row: dead.row,
          col: dead.col,
          type: dead.type,
          isDirectClick: false,
        });
      }
    }

    steps.push({
      stepIndex: steps.length,
      sourceRow: trigger.row,
      sourceCol: trigger.col,
      sourceType: trigger.type,
      isDirectClick: trigger.isDirectClick,
      comboCount,
      hits,
      affectedCells,
      extraArcs,
      gridSnapshot: cloneGrid(grid),
    });
  }

  // Overdrive Ledger relic: +35% bonus score on 4+ chain reactions
  if (hasScoreMult && comboCount >= 4) {
    totalScore = Math.round(totalScore * 1.35);
  }

  return {
    steps,
    nextGrid: grid,
    scoreGained: totalScore,
    maxCombo: comboCount,
    destroyedCount: totalDestroyed,
    remainingAlive: countAliveTiles(grid),
  };
}
