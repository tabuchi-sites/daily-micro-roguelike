import { Flame, Shield, Snowflake, X, Zap } from 'lucide-react';
import { TRANSLATIONS, type Locale } from '../game/i18n';

interface HelpModalProps {
  locale: Locale;
  onClose: () => void;
}

export function HelpModal({ locale, onClose }: HelpModalProps) {
  const t = TRANSLATIONS[locale].help;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="cyber-panel w-full max-w-md rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-xl font-bold text-white">{t.title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeLabel}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5 text-sm text-slate-300">
          <p>
            {t.introPrefix}
            <strong className="text-white">{t.introWaves}</strong>
            {t.introMiddle}
            <strong className="text-cyan-300">{t.introTarget}</strong>
            {t.introSuffix}
          </p>

          <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="flex items-center gap-2.5">
              <Flame className="h-4 w-4 shrink-0 text-orange-400" />
              <span>
                <strong className="text-orange-300">{t.fireTitle}</strong> {t.fireDesc}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Snowflake className="h-4 w-4 shrink-0 text-sky-400" />
              <span>
                <strong className="text-sky-300">{t.iceTitle}</strong> {t.iceDescPrefix}
                <strong>2x</strong>
                {t.iceDescSuffix}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Zap className="h-4 w-4 shrink-0 text-yellow-400" />
              <span>
                <strong className="text-yellow-300">{t.lightningTitle}</strong>{' '}
                {t.lightningDesc}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Shield className="h-4 w-4 shrink-0 text-slate-300" />
              <span>
                <strong className="text-slate-200">{t.neutralTitle}</strong>{' '}
                {t.neutralDesc}
              </span>
            </div>
          </div>

          <p>
            <strong className="text-cyan-300">{t.chainTitle}</strong> {t.chainDesc}
          </p>

          <p>
            <strong className="text-emerald-300">{t.dailyTitle}</strong> {t.dailyDescPrefix}
            <strong className="text-white">{t.dailyPractice}</strong>
            {t.dailyDescSuffix}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-cyan-500 py-2.5 font-bold text-slate-950 transition hover:bg-cyan-400"
        >
          {t.gotIt}
        </button>
      </div>
    </div>
  );
}
