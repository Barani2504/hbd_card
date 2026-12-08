import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Flower2, X } from 'lucide-react';

export function FlowerCrownModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--surface-scrim)] p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="flower-crown-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            className="glass-panel relative w-full max-w-2xl overflow-hidden p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Flower2 className="h-5 w-5 text-[var(--accent-a)]" aria-hidden="true" />
                <h2 id="flower-crown-title" className="text-lg font-bold">
                  Birthday Flower Crown (3D Interactive)
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Flower Crown viewer"
                className="glass-pill touch-target inline-flex items-center justify-center p-2 text-[var(--fg)] transition hover:scale-105"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="sketchfab-embed-wrapper overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface-media)]">
              <div className="relative aspect-[16/10] w-full">
                <iframe
                  title="Flower Crown"
                  frameBorder="0"
                  allowFullScreen
                  allow="autoplay; fullscreen; xr-spatial-tracking"
                  src="https://sketchfab.com/models/190976d2ce5d4091b191c6cac4ea3f67/embed"
                  className="absolute inset-0 h-full w-full"
                  loading="lazy"
                />
              </div>
              <p className="px-3 py-2.5 text-center text-xs text-[var(--muted)]">
                <a
                  href="https://sketchfab.com/3d-models/flower-crown-190976d2ce5d4091b191c6cac4ea3f67"
                  target="_blank"
                  rel="noreferrer nofollow"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent-d)] underline-offset-2 hover:underline"
                >
                  Flower Crown <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>{' '}
                by{' '}
                <a
                  href="https://sketchfab.com/bariacg"
                  target="_blank"
                  rel="noreferrer nofollow"
                  className="font-semibold text-[var(--accent-d)] underline-offset-2 hover:underline"
                >
                  bariacg
                </a>{' '}
                on Sketchfab
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
