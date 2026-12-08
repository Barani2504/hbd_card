import { useEffect, useState } from 'react';
import { ExternalLink, Flower2, WifiOff } from 'lucide-react';
import { Modal } from '../ui/Modal';

export function FlowerCrownModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Birthday Flower Crown"
      titleId="flower-crown-title"
      maxWidthClass="max-w-2xl"
      icon={<Flower2 className="h-5 w-5 text-[var(--accent-a)]" aria-hidden="true" />}
    >
      <div className="sketchfab-embed-wrapper overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface-media)]">
        {online ? (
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
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <WifiOff className="h-8 w-8 text-[var(--muted)]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[var(--fg)]">
              You appear to be offline.
            </p>
            <p className="max-w-sm text-xs text-[var(--muted)]">
              The interactive Sketchfab Flower Crown requires an internet connection — your local
              3D birthday tiara remains available right on the Celebration stage!
            </p>
          </div>
        )}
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
    </Modal>
  );
}
