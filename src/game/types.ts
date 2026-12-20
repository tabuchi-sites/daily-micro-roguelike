export type TileType = 'fire' | 'ice' | 'lightning' | 'neutral';

export type GameMode = 'daily' | 'practice';

export type GamePhase =
  | 'playing'
  | 'animating'
  | 'relic_draft'
  | 'victory'
  | 'defeat';

export interface Tile {
  id: string;
  row: number;
  col: number;
  type: TileType;
  hp: number;
  maxHp: number;
  frozen: boolean;
  alive: boolean;
}

export type Grid = Tile[][];

export type RelicId =
  | 'pyroclast_core'
  | 'overclock_trigger'
  | 'cross_circuit'
  | 'permafrost'
  | 'kinetic_shatter'
  | 'chain_amplifier'
  | 'temporal_cell'
  | 'score_multiplier'
  | 'thermal_shock'
  | 'static_discharge'
  | 'volatile_shards'
  | 'superconductor';

export interface Relic {
  id: RelicId;
  name: string;
  tag: 'FIRE' | 'ICE' | 'LIGHTNING' | 'KINETIC' | 'TACTICAL';
  description: string;
  accent: string;
}

export interface WaveConfig {
  waveNumber: number;
  title: string;
  baseTurns: number;
  targetScore: number;
  minHp: number;
  maxHp: number;
  clearBonus: number;
}

export interface CellCoord {
  row: number;
  col: number;
}

export interface HitEffect {
  row: number;
  col: number;
  damage: number;
  wasFrozen: boolean;
  appliedFreeze: boolean;
  destroyed: boolean;
  points: number;
}

export interface ChainStep {
  stepIndex: number;
  sourceRow: number;
  sourceCol: number;
  sourceType: TileType;
  isDirectClick: boolean;
  comboCount: number;
  hits: HitEffect[];
  affectedCells: CellCoord[];
  /** Optional extra arcs (e.g. Static Discharge or Volatile Shards) */
  extraArcs: Array<{ from: CellCoord; to: CellCoord }>;
  /** Snapshot of the grid immediately after this step */
  gridSnapshot: Grid;
}

export interface TurnResolution {
  steps: ChainStep[];
  nextGrid: Grid;
  scoreGained: number;
  maxCombo: number;
  destroyedCount: number;
  remainingAlive: number;
}

export interface WaveSummary {
  waveNumber: number;
  score: number;
  targetScore: number;
  turnsUsed: number;
  maxTurns: number;
  boardCleared: boolean;
  passed: boolean;
  bestCombo: number;
}

export interface RunResult {
  dateKey: string;
  dailyNumber: number;
  mode: GameMode;
  victory: boolean;
  totalScore: number;
  bestCombo: number;
  elapsedSeconds: number;
  waves: WaveSummary[];
  relicIds: RelicId[];
  completedAt: string;
}

export interface StoredStats {
  currentStreak: number;
  bestStreak: number;
  lastWinDateKey: string | null;
  bestDailyScore: number;
  gamesPlayed: number;
  gamesWon: number;
  dailyResults: Record<string, RunResult>;
  muted: boolean;
}
