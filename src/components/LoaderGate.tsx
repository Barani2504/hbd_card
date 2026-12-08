import { Sparkles, Volume2, VolumeX } from 'lucide-react';

interface LoaderGateProps {
  name: string;
  progress: number;
  assetsReady: boolean;
  webglSupported: boolean;
  onBegin: (muted: boolean) => void;
}

export function LoaderGate({
  name,
  progress,
  assetsReady,
  webglSupported,
  onBegin,
}: LoaderGateProps) {
  const displayProgress = webglSupported ? Math.min(100, Math.round(progress)) : 100;
  const isReady = !webglSupported || assetsReady || displayProgress >= 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5 transition-opacity duration-300"
      style={{ background: 'radial-gradient(80% 70% at 50% 40%, var(--bg2), var(--bg1))' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="loader-title"
    >
      <div className="glass-panel w-full max-w-md p-8 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--glass)]">
          <Sparkles className="h-7 w-7 text-[var(--accent-a)]" aria-hidden="true" />
        </div>

        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
          Birthday Experience
        </p>
        <h1 id="loader-title" className="mb-3 text-2xl font-extrabold sm:text-3xl">
          Prepared for <span className="gradient-text">{name}</span>
        </h1>
        <p className="mb-6 text-sm text-[var(--muted)]" aria-live="polite">
          {isReady
            ? 'Your interactive 3D story is ready. Tap below to unlock sound and step inside.'
            : `Preparing 3D models, lighting, and music (${displayProgress}%)…`}
        </p>

        <div
          className="mb-6 h-2.5 w-full overflow-hidden rounded-full bg-black/15 dark:bg-white/10"
          role="progressbar"
          aria-valuenow={isReady ? 100 : displayProgress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Loading 3D birthday card assets"
        >
          <div
            className="h-full rounded-full transition-[width] duration-300 ease-out"
            style={{
              width: `${Math.max(10, isReady ? 100 : displayProgress)}%`,
              background: 'linear-gradient(90deg, var(--accent-a), var(--accent-c), var(--accent-b))',
            }}
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            disabled={!isReady}
            onClick={() => onBegin(false)}
            className="touch-target inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            style={{
              background: 'linear-gradient(100deg, var(--accent-a), var(--accent-b))',
            }}
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            {isReady ? 'Tap to Begin' : 'Loading 3D Scene…'}
          </button>
          <button
            type="button"
            disabled={!isReady}
            onClick={() => onBegin(true)}
            className="glass-pill touch-target inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[var(--fg)] transition hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <VolumeX className="h-4 w-4" aria-hidden="true" />
            Continue Muted
          </button>
        </div>
      </div>
    </div>
  );
}
