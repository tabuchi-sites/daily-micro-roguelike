import { useEffect, useState } from 'react';
import { Check, Copy, Flame, RotateCcw, Shuffle, Trophy, Skull, Clock } from 'lucide-react';
import { TRANSLATIONS, type Locale } from '../game/i18n';
import { getTimeUntilNextDaily } from '../game/prng';
import { buildShareText, formatDuration } from '../game/share';
import type { RunResult, StoredStats } from '../game/types';

interface ResultModalProps {
  locale: Locale;
  result: RunResult;
  stats: StoredStats;
  dailyLocked: boolean;
  onStartPractice: () => void;
  onStartDaily?: () => void;
}

export function ResultModal({
  locale,
  result,
  stats,
  dailyLocked,
  onStartPractice,
  onStartDaily,
}: ResultModalProps) {
  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState(() => getTimeUntilNextDaily());

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getTimeUntilNextDaily());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const t = TRANSLATIONS[locale].result;
  const shareText = buildShareText(result, locale);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="cyber-panel w-full max-w-md rounded-2xl p-5 sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                result.victory
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-rose-400/40 bg-rose-500/15 text-rose-300'
              }`}
            >
              {result.victory ? <Trophy className="h-6 w-6" /> : <Skull className="h-6 w-6" />}
            </div>
            <div>
              <p className="font-mono text-xs tracking-widest text-cyan-400 uppercase">
                {result.mode === 'daily'
                  ? t.officialDailyHeader(result.dailyNumber, result.dateKey)
                  : t.practiceHeader}
              </p>
              <h2 className="text-2xl font-bold text-white">
                {result.victory ? t.victoryTitle : t.defeatTitle}
              </h2>
            </div>
          </div>
        </div>

        {/* Key Stats Grid */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-center">
            <div className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
              {t.finalScore}
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-cyan-300">
              {result.totalScore.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-center">
            <div className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
              {t.bestCombo}
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-amber-300">
              x{result.bestCombo}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-center">
            <div className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
              {t.time}
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-slate-100">
              {formatDuration(result.elapsedSeconds)}
            </div>
          </div>
        </div>

        {/* Spoiler-free Share Preview */}
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-200">
          {shareText}
        </div>

        {/* Daily Streak & Next Reset */}
        <div className="mt-3.5 flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/50 px-3.5 py-2.5 font-mono text-xs text-slate-300">
          <span className="flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-orange-400" />
            {t.streak} <strong className="text-white">{stats.currentStreak}</strong> ({t.best}{' '}
            {stats.bestStreak})
          </span>
          <span className="flex items-center gap-1.5 text-slate-400">
            <Clock className="h-3.5 w-3.5 text-cyan-400" />
            {t.next} <strong className="text-slate-200">{countdown}</strong>
          </span>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 font-bold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.35)] transition hover:bg-cyan-400 active:scale-[0.99]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                {t.copied}
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                {t.shareResult}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onStartPractice}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:border-cyan-400/60 hover:bg-slate-800 active:scale-[0.99]"
          >
            <Shuffle className="h-4 w-4 text-cyan-400" />
            {t.practiceMode}
          </button>

          {!dailyLocked && result.mode === 'practice' && onStartDaily && (
            <button
              type="button"
              onClick={onStartDaily}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <RotateCcw className="h-4 w-4" />
              {t.playOfficialDaily}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
