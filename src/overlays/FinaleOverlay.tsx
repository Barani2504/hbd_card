import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ChevronDown,
  Flower2,
  Info,
  MessageSquare,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import type { CountdownEvaluation } from '../lib/timer';
import { ASSET_MANIFEST } from '../config/assets.manifest';
import { getCanonicalShareUrl } from '../config/card.config';
import { STAGE_ORDER, type StageId } from '../scenes/sceneTypes';
import { FINALE_COPY, STAGE_LABELS } from '../content/story';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { GlassPanel } from '../ui/GlassPanel';
import { Pill } from '../ui/Pill';

interface FinaleOverlayProps {
  name: string;
  senderName: string;
  countdown: CountdownEvaluation;
  wishCount: number;
  reducedMotion: boolean;
  onMakeWish: () => void;
  onReplay: () => void;
  onBack: () => void;
  onJumpStage: (stage: StageId) => void;
  onOpenFlowerCrown: () => void;
  onModalChange?: (open: boolean) => void;
}

export function FinaleOverlay({
  name,
  senderName,
  countdown,
  wishCount,
  reducedMotion,
  onMakeWish,
  onReplay,
  onBack,
  onJumpStage,
  onOpenFlowerCrown,
  onModalChange,
}: FinaleOverlayProps) {
  const [statusMsg, setStatusMsg] = useState('');
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);

  const setCreditsModal = (open: boolean) => {
    setCreditsOpen(open);
    onModalChange?.(open);
  };

  const handleWish = () => {
    setStatusMsg(FINALE_COPY.wishToast);
    onMakeWish();
  };

  const handleShare = async () => {
    const shareUrl = getCanonicalShareUrl();
    const shareTitle = `Happy ${countdown.ageOrdinal ? `${countdown.ageOrdinal} ` : ''}Birthday!`;
    const shareData = {
      title: shareTitle,
      text: `Come explore this interactive 3D birthday card!`,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setStatusMsg(FINALE_COPY.shareSuccess);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setStatusMsg(FINALE_COPY.shareCopied);
      }
    } catch {
      setStatusMsg(FINALE_COPY.shareIdle);
    }
  };

  return (
    <section className="pointer-events-none flex flex-1 flex-col items-center justify-between gap-3 py-1 text-center">
      <div className="pointer-events-none relative max-w-lg">
        <Pill>{FINALE_COPY.badge}</Pill>
        <h2
          tabIndex={-1}
          data-stage-heading
          className="font-display glass-heading pointer-events-auto mt-2.5 rounded-3xl px-5 py-2.5 text-[clamp(1.4rem,4.5vw,2.4rem)] font-bold outline-none"
        >
          Here’s to your best year yet, <span className="gradient-text">{name}</span>
        </h2>
        <p className="font-script pointer-events-none mt-1.5 text-2xl font-semibold text-[var(--fg)]">
          — {senderName}
        </p>

        {/* Rising wish text animation */}
        <AnimatePresence>
          {wishCount > 0 && (
            <motion.p
              key={wishCount}
              initial={reducedMotion ? false : { opacity: 1, y: 12, scale: 0.9 }}
              animate={{ opacity: 0, y: -56, scale: 1.05 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.2, ease: 'easeOut' }}
              className="font-script pointer-events-none mt-2 text-2xl font-semibold text-[var(--accent-c)]"
            >
              ✦ Wish #{wishCount} sent to the stars ✦
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <GlassPanel className="pointer-events-auto w-full max-w-2xl px-3.5 py-2.5 sm:px-4 sm:py-3">
        {detailsOpen && (
          <p className="mb-2 text-xs text-[var(--muted)]">{FINALE_COPY.subtitle}</p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <Button variant="glass" iconOnly onClick={onBack} aria-label="Back to Letter" title="Back">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Button>

          <Button variant="primary" onClick={handleWish} className="px-4 py-1.5 text-xs sm:text-sm">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {wishCount > 0 ? 'Send Another Wish' : 'Make a Wish'}
          </Button>

          <Button variant="glass" onClick={onOpenFlowerCrown} className="px-3.5 py-1.5 text-xs sm:text-sm">
            <Flower2 className="h-4 w-4 text-[var(--accent-a)]" aria-hidden="true" />
            Flower Crown
          </Button>

          <Button variant="glass" onClick={handleShare} className="px-3.5 py-1.5 text-xs sm:text-sm">
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Share
          </Button>

          <Button variant="glass" iconOnly onClick={onReplay} aria-label="Replay Story" title="Replay">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </Button>

          <Button
            variant="ghost"
            iconOnly
            onClick={() => setDetailsOpen((o) => !o)}
            aria-expanded={detailsOpen}
            aria-label={detailsOpen ? 'Minimize finale panel' : 'Expand finale panel'}
            title={detailsOpen ? 'Hide extras' : 'Show chapters & credits'}
          >
            {detailsOpen ? (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            ) : (
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>

        {detailsOpen && (
          <>
            {/* Quick chapter picker for replay */}
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1 border-t border-[var(--line)] pt-2">
              {STAGE_ORDER.filter((id) => id !== 'finale').map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onJumpStage(id)}
                  className="rounded-full border border-[var(--line)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--muted)] transition hover:text-[var(--fg)]"
                >
                  {STAGE_LABELS[id].replace(/^Chapter \d+: /, '')}
                </button>
              ))}
            </div>

            {statusMsg && (
              <p aria-live="polite" className="mt-1.5 text-xs font-medium text-[var(--accent-c)]">
                {statusMsg}
              </p>
            )}

            <div className="mt-1">
              <Button variant="ghost" onClick={() => setCreditsModal(true)} className="py-1 text-xs">
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                3D Models, Flower Crown & Audio Credits
              </Button>
            </div>
          </>
        )}
      </GlassPanel>

      <Modal
        open={creditsOpen}
        onClose={() => setCreditsModal(false)}
        title="3D Model & Audio Credits"
        titleId="credits-title"
      >
        <ul className="space-y-2.5 text-left text-xs text-[var(--muted)]">
          {ASSET_MANIFEST.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3"
            >
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[var(--fg)] underline-offset-2 hover:underline"
              >
                {item.title}
              </a>{' '}
              by {item.author} · <span className="font-medium">{item.license}</span>
              {item.modified ? ` (modified: ${item.modified})` : ''}
            </li>
          ))}
          <li className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3">
            <strong className="text-[var(--fg)]">Audio</strong>: CC0 WAV buffers & procedural Web
            Audio API synthesis.
          </li>
        </ul>
      </Modal>
    </section>
  );
}
