import { createSeededRng } from './prng';
import type { Relic, RelicId } from './types';

export const RELIC_POOL: readonly Relic[] = [
  {
    id: 'pyroclast_core',
    name: 'Pyroclast Core',
    tag: 'FIRE',
    description: 'Fire explosions expand by +1 radius (5x5 blast zone).',
    accent: '#fb923c',
  },
  {
    id: 'overclock_trigger',
    name: 'Overclock Trigger',
    tag: 'TACTICAL',
    description: 'Your direct click each turn deals 2x base damage.',
    accent: '#f43f5e',
  },
  {
    id: 'cross_circuit',
    name: 'Cross-Circuit',
    tag: 'LIGHTNING',
    description: 'Lightning strikes both the full row and full column.',
    accent: '#facc15',
  },
  {
    id: 'permafrost',
    name: 'Permafrost Lens',
    tag: 'ICE',
    description: 'Frozen tiles take 3x damage and Ice spreads to diagonals.',
    accent: '#38bdf8',
  },
  {
    id: 'kinetic_shatter',
    name: 'Kinetic Shatter',
    tag: 'KINETIC',
    description: 'Destroying a Neutral tile deals 1 damage to orthogonal neighbors.',
    accent: '#cbd5e1',
  },
  {
    id: 'chain_amplifier',
    name: 'Chain Amplifier',
    tag: 'TACTICAL',
    description: 'Every 3rd combo step grants +1 bonus damage to all chain hits.',
    accent: '#c084fc',
  },
  {
    id: 'temporal_cell',
    name: 'Temporal Cell',
    tag: 'TACTICAL',
    description: 'Gain +2 extra turns at the start of every remaining wave.',
    accent: '#2dd4bf',
  },
  {
    id: 'score_multiplier',
    name: 'Overdrive Ledger',
    tag: 'TACTICAL',
    description: 'Chain reactions with 4+ combo award +35% bonus score.',
    accent: '#34d399',
  },
  {
    id: 'thermal_shock',
    name: 'Thermal Shock',
    tag: 'FIRE',
    description: 'Fire hits against Frozen tiles deal +2 bonus damage.',
    accent: '#f97316',
  },
  {
    id: 'static_discharge',
    name: 'Static Discharge',
    tag: 'LIGHTNING',
    description: 'Every click arcs to 2 random alive tiles for 1 damage.',
    accent: '#fde047',
  },
  {
    id: 'volatile_shards',
    name: 'Volatile Shards',
    tag: 'KINETIC',
    description: 'Destroyed tiles launch a 1-damage shard to 1 adjacent tile.',
    accent: '#e879f9',
  },
  {
    id: 'superconductor',
    name: 'Superconductor',
    tag: 'LIGHTNING',
    description: 'Lightning arcs deal +1 bonus damage to every tile in line.',
    accent: '#eab308',
  },
] as const;

export function getRelicById(id: RelicId): Relic {
  const found = RELIC_POOL.find((r) => r.id === id);
  if (!found) {
    throw new Error(`Unknown relic id: ${id}`);
  }
  return found;
}

/**
 * Deterministically drafts 3 unique relics not yet owned by the player.
 */
export function draftRelics(
  seedKey: string,
  afterWaveNumber: number,
  ownedIds: readonly RelicId[],
): Relic[] {
  const rng = createSeededRng(`${seedKey}::relics::wave-${afterWaveNumber}`);
  const available = RELIC_POOL.filter((relic) => !ownedIds.includes(relic.id));
  return rng.shuffle(available).slice(0, 3);
}
