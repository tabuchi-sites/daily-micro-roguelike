import { useEffect, useRef } from 'react';
import { GRID_SIZE, getPreviewTargets } from '../game/engine';
import type { CellCoord, ChainStep, Grid, RelicId, Tile, TileType } from '../game/types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface BeamEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
}

interface CellFlash {
  row: number;
  col: number;
  color: string;
  life: number;
  maxLife: number;
}

interface GameCanvasProps {
  grid: Grid;
  relics: readonly RelicId[];
  disabled: boolean;
  activeStep: ChainStep | null;
  stepTriggerId: number;
  chainLabel: string;
  onTileClick: (row: number, col: number) => void;
}

const TILE_PALETTE: Record<
  TileType,
  { fill: string; fillDark: string; border: string; glow: string; label: string }
> = {
  fire: {
    fill: '#ea580c',
    fillDark: '#431407',
    border: '#fb923c',
    glow: 'rgba(251, 146, 60, 0.55)',
    label: 'FIRE',
  },
  ice: {
    fill: '#0284c7',
    fillDark: '#082f49',
    border: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.55)',
    label: 'ICE',
  },
  lightning: {
    fill: '#ca8a04',
    fillDark: '#422006',
    border: '#facc15',
    glow: 'rgba(250, 204, 21, 0.55)',
    label: 'BOLT',
  },
  neutral: {
    fill: '#475569',
    fillDark: '#0f172a',
    border: '#94a3b8',
    glow: 'rgba(148, 163, 184, 0.35)',
    label: 'CORE',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawElementIcon(
  ctx: CanvasRenderingContext2D,
  type: TileType,
  cx: number,
  cy: number,
  radius: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, radius * 0.16);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (type === 'fire') {
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.95);
    ctx.bezierCurveTo(
      radius * 0.65,
      -radius * 0.2,
      radius * 0.72,
      radius * 0.65,
      0,
      radius * 0.92,
    );
    ctx.bezierCurveTo(
      -radius * 0.72,
      radius * 0.65,
      -radius * 0.65,
      -radius * 0.2,
      0,
      -radius * 0.95,
    );
    ctx.fill();
  } else if (type === 'ice') {
    // 6-point crystal star
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.9);
      ctx.lineTo(0, radius * 0.9);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'lightning') {
    ctx.beginPath();
    ctx.moveTo(radius * 0.2, -radius * 0.95);
    ctx.lineTo(-radius * 0.52, radius * 0.08);
    ctx.lineTo(radius * 0.05, radius * 0.08);
    ctx.lineTo(-radius * 0.2, radius * 0.95);
    ctx.lineTo(radius * 0.55, -radius * 0.12);
    ctx.lineTo(-radius * 0.02, -radius * 0.12);
    ctx.closePath();
    ctx.fill();
  } else {
    // Neutral hexagon core
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 6;
      const px = Math.cos(angle) * radius * 0.78;
      const py = Math.sin(angle) * radius * 0.78;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function getCellMetrics(boardPx: number) {
  const pad = Math.max(8, Math.floor(boardPx * 0.025));
  const gap = Math.max(5, Math.floor(boardPx * 0.016));
  const cellSize = (boardPx - pad * 2 - gap * (GRID_SIZE - 1)) / GRID_SIZE;
  return { pad, gap, cellSize };
}

function cellCenter(row: number, col: number, boardPx: number) {
  const { pad, gap, cellSize } = getCellMetrics(boardPx);
  return {
    x: pad + col * (cellSize + gap) + cellSize / 2,
    y: pad + row * (cellSize + gap) + cellSize / 2,
  };
}

export function GameCanvas({
  grid,
  relics,
  disabled,
  activeStep,
  stepTriggerId,
  chainLabel,
  onTileClick,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const gridRef = useRef<Grid>(grid);
  const relicsRef = useRef<readonly RelicId[]>(relics);
  const disabledRef = useRef<boolean>(disabled);
  const hoverCellRef = useRef<CellCoord | null>(null);

  const particlesRef = useRef<Particle[]>([]);
  const floatsRef = useRef<FloatingText[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const beamsRef = useRef<BeamEffect[]>([]);
  const flashesRef = useRef<CellFlash[]>([]);
  const shakeRef = useRef<number>(0);
  const boardSizeRef = useRef<number>(420);

  useEffect(() => {
    gridRef.current = grid;
    relicsRef.current = relics;
    disabledRef.current = disabled;
  }, [grid, relics, disabled]);

  // Spawn visual effects whenever a new ChainStep arrives
  useEffect(() => {
    if (!activeStep) return;

    const boardPx = boardSizeRef.current;
    const { cellSize } = getCellMetrics(boardPx);
    const origin = cellCenter(activeStep.sourceRow, activeStep.sourceCol, boardPx);
    const palette = TILE_PALETTE[activeStep.sourceType];

    // Screen shake intensity scaled gently by combo
    const shakeBoost =
      activeStep.sourceType === 'fire'
        ? 5.5
        : activeStep.sourceType === 'lightning'
          ? 4.2
          : 2.8;
    shakeRef.current = Math.min(11, shakeRef.current + shakeBoost + Math.min(activeStep.comboCount * 0.5, 3));

    // Elemental primary VFX
    if (activeStep.sourceType === 'fire') {
      const hasBigRadius = relicsRef.current.includes('pyroclast_core');
      shockwavesRef.current.push({
        x: origin.x,
        y: origin.y,
        radius: cellSize * 0.35,
        maxRadius: cellSize * (hasBigRadius ? 2.65 : 1.75),
        color: '#fb923c',
        life: 0.34,
        maxLife: 0.34,
      });
    } else if (activeStep.sourceType === 'ice') {
      shockwavesRef.current.push({
        x: origin.x,
        y: origin.y,
        radius: cellSize * 0.25,
        maxRadius: cellSize * 1.45,
        color: '#38bdf8',
        life: 0.32,
        maxLife: 0.32,
      });
    } else if (activeStep.sourceType === 'lightning') {
      const left = cellCenter(activeStep.sourceRow, 0, boardPx);
      const right = cellCenter(activeStep.sourceRow, GRID_SIZE - 1, boardPx);
      beamsRef.current.push({
        x1: left.x - cellSize * 0.35,
        y1: left.y,
        x2: right.x + cellSize * 0.35,
        y2: right.y,
        color: '#facc15',
        life: 0.26,
        maxLife: 0.26,
      });
      if (relicsRef.current.includes('cross_circuit')) {
        const top = cellCenter(0, activeStep.sourceCol, boardPx);
        const bottom = cellCenter(GRID_SIZE - 1, activeStep.sourceCol, boardPx);
        beamsRef.current.push({
          x1: top.x,
          y1: top.y - cellSize * 0.35,
          x2: bottom.x,
          y2: bottom.y + cellSize * 0.35,
          color: '#facc15',
          life: 0.26,
          maxLife: 0.26,
        });
      }
    }

    // Extra relic arcs (Static Discharge / Volatile Shards)
    for (const arc of activeStep.extraArcs) {
      const fromPt = cellCenter(arc.from.row, arc.from.col, boardPx);
      const toPt = cellCenter(arc.to.row, arc.to.col, boardPx);
      beamsRef.current.push({
        x1: fromPt.x,
        y1: fromPt.y,
        x2: toPt.x,
        y2: toPt.y,
        color: '#e879f9',
        life: 0.24,
        maxLife: 0.24,
      });
    }

    // Per-hit flashes, particles, and floating damage numbers
    for (const hit of activeStep.hits) {
      const pt = cellCenter(hit.row, hit.col, boardPx);

      flashesRef.current.push({
        row: hit.row,
        col: hit.col,
        color: hit.wasFrozen ? '#7dd3fc' : palette.border,
        life: 0.22,
        maxLife: 0.22,
      });

      const particleCount = hit.destroyed ? 12 : 5;
      for (let i = 0; i < particleCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (hit.destroyed ? 85 : 48) + Math.random() * 95;
        particlesRef.current.push({
          x: pt.x + (Math.random() - 0.5) * cellSize * 0.35,
          y: pt.y + (Math.random() - 0.5) * cellSize * 0.35,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: hit.destroyed ? 3 + Math.random() * 3.5 : 2 + Math.random() * 2,
          color: hit.wasFrozen ? '#7dd3fc' : palette.border,
          alpha: 1,
          life: 0.35 + Math.random() * 0.22,
          maxLife: 0.55,
        });
      }

      const dmgLabel = hit.wasFrozen ? `-${hit.damage}!` : `-${hit.damage}`;
      floatsRef.current.push({
        x: pt.x + (Math.random() - 0.5) * 10,
        y: pt.y - cellSize * 0.12,
        vy: -56,
        text: dmgLabel,
        color: hit.wasFrozen ? '#7dd3fc' : hit.destroyed ? '#fde047' : '#ffffff',
        scale: hit.wasFrozen || hit.destroyed ? 1.18 : 1,
        life: 0.65,
        maxLife: 0.65,
      });
    }

    // Combo callout floating above source on chains >= 2
    if (activeStep.comboCount >= 2) {
      floatsRef.current.push({
        x: origin.x,
        y: origin.y - cellSize * 0.42,
        vy: -42,
        text: `x${activeStep.comboCount} ${chainLabel}`,
        color: '#22d3ee',
        scale: 1.12,
        life: 0.72,
        maxLife: 0.72,
      });
    }
  }, [activeStep, stepTriggerId, chainLabel]);

  // ResizeObserver + Main 60fps Canvas Render Loop
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = window.devicePixelRatio || 1;
    let width = 420;

    const resize = () => {
      dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      width = Math.max(240, Math.floor(rect.width));
      boardSizeRef.current = width;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(width * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${width}px`;
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

    const drawTile = (
      tile: Tile,
      x: number,
      y: number,
      size: number,
      isPreviewed: boolean,
      isHovered: boolean,
      timeSec: number,
    ) => {
      const radius = Math.max(7, size * 0.16);

      if (!tile.alive) {
        // Empty socket slot
        drawRoundedRect(ctx, x, y, size, size, radius);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
        return;
      }

      const palette = TILE_PALETTE[tile.type];
      const grad = ctx.createLinearGradient(x, y, x, y + size);
      grad.addColorStop(0, palette.fill);
      grad.addColorStop(1, palette.fillDark);

      ctx.save();
      if (isHovered || isPreviewed) {
        ctx.shadowColor = palette.glow;
        ctx.shadowBlur = isHovered ? 16 : 9;
      }

      drawRoundedRect(ctx, x, y, size, size, radius);
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle glossy top highlight
      drawRoundedRect(ctx, x + 2, y + 2, size - 4, size * 0.38, Math.max(4, radius - 2));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
      ctx.fill();

      // Tile border
      drawRoundedRect(ctx, x, y, size, size, radius);
      ctx.lineWidth = isHovered ? 2.4 : 1.5;
      ctx.strokeStyle = tile.frozen ? '#7dd3fc' : palette.border;
      ctx.stroke();
      ctx.restore();

      // Frozen overlay + multiplier badge
      if (tile.frozen) {
        ctx.save();
        drawRoundedRect(ctx, x + 1, y + 1, size - 2, size - 2, radius - 1);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.9)';
        ctx.lineWidth = 2;
        ctx.stroke();

        const multText = relicsRef.current.includes('permafrost') ? '3x' : '2x';
        ctx.font = `700 ${Math.max(9, Math.floor(size * 0.18))}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#e0f2fe';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(multText, x + size * 0.1, y + size * 0.08);
        ctx.restore();
      }

      // Element icon
      drawElementIcon(ctx, tile.type, x + size * 0.5, y + size * 0.43, size * 0.22);

      // HP number (top-right badge)
      ctx.save();
      ctx.font = `700 ${Math.max(11, Math.floor(size * 0.23))}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 4;
      ctx.fillText(String(tile.hp), x + size - size * 0.11, y + size * 0.07);
      ctx.restore();

      // HP pips at bottom
      const pipCount = tile.maxHp;
      const pipSize = Math.max(4, Math.min(7, size * 0.11));
      const pipGap = Math.max(3, size * 0.06);
      const totalPipW = pipCount * pipSize + (pipCount - 1) * pipGap;
      const startX = x + (size - totalPipW) / 2;
      const pipY = y + size - pipSize - size * 0.11;

      for (let i = 0; i < pipCount; i++) {
        const active = i < tile.hp;
        ctx.fillStyle = active ? '#ffffff' : 'rgba(15, 23, 42, 0.65)';
        ctx.beginPath();
        ctx.roundRect(startX + i * (pipSize + pipGap), pipY, pipSize, pipSize * 0.72, 2);
        ctx.fill();
      }

      // Tactical hover preview reticle
      if (isPreviewed) {
        const pulse = 0.65 + 0.35 * Math.sin(timeSec * 8);
        ctx.save();
        drawRoundedRect(ctx, x + 2, y + 2, size - 4, size - 4, Math.max(4, radius - 2));
        ctx.strokeStyle = `rgba(34, 211, 238, ${0.55 + pulse * 0.4})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.restore();
      }
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const timeSec = now / 1000;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Clear background
      ctx.fillStyle = '#090d1c';
      ctx.fillRect(0, 0, width, width);

      // Subtle screen shake offset
      if (shakeRef.current > 0.1) {
        const sx = (Math.random() - 0.5) * 2 * shakeRef.current;
        const sy = (Math.random() - 0.5) * 2 * shakeRef.current;
        ctx.translate(sx, sy);
        shakeRef.current *= Math.pow(0.001, dt);
      } else {
        shakeRef.current = 0;
      }

      const currentGrid = gridRef.current;
      const { pad, gap, cellSize } = getCellMetrics(width);

      // Compute hover preview targets
      const hovered = !disabledRef.current ? hoverCellRef.current : null;
      const previewSet = new Set<string>();
      if (hovered) {
        const targets = getPreviewTargets(
          currentGrid,
          hovered.row,
          hovered.col,
          relicsRef.current,
        );
        for (const t of targets) {
          previewSet.add(`${t.row},${t.col}`);
        }
      }

      // Draw all 6x6 cells
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const tile = currentGrid[r][c];
          const x = pad + c * (cellSize + gap);
          const y = pad + r * (cellSize + gap);
          const isHovered = hovered?.row === r && hovered?.col === c;
          const isPreviewed = previewSet.has(`${r},${c}`);
          drawTile(tile, x, y, cellSize, isPreviewed, isHovered, timeSec);
        }
      }

      // Cell impact flashes
      for (let i = flashesRef.current.length - 1; i >= 0; i--) {
        const f = flashesRef.current[i];
        f.life -= dt;
        if (f.life <= 0) {
          flashesRef.current.splice(i, 1);
          continue;
        }
        const alpha = (f.life / f.maxLife) * 0.65;
        const x = pad + f.col * (cellSize + gap);
        const y = pad + f.row * (cellSize + gap);
        ctx.save();
        ctx.globalAlpha = alpha;
        drawRoundedRect(ctx, x, y, cellSize, cellSize, Math.max(7, cellSize * 0.16));
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.restore();
      }

      // Shockwaves
      for (let i = shockwavesRef.current.length - 1; i >= 0; i--) {
        const sw = shockwavesRef.current[i];
        sw.life -= dt;
        if (sw.life <= 0) {
          shockwavesRef.current.splice(i, 1);
          continue;
        }
        const progress = 1 - sw.life / sw.maxLife;
        const curR = sw.radius + (sw.maxRadius - sw.radius) * (1 - Math.pow(1 - progress, 2));
        ctx.save();
        ctx.globalAlpha = (1 - progress) * 0.85;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = Math.max(2, 6 * (1 - progress));
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Lightning beams & extra arcs
      for (let i = beamsRef.current.length - 1; i >= 0; i--) {
        const b = beamsRef.current[i];
        b.life -= dt;
        if (b.life <= 0) {
          beamsRef.current.splice(i, 1);
          continue;
        }
        const alpha = b.life / b.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 16;
        ctx.lineWidth = 4.5 * alpha + 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        const segments = 7;
        for (let s = 1; s < segments; s++) {
          const t = s / segments;
          const jitter = (Math.random() - 0.5) * 14;
          const lx = b.x1 + (b.x2 - b.x1) * t + (Math.abs(b.y2 - b.y1) > 10 ? jitter : 0);
          const ly = b.y1 + (b.y2 - b.y1) * t + (Math.abs(b.x2 - b.x1) > 10 ? jitter : 0);
          ctx.lineTo(lx, ly);
        }
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        // Bright white core
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6 * alpha;
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life -= dt;
        if (p.life <= 0) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.08, dt);
        p.vy *= Math.pow(0.08, dt);
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
      }

      // Floating damage & combo numbers
      for (let i = floatsRef.current.length - 1; i >= 0; i--) {
        const fl = floatsRef.current[i];
        fl.life -= dt;
        if (fl.life <= 0) {
          floatsRef.current.splice(i, 1);
          continue;
        }
        fl.y += fl.vy * dt;
        fl.vy *= Math.pow(0.25, dt);
        const alpha = Math.min(1, (fl.life / fl.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `700 ${Math.round(15 * fl.scale)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#020617';
        ctx.fillText(fl.text, fl.x + 1.5, fl.y + 1.5);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  const pointerToCell = (clientX: number, clientY: number): CellCoord | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const { pad, gap, cellSize } = getCellMetrics(rect.width);

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cx = pad + c * (cellSize + gap);
        const cy = pad + r * (cellSize + gap);
        if (x >= cx && x <= cx + cellSize && y >= cy && y <= cy + cellSize) {
          return { row: r, col: c };
        }
      }
    }
    return null;
  };

  return (
    <div
      ref={containerRef}
      className="relative mx-auto aspect-square w-full max-w-[460px] select-none overflow-hidden rounded-2xl border border-cyan-400/30 bg-[#090d1c] shadow-[0_0_40px_rgba(34,211,238,0.14)]"
    >
      <canvas
        ref={canvasRef}
        className={`block h-full w-full touch-none ${disabled ? 'cursor-wait' : 'cursor-pointer'}`}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse') {
            hoverCellRef.current = pointerToCell(e.clientX, e.clientY);
          }
        }}
        onPointerLeave={() => {
          hoverCellRef.current = null;
        }}
        onClick={(e) => {
          if (disabled) return;
          const cell = pointerToCell(e.clientX, e.clientY);
          if (!cell) return;
          const tile = grid[cell.row]?.[cell.col];
          if (tile && tile.alive) {
            onTileClick(cell.row, cell.col);
          }
        }}
      />
    </div>
  );
}
