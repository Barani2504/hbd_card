import { useState } from 'react';
import { motion } from 'framer-motion';
import { Flower2, Info, RotateCcw, Share2, Sparkles, X } from 'lucide-react';
import type { CountdownEvaluation } from '../lib/timer';

interface FinaleOverlayProps {
  name: string;
  countdown: CountdownEvaluation;
  reducedMotion: boolean;
  onMakeWish: () => void;
  onReplay: () => void;
  onOpenFlowerCrown: () => void;
}

const MODEL_CREDITS = [
  {
    title: 'Sketchfab Birthday cake',
    author: 'arloopa',
    url: 'https://sketchfab.com/3d-models/sketchfab-birthday-cake-6aed9d3299b9474ea4174aa0a4eac172',
    license: 'Sketchfab Standard',
  },
  {
    title: 'Gift',
    author: 'gorzi',
    url: 'https://sketchfab.com/3d-models/gift-f3d8abcd3b9442f39a9a2017d59b26a1',
    license: 'CC-BY-4.0',
  },
  {
    title: 'HPS Light Bulb',
    author: 'siotech2011',
    url: 'https://sketchfab.com/3d-models/hps-light-bulb-12f1f70b679640ce8ce8295100f5e3f0',
    license: 'CC-BY-4.0',
  },
  {
    title: 'Simple Wooden Door',
    author: 'kusuma844',
    url: 'https://sketchfab.com/3d-models/simple-wooden-door-19e6a54d3d14466a9099d58c71619d5a',
    license: 'CC-BY-4.0',
  },
  {
    title: "Child's room (night) - House - Room",
    author: 'JorandLehrer',
    url: 'https://sketchfab.com/3d-models/childs-room-night-house-room-61cba61b285f40b9a2740155e5510c50',
    license: 'CC-BY-4.0',
  },
  {
    title: 'Character Ghost',
    author: 'Elbolillo',
    url: 'https://sketchfab.com/3d-models/character-ghost-1d008085494f47fb81e408b506025d0d',
    license: 'CC-BY-4.0',
  },
  {
    title: 'Simple Tiara',
    author: 'AnnikaVeksø',
    url: 'https://sketchfab.com/3d-models/simple-tiara-d5a5bf3014c24780b619580aaf8b0793',
    license: 'CC-BY-4.0',
  },
  {
    title: 'Air Baloons',
    author: 'Uragan27',
    url: 'https://sketchfab.com/3d-models/air-baloons-53da1c66ca944ed4a5fc1687f97fc7e7',
    license: 'CC-BY-4.0',
  },
  {
    title: 'Colorful Balloons',
    author: 'assetfactory',
    url: 'https://sketchfab.com/3d-models/colorful-balloons-27200b6b364f45c085c5e99b891fa5c6',
    license: 'Sketchfab Standard',
  },
  {
    title: 'Balloon Arch',
    author: 'NightmareBunny_Officiel',
    url: 'https://sketchfab.com/3d-models/balloon-arch-95c3d09a6515445db1b0280ce71372c8',
    license: 'Sketchfab Standard',
  },
  {
    title: 'Flower Crown (Embed)',
    author: 'bariacg',
    url: 'https://sketchfab.com/3d-models/flower-crown-190976d2ce5d4091b191c6cac4ea3f67',
    license: 'Sketchfab Embed',
  },
];

export function FinaleOverlay({
  name,
  countdown,
  reducedMotion,
  onMakeWish,
  onReplay,
  onOpenFlowerCrown,
}: FinaleOverlayProps) {
  const [wishSent, setWishSent] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [creditsOpen, setCreditsOpen] = useState(false);

  const handleWish = () => {
    setWishSent(true);
    setStatusMsg('Wish made! Officially sent up to the stars.');
    onMakeWish();
  };

  const handleShare = async () => {
    const shareTitle = `Happy ${countdown.ageOrdinal ? `${countdown.ageOrdinal} ` : ''}Birthday, ${name}!`;
    const shareData = {
      title: shareTitle,
      text: `Come explore this interactive 3D birthday card for ${name}!`,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setStatusMsg('Birthday card shared!');
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        setStatusMsg('Link copied to clipboard!');
      }
    } catch {
      setStatusMsg('Ready to share whenever you like.');
    }
  };

  return (
    <motion.section
      key="finale-ui"
      initial={reducedMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? undefined : { opacity: 0, y: -12 }}
      className="pointer-events-none flex flex-1 flex-col items-center justify-between gap-4 py-2 text-center"
    >
      <div className="pointer-events-auto max-w-lg">
        <span className="glass-pill inline-block px-4 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-[var(--fg)]">
          ✦ Make a Birthday Wish
        </span>
        <h2 className="glass-heading mt-3 rounded-3xl px-6 py-2.5 text-2xl font-extrabold sm:text-4xl">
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
            onClick={() => setCreditsOpen(true)}
            className="touch-target inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] underline-offset-4 hover:text-[var(--fg)] hover:underline"
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            3D Models, Flower Crown & Audio Credits
          </button>
        </div>
      </div>

      {creditsOpen && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[var(--surface-scrim)] p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="credits-title"
          onClick={() => setCreditsOpen(false)}
        >
          <div
            className="glass-panel max-h-[80dvh] w-full max-w-lg overflow-y-auto p-6 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 id="credits-title" className="text-lg font-bold">
                3D Model & Audio Credits
              </h3>
              <button
                type="button"
                onClick={() => setCreditsOpen(false)}
                aria-label="Close credits"
                className="glass-pill touch-target inline-flex items-center justify-center p-2"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="space-y-2.5 text-xs text-[var(--muted)]">
              {MODEL_CREDITS.map((item) => (
                <li
                  key={item.title}
                  className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3"
                >
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[var(--fg)] underline-offset-2 hover:underline"
                  >
                    {item.title}
                  </a>{' '}
                  by {item.author} · <span className="font-medium">{item.license}</span>
                </li>
              ))}
              <li className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3">
                <strong className="text-[var(--fg)]">Audio</strong>: Synthesized locally via Web
                Audio API (CC0 / procedural).
              </li>
            </ul>
          </div>
        </div>
      )}
    </motion.section>
  );
}
