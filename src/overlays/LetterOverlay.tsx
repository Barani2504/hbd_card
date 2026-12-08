import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Heart } from 'lucide-react';
import { formatMessageTemplate } from '../config/card.config';
import { Button } from '../ui/Button';

interface LetterOverlayProps {
  name: string;
  nickname: string;
  senderName: string;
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
  senderName,
  message,
  scrollMessage,
  photoUrl,
  webglActive,
  reducedMotion,
  onBack,
  onNext,
}: LetterOverlayProps) {
  const renderedMessage = formatMessageTemplate(message, name);
  const renderedScroll = formatMessageTemplate(scrollMessage, name);

  const paragraphs = renderedScroll
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const showInlinePhoto = Boolean(photoUrl) && !webglActive;

  return (
    <section className="pointer-events-none flex flex-1 flex-col justify-end pt-[38dvh] md:grid md:grid-cols-12 md:items-center md:gap-6 md:pt-2">
      <div className="hidden md:block md:col-span-6" aria-hidden="true" />

      <motion.article
        initial={reducedMotion ? false : { opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="pointer-events-auto glass-panel flex max-h-[54dvh] w-full flex-col rounded-t-3xl rounded-b-2xl p-5 sm:p-7 md:col-span-6 md:max-h-[74dvh] md:rounded-3xl"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
              Birthday Note
            </p>
            <h2
              tabIndex={-1}
              data-stage-heading
              className="font-display text-xl font-bold outline-none sm:text-2xl"
            >
              For <span className="gradient-text">{nickname || name}</span>
            </h2>
          </div>
          <Heart className="h-6 w-6 shrink-0 text-[var(--accent-a)]" aria-hidden="true" />
        </div>

        <div
          data-scroll-area="true"
          tabIndex={0}
          aria-label="Birthday letter content"
          className="flex-1 space-y-4 overflow-y-auto pr-1 text-left text-sm leading-relaxed text-[var(--fg)] sm:text-base"
        >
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

          <p className="whitespace-pre-line rounded-2xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4 font-medium italic">
            “{renderedMessage}”
          </p>

          {paragraphs.map((para, idx) => (
            <motion.p
              key={idx}
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reducedMotion ? 0 : 0.1 + idx * 0.12, duration: 0.3 }}
              className="whitespace-pre-line text-[var(--muted)]"
            >
              {para}
            </motion.p>
          ))}

          {senderName && (
            <p className="font-script pt-2 text-right text-2xl font-semibold text-[var(--fg)]">
              — {senderName}
            </p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
          <Button variant="glass" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Cake
          </Button>

          <Button variant="primary" onClick={onNext}>
            Continue to Finale
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </motion.article>
    </section>
  );
}
