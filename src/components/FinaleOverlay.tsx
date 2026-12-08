import { useState } from 'react';
import { Flower2, Info, RotateCcw, Share2, Sparkles } from 'lucide-react';
import type { CountdownEvaluation } from '../lib/timer';
import { ASSET_MANIFEST } from '../config/assets.manifest';
import { getCanonicalShareUrl } from '../config/card.config';
import { Modal } from '../ui/Modal';

interface FinaleOverlayProps {
  name: string;
  countdown: CountdownEvaluation;
  onMakeWish: () => void;
  onReplay: () => void;
  onOpenFlowerCrown: () => void;
  onModalChange?: (open: boolean) => void;
}

export function FinaleOverlay({
  name,
  countdown,
  onMakeWish,
  onReplay,
  onOpenFlowerCrown,
  onModalChange,
}: FinaleOverlayProps) {
  const [wishSent, setWishSent] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [creditsOpen, setCreditsOpen] = useState(false);

  const setCreditsModal = (open: boolean) => {
    setCreditsOpen(open);
    onModalChange?.(open);
  };

  const handleWish = () => {
    setWishSent(true);
    setStatusMsg('Wish made! Officially sent up to the stars.');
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
        setStatusMsg('Birthday card shared!');
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setStatusMsg('Canonical link copied to clipboard!');
      }
    } catch {
      setStatusMsg('Ready to share whenever you like.');
    }
  };

  return (
    <section className="pointer-events-none flex flex-1 flex-col items-center justify-between gap-4 py-2 text-center">
      <div className="pointer-events-none max-w-lg">
        <span className="glass-pill pointer-events-auto inline-block px-4 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-[var(--fg)]">
          ✦ Make a Birthday Wish
        </span>
        <h2
          tabIndex={-1}
          data-stage-heading
          className="glass-heading pointer-events-auto mt-3 rounded-3xl px-6 py-2.5 text-2xl font-extrabold outline-none sm:text-4xl"
        >
          Here’s to your best year yet, <span className="gradient-text">{name}</span>
        </h2>
      </div>

      <div className="pointer-events-auto glass-panel w-full max-w-xl p-5 sm:p-6">
        <p className="text-sm text-[var(--muted)] sm:text-base">
          Close your eyes, make a wish, or revisit any chapter of your birthday surprise.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleWish}
            className="touch-target inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:scale-[1.03] active:scale-[0.98]"
            style={{
              background: 'linear-gradient(100deg, var(--accent-a), var(--accent-b))',
            }}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {wishSent ? 'Send Another Wish' : 'Make a Wish'}
          </button>

          <button
            type="button"
            onClick={onOpenFlowerCrown}
            className="glass-pill touch-target inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[var(--fg)] transition hover:scale-[1.03]"
          >
            <Flower2 className="h-4 w-4 text-[var(--accent-a)]" aria-hidden="true" />
            Flower Crown
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="glass-pill touch-target inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[var(--fg)] transition hover:scale-[1.03]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Share
          </button>

          <button
            type="button"
            onClick={onReplay}
            className="glass-pill touch-target inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[var(--fg)] transition hover:scale-[1.03]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Replay
          </button>
        </div>

        <p aria-live="polite" className="mt-3 min-h-5 text-xs font-medium text-[var(--accent-c)]">
          {statusMsg}
        </p>

        <div className="mt-3 border-t border-[var(--line)] pt-3">
          <button
            type="button"
            onClick={() => setCreditsModal(true)}
            className="touch-target inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] underline-offset-4 hover:text-[var(--fg)] hover:underline"
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            3D Models, Flower Crown & Audio Credits
          </button>
        </div>
      </div>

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
            <strong className="text-[var(--fg)]">Audio</strong>: Synthesized locally via Web
            Audio API (CC0 / procedural).
          </li>
        </ul>
      </Modal>
    </section>
  );
}
