import { Flame, Snowflake, Zap, Shield, Sparkles } from 'lucide-react';
import { TRANSLATIONS, type Locale } from '../game/i18n';
import type { Relic, WaveSummary } from '../game/types';

interface RelicDraftModalProps {
  locale: Locale;
  completedWave: WaveSummary;
  choices: readonly Relic[];
  onSelect: (relic: Relic) => void;
}

function RelicIcon({ tag, color }: { tag: Relic['tag']; color: string }) {
  const props = { className: 'h-5 w-5', style: { color } };
  switch (tag) {
    case 'FIRE':
      return <Flame {...props} />;
    case 'ICE':
      return <Snowflake {...props} />;
    case 'LIGHTNING':
      return <Zap {...props} />;
    case 'KINETIC':
      return <Shield {...props} />;
    default:
      return <Sparkles {...props} />;
  }
}

export function RelicDraftModal({
  locale,
  completedWave,
  choices,
  onSelect,
}: RelicDraftModalProps) {
  const t = TRANSLATIONS[locale];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="cyber-panel w-full max-w-lg rounded-2xl p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <p className="font-mono text-xs tracking-widest text-cyan-400 uppercase">
              {t.relicDraft.waveCleared(completedWave.waveNumber)}
              {completedWave.boardCleared ? ` • ${t.relicDraft.fullClearBonus}` : ''}
            </p>
            <h2 className="mt-0.5 text-xl font-bold text-white sm:text-2xl">
              {t.relicDraft.title}
            </h2>
          </div>
          <div className="text-right font-mono text-xs text-slate-400">
            <div>
              {t.relicDraft.scorePrefix} +{completedWave.score}
            </div>
            <div>
              {t.relicDraft.bestChainPrefix} x{completedWave.bestCombo}
            </div>
          </div>
        </div>

        <div className="grid gap-3">
          {choices.map((relic) => {
            const relicCopy = t.relics[relic.id];
            return (
              <button
                key={relic.id}
                type="button"
                onClick={() => onSelect(relic)}
                className="group flex w-full items-start gap-3.5 rounded-xl border border-slate-700/80 bg-slate-900/75 p-3.5 text-left transition-all hover:border-cyan-400/70 hover:bg-slate-800/90 active:scale-[0.99]"
              >
                <div
                  className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-slate-950/90"
                  style={{ borderColor: `${relic.accent}66` }}
                >
                  <RelicIcon tag={relic.tag} color={relic.accent} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white group-hover:text-cyan-300">
                      {relicCopy.name}
                    </span>
                    <span
                      className="rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider"
                      style={{
                        color: relic.accent,
                        backgroundColor: `${relic.accent}1f`,
                      }}
                    >
                      {t.relicTags[relic.tag]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-snug text-slate-300">
                    {relicCopy.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
