import { Flame, Shield, Snowflake, X, Zap } from 'lucide-react';

interface HelpModalProps {
  onClose: () => void;
}

export function HelpModal({ onClose }: HelpModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="cyber-panel w-full max-w-md rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-xl font-bold text-white">How to Play</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5 text-sm text-slate-300">
          <p>
            Clear all <strong className="text-white">3 waves</strong> by reaching each
            wave&apos;s <strong className="text-cyan-300">Target Score</strong> or wiping
            the entire 6x6 board within your turn limit.
          </p>

          <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="flex items-center gap-2.5">
              <Flame className="h-4 w-4 shrink-0 text-orange-400" />
              <span>
                <strong className="text-orange-300">Fire:</strong> Explodes in a 3x3 area.
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Snowflake className="h-4 w-4 shrink-0 text-sky-400" />
              <span>
                <strong className="text-sky-300">Ice:</strong> Hits cross neighbors &amp;
                freezes them (next hit deals <strong>2x</strong> damage).
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Zap className="h-4 w-4 shrink-0 text-yellow-400" />
              <span>
                <strong className="text-yellow-300">Lightning:</strong> Strikes the entire
                row.
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Shield className="h-4 w-4 shrink-0 text-slate-300" />
              <span>
                <strong className="text-slate-200">Core (Neutral):</strong> Takes heavy
                direct damage and awards bonus points on destroy.
              </span>
            </div>
          </div>

          <p>
            <strong className="text-cyan-300">Chain Reactions:</strong> Any block reduced
            to 0 HP automatically triggers its elemental effect, building combo multipliers
            and cascading across the grid.
          </p>

          <p>
            <strong className="text-emerald-300">Daily Seed:</strong> Everyone gets the
            exact same 3 waves and relic drafts each day. After finishing, share your
            spoiler-free grid or play unlimited{' '}
            <strong className="text-white">Random Practice</strong> runs.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-cyan-500 py-2.5 font-bold text-slate-950 transition hover:bg-cyan-400"
        >
          Got It
        </button>
      </div>
    </div>
  );
}
