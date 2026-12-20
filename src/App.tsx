import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Flame,
  HelpCircle,
  Shield,
  Shuffle,
  Snowflake,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { GameCanvas } from './components/GameCanvas';
import { HelpModal } from './components/HelpModal';
import { RelicDraftModal } from './components/RelicDraftModal';
import { ResultModal } from './components/ResultModal';
import { arcadeAudio } from './game/audio';
import {
  TOTAL_WAVES,
  generateWaveGrid,
  getWaveConfig,
  getWaveMaxTurns,
  resolveTurn,
} from './game/engine';
import {
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  detectInitialLocale,
  saveLocale,
  type Locale,
} from './game/i18n';
import {
  createPracticeSeed,
  getDailyNumber,
  getTodayDateKey,
} from './game/prng';
import { draftRelics, getRelicById } from './game/relics';
import { formatDuration } from './game/share';
import {
  loadStats,
  recordDailyResult,
  setMutedPreference,
} from './game/storage';
import type {
  ChainStep,
  GameMode,
  GamePhase,
  Grid,
  Relic,
  RelicId,
  RunResult,
  StoredStats,
  WaveSummary,
} from './game/types';

const STEP_DELAY_MS = 95;

export function App() {
  const todayKey = getTodayDateKey();
  const dailyNumber = getDailyNumber(todayKey);

  const [locale, setLocale] = useState<Locale>(() => detectInitialLocale());

  const [stats, setStats] = useState<StoredStats>(() => {
    const loaded = loadStats();
    arcadeAudio.setMuted(loaded.muted);
    return loaded;
  });

  const existingDailyResult = stats.dailyResults[todayKey] ?? null;

  const [mode, setMode] = useState<GameMode>('daily');
  const [seedKey, setSeedKey] = useState<string>(todayKey);
  const [waveNumber, setWaveNumber] = useState<number>(1);
  const [grid, setGrid] = useState<Grid>(() => generateWaveGrid(todayKey, 1));
  const [relics, setRelics] = useState<RelicId[]>([]);
  const [turnsLeft, setTurnsLeft] = useState<number>(() => getWaveMaxTurns(1, []));
  const [waveScore, setWaveScore] = useState<number>(0);
  const [totalScore, setTotalScore] = useState<number>(0);
  const [waveBestCombo, setWaveBestCombo] = useState<number>(0);
  const [runBestCombo, setRunBestCombo] = useState<number>(0);
  const [lastCombo, setLastCombo] = useState<number>(0);
  const [completedWaves, setCompletedWaves] = useState<WaveSummary[]>([]);
  const [draftChoices, setDraftChoices] = useState<Relic[]>([]);
  const [phase, setPhase] = useState<GamePhase>(() =>
    existingDailyResult ? (existingDailyResult.victory ? 'victory' : 'defeat') : 'playing',
  );
  const [runResult, setRunResult] = useState<RunResult | null>(existingDailyResult);

  const [activeStep, setActiveStep] = useState<ChainStep | null>(null);
  const [stepTriggerId, setStepTriggerId] = useState<number>(0);
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  const runStartRef = useRef<number>(0);
  const turnCounterRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (runStartRef.current === 0) {
      runStartRef.current = Date.now();
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    saveLocale(locale);
  }, [locale]);

  const clearScheduledTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearScheduledTimers();
  }, [clearScheduledTimers]);

  // Run elapsed timer while actively playing or animating
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'animating' && phase !== 'relic_draft') {
      return;
    }
    const id = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - runStartRef.current) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [phase]);

  const startNewRun = useCallback(
    (nextMode: GameMode) => {
      clearScheduledTimers();
      const nextSeed = nextMode === 'daily' ? todayKey : createPracticeSeed();
      setMode(nextMode);
      setSeedKey(nextSeed);
      setWaveNumber(1);
      setRelics([]);
      setGrid(generateWaveGrid(nextSeed, 1));
      setTurnsLeft(getWaveMaxTurns(1, []));
      setWaveScore(0);
      setTotalScore(0);
      setWaveBestCombo(0);
      setRunBestCombo(0);
      setLastCombo(0);
      setCompletedWaves([]);
      setDraftChoices([]);
      setActiveStep(null);
      setRunResult(null);
      setPhase('playing');
      setElapsedSeconds(0);
      runStartRef.current = Date.now();
      turnCounterRef.current = 0;
    },
    [clearScheduledTimers, todayKey],
  );

  const finishRun = useCallback(
    (
      victory: boolean,
      finalTotalScore: number,
      finalBestCombo: number,
      finalWaves: WaveSummary[],
      currentRelics: RelicId[],
    ) => {
      const durationSec = Math.max(
        1,
        Math.floor((Date.now() - runStartRef.current) / 1000),
      );
      setElapsedSeconds(durationSec);

      const result: RunResult = {
        dateKey: todayKey,
        dailyNumber,
        mode,
        victory,
        totalScore: finalTotalScore,
        bestCombo: finalBestCombo,
        elapsedSeconds: durationSec,
        waves: finalWaves,
        relicIds: currentRelics,
        completedAt: new Date().toISOString(),
      };

      if (victory) {
        arcadeAudio.playWaveClear();
      } else {
        arcadeAudio.playDefeat();
      }

      if (mode === 'daily') {
        const updatedStats = recordDailyResult(result);
        setStats(updatedStats);
      }

      setRunResult(result);
      setPhase(victory ? 'victory' : 'defeat');
    },
    [dailyNumber, mode, todayKey],
  );

  const completeCurrentWave = useCallback(
    (
      finalWaveScore: number,
      turnsRemaining: number,
      boardCleared: boolean,
      finalWaveCombo: number,
      finalRunCombo: number,
    ) => {
      const config = getWaveConfig(waveNumber);
      const maxTurns = getWaveMaxTurns(waveNumber, relics);
      const bonus = boardCleared ? config.clearBonus : 0;
      const waveTotal = finalWaveScore + bonus;
      const newTotalScore = totalScore + waveTotal;

      const summary: WaveSummary = {
        waveNumber,
        score: waveTotal,
        targetScore: config.targetScore,
        turnsUsed: maxTurns - turnsRemaining,
        maxTurns,
        boardCleared,
        passed: true,
        bestCombo: finalWaveCombo,
      };

      const nextWaves = [...completedWaves, summary];
      setCompletedWaves(nextWaves);
      setTotalScore(newTotalScore);
      setWaveScore(waveTotal);

      if (waveNumber >= TOTAL_WAVES) {
        finishRun(true, newTotalScore, finalRunCombo, nextWaves, relics);
      } else {
        arcadeAudio.playWaveClear();
        const choices = draftRelics(seedKey, waveNumber, relics);
        setDraftChoices(choices);
        setPhase('relic_draft');
      }
    },
    [completedWaves, finishRun, relics, seedKey, totalScore, waveNumber],
  );

  const handleTileClick = useCallback(
    (row: number, col: number) => {
      if (phase !== 'playing' || turnsLeft <= 0) return;

      turnCounterRef.current += 1;
      const turnSeed = `${seedKey}::w${waveNumber}::t${turnCounterRef.current}`;
      const resolution = resolveTurn(grid, row, col, relics, turnSeed);

      if (resolution.steps.length === 0) return;

      const nextTurnsLeft = turnsLeft - 1;
      setTurnsLeft(nextTurnsLeft);
      setPhase('animating');

      const config = getWaveConfig(waveNumber);
      const nextWaveScore = waveScore + resolution.scoreGained;
      const nextWaveCombo = Math.max(waveBestCombo, resolution.maxCombo);
      const nextRunCombo = Math.max(runBestCombo, resolution.maxCombo);

      resolution.steps.forEach((step, idx) => {
        const timerId = window.setTimeout(() => {
          setGrid(step.gridSnapshot);
          setActiveStep(step);
          setStepTriggerId((prev) => prev + 1);
          setLastCombo(step.comboCount);
          arcadeAudio.playElement(step.sourceType, step.comboCount);
        }, idx * STEP_DELAY_MS);
        timersRef.current.push(timerId);
      });

      const endTimerId = window.setTimeout(() => {
        setGrid(resolution.nextGrid);
        setWaveScore(nextWaveScore);
        setWaveBestCombo(nextWaveCombo);
        setRunBestCombo(nextRunCombo);

        const boardCleared = resolution.remainingAlive === 0;
        if (boardCleared) {
          completeCurrentWave(
            nextWaveScore,
            nextTurnsLeft,
            true,
            nextWaveCombo,
            nextRunCombo,
          );
          return;
        }

        if (nextTurnsLeft <= 0) {
          if (nextWaveScore >= config.targetScore) {
            completeCurrentWave(
              nextWaveScore,
              0,
              false,
              nextWaveCombo,
              nextRunCombo,
            );
          } else {
            const maxTurns = getWaveMaxTurns(waveNumber, relics);
            const failedWave: WaveSummary = {
              waveNumber,
              score: nextWaveScore,
              targetScore: config.targetScore,
              turnsUsed: maxTurns,
              maxTurns,
              boardCleared: false,
              passed: false,
              bestCombo: nextWaveCombo,
            };
            const finalWaves = [...completedWaves, failedWave];
            setCompletedWaves(finalWaves);
            finishRun(
              false,
              totalScore + nextWaveScore,
              nextRunCombo,
              finalWaves,
              relics,
            );
          }
          return;
        }

        setPhase('playing');
      }, resolution.steps.length * STEP_DELAY_MS + 90);

      timersRef.current.push(endTimerId);
    },
    [
      completeCurrentWave,
      completedWaves,
      finishRun,
      grid,
      phase,
      relics,
      runBestCombo,
      seedKey,
      totalScore,
      turnsLeft,
      waveBestCombo,
      waveNumber,
      waveScore,
    ],
  );

  const handleSelectRelic = useCallback(
    (relic: Relic) => {
      const nextRelics = [...relics, relic.id];
      const nextWave = waveNumber + 1;
      setRelics(nextRelics);
      setWaveNumber(nextWave);
      setGrid(generateWaveGrid(seedKey, nextWave));
      setTurnsLeft(getWaveMaxTurns(nextWave, nextRelics));
      setWaveScore(0);
      setWaveBestCombo(0);
      setLastCombo(0);
      setActiveStep(null);
      setDraftChoices([]);
      setPhase('playing');
    },
    [relics, seedKey, waveNumber],
  );

  const toggleMute = () => {
    const nextMuted = !stats.muted;
    arcadeAudio.setMuted(nextMuted);
    setStats(setMutedPreference(nextMuted));
  };

  const t = TRANSLATIONS[locale];
  const waveConfig = getWaveConfig(waveNumber);
  const waveTitle = t.waves[waveNumber] ?? waveConfig.title;
  const progressPct = Math.min(100, Math.round((waveScore / waveConfig.targetScore) * 100));
  const targetMet = waveScore >= waveConfig.targetScore;
  const dailyLocked = Boolean(stats.dailyResults[todayKey]);

  return (
    <div className="cyber-bg flex min-h-dvh flex-col items-center justify-between px-3 py-3 sm:px-4 sm:py-5">
      {/* Main Centered Container */}
      <div className="flex w-full max-w-[480px] flex-col gap-3">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
                {t.appTitle}
              </h1>
            </div>
            <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-slate-400">
              {mode === 'daily' ? (
                <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-semibold text-cyan-300">
                  {t.dailyBadge(dailyNumber, todayKey)}
                </span>
              ) : (
                <span className="rounded bg-fuchsia-500/15 px-1.5 py-0.5 font-semibold text-fuchsia-300">
                  {t.practiceBadge}
                </span>
              )}
              <span className="flex items-center gap-1 text-orange-300">
                <Flame className="h-3.5 w-3.5" />
                {stats.currentStreak}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Language Switcher (EN | PT | ES) */}
            <div
              role="group"
              aria-label="Language"
              className="flex items-center rounded-lg border border-slate-700/80 bg-slate-900/80 p-0.5 font-mono text-[11px]"
            >
              {SUPPORTED_LOCALES.map((item) => {
                const active = locale === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    title={item.name}
                    onClick={() => setLocale(item.code)}
                    className={`rounded-md px-1.5 py-1 font-semibold transition ${
                      active
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => startNewRun('practice')}
              title={t.result.practiceMode}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2 py-1.5 font-mono text-xs text-slate-200 transition hover:border-cyan-400/60 hover:text-cyan-300"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.practiceButton}</span>
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={stats.muted ? t.unmuteLabel : t.muteLabel}
              className="rounded-lg border border-slate-700/80 bg-slate-900/80 p-1.5 text-slate-300 transition hover:border-cyan-400/60 hover:text-white"
            >
              {stats.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setShowHelp(true)}
              aria-label={t.helpLabel}
              className="rounded-lg border border-slate-700/80 bg-slate-900/80 p-1.5 text-slate-300 transition hover:border-cyan-400/60 hover:text-white"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Telemetry HUD */}
        <section className="cyber-panel rounded-2xl p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[10px] tracking-widest text-cyan-400 uppercase">
                {t.waveLabel(waveNumber, TOTAL_WAVES, waveTitle)}
              </div>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="font-mono text-2xl font-bold text-white">
                  {waveScore.toLocaleString()}
                </span>
                <span className="font-mono text-xs text-slate-400">
                  / {waveConfig.targetScore.toLocaleString()} {t.ptsSuffix}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {lastCombo >= 2 && (
                <div className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2 py-1 font-mono text-xs font-bold text-cyan-300">
                  x{lastCombo}
                </div>
              )}

              <div className="text-right">
                <div className="font-mono text-[10px] tracking-widest text-slate-400 uppercase">
                  {t.turnsLabel}
                </div>
                <div
                  className={`font-mono text-2xl font-bold leading-none ${
                    turnsLeft <= 2
                      ? 'text-rose-400'
                      : turnsLeft <= 4
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                  }`}
                >
                  {turnsLeft}
                </div>
              </div>
            </div>
          </div>

          {/* Wave Target Progress Bar */}
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                targetMet
                  ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]'
                  : 'bg-gradient-to-r from-cyan-500 to-sky-400'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Sub-bar: Total Score, Timer, or Early Advance Button */}
          <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] text-slate-400">
            <span>
              {t.runScoreLabel}{' '}
              <strong className="text-slate-200">
                {(totalScore + waveScore).toLocaleString()}
              </strong>
            </span>

            {targetMet && phase === 'playing' ? (
              <button
                type="button"
                onClick={() =>
                  completeCurrentWave(
                    waveScore,
                    turnsLeft,
                    false,
                    waveBestCombo,
                    runBestCombo,
                  )
                }
                className="flex items-center gap-1 rounded-md bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-300 ring-1 ring-emerald-400/40 transition hover:bg-emerald-500/30"
              >
                {t.targetMetNextWave}
                <ArrowRight className="h-3 w-3" />
              </button>
            ) : (
              <span>
                {t.timeLabel} {formatDuration(elapsedSeconds)}
              </span>
            )}
          </div>

          {/* Active Relics Strip */}
          {relics.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-slate-800/80 pt-2.5">
              {relics.map((id) => {
                const relic = getRelicById(id);
                const relicCopy = t.relics[id];
                return (
                  <span
                    key={id}
                    title={relicCopy.description}
                    className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold"
                    style={{
                      color: relic.accent,
                      borderColor: `${relic.accent}44`,
                      backgroundColor: `${relic.accent}14`,
                    }}
                  >
                    <Sparkles className="h-2.5 w-2.5" />
                    {relicCopy.name}
                  </span>
                );
              })}
            </div>
          )}
        </section>

        {/* 6x6 HTML5 Canvas Game Board */}
        <GameCanvas
          grid={grid}
          relics={relics}
          disabled={phase !== 'playing'}
          activeStep={activeStep}
          stepTriggerId={stepTriggerId}
          chainLabel={t.chainCallout}
          onTileClick={handleTileClick}
        />

        {/* Compact Element Legend */}
        <footer className="grid grid-cols-4 gap-1.5 rounded-xl border border-slate-800/80 bg-slate-900/60 p-2 font-mono text-[10px] text-slate-300">
          <div className="flex items-center justify-center gap-1">
            <Flame className="h-3.5 w-3.5 text-orange-400" />
            <span>{t.legend.fire}</span>
          </div>
          <div className="flex items-center justify-center gap-1">
            <Snowflake className="h-3.5 w-3.5 text-sky-400" />
            <span>{t.legend.ice}</span>
          </div>
          <div className="flex items-center justify-center gap-1">
            <Zap className="h-3.5 w-3.5 text-yellow-400" />
            <span>{t.legend.lightning}</span>
          </div>
          <div className="flex items-center justify-center gap-1">
            <Shield className="h-3.5 w-3.5 text-slate-300" />
            <span>{t.legend.neutral}</span>
          </div>
        </footer>
      </div>

      {/* Relic Draft Modal between Waves */}
      {phase === 'relic_draft' && completedWaves.length > 0 && (
        <RelicDraftModal
          locale={locale}
          completedWave={completedWaves[completedWaves.length - 1]}
          choices={draftChoices}
          onSelect={handleSelectRelic}
        />
      )}

      {/* Victory / Defeat / Locked Daily Result Modal */}
      {(phase === 'victory' || phase === 'defeat') && runResult && (
        <ResultModal
          locale={locale}
          result={runResult}
          stats={stats}
          dailyLocked={dailyLocked}
          onStartPractice={() => startNewRun('practice')}
          onStartDaily={!dailyLocked ? () => startNewRun('daily') : undefined}
        />
      )}

      {/* Help Modal */}
      {showHelp && <HelpModal locale={locale} onClose={() => setShowHelp(false)} />}
    </div>
  );
}

export default App;
