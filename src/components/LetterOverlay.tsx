import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Heart } from 'lucide-react';

interface LetterOverlayProps {
  name: string;
  nickname: string;
  message: string;
  scrollMessage: string;
  photoUrl: string;
  webglActive: boolean;
  reducedMotion: boolean;
  onBack: () => void;
  onNext: () => void;
}

export function LetterOverlay({
  name,
  nickname,
  message,
  scrollMessage,
  photoUrl,
  webglActive,
  reducedMotion,
  onBack,
  onNext,
}: LetterOverlayProps) {
  const paragraphs = scrollMessage
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Show photo once: inside the 3D frame when WebGL is active, or inline when in 2D fallback
  const showInlinePhoto = Boolean(photoUrl) && !webglActive;

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? undefined : { opacity: 0, y: -14 }}
      transition={{ duration: 0.25 }}
      className="pointer-events-none flex flex-1 flex-col justify-end pt-[38dvh] md:grid md:grid-cols-12 md:items-center md:gap-6 md:pt-2"
    >
      <div className="hidden md:block md:col-span-6" aria-hidden="true" />

      <article className="pointer-events-auto glass-panel flex max-h-[54dvh] w-full flex-col rounded-t-3xl rounded-b-2xl p-5 sm:p-7 md:col-span-6 md:max-h-[74dvh] md:rounded-3xl">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
              Birthday Note
            </p>
            <h2 className="text-xl font-extrabold sm:text-2xl">
              For <span className="gradient-text">{nickname || name}</span>
            </h2>
          </div>
          <Heart className="h-6 w-6 shrink-0 text-[var(--accent-a)]" aria-hidden="true" />
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto pr-1 text-left text-sm leading-relaxed text-[var(--fg)] sm:text-base">
          {showInlinePhoto && (
            <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface-media)]">
              <img
                src={photoUrl}
                alt={`Birthday keepsake portrait for ${name}`}
                className="max-h-52 w-full object-cover"
                loading="lazy"
              />
            </div>
          )}

          <p className="rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4 font-medium italic">
            “{message}”
          </p>

          {paragraphs.map((para, idx) => (
            <p key={idx} className="whitespace-pre-line text-[var(--muted)]">
              {para}
            </p>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
          <button
            type="button"
            onClick={onBack}
            className="glass-pill touch-target inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[var(--fg)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Cake
          </button>

          <button
            type="button"
            onClick={onNext}
            className="touch-target inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:scale-[1.03]"
            style={{
              background: 'linear-gradient(100deg, var(--accent-a), var(--accent-b))',
            }}
          >
            Continue to Finale
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </article>
    </motion.section>
  );
}
