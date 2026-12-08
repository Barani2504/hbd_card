import { STAGE_ORDER, type StageId } from '../scenes/sceneTypes';
import { STAGE_LABELS } from '../content/story';

export function Stepper({
  currentStage,
  completedChapters,
  onSelectStage,
}: {
  currentStage: StageId;
  completedChapters: StageId[];
  onSelectStage: (stage: StageId) => void;
}) {
  return (
    <nav aria-label="Birthday story progress" className="glass-pill hidden items-center gap-1 px-2.5 py-1.5 sm:flex">
      {STAGE_ORDER.map((id, idx) => {
        const isCurrent = id === currentStage;
        const isDone = completedChapters.includes(id);
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectStage(id)}
            aria-label={`Jump to ${STAGE_LABELS[id]}`}
            aria-current={isCurrent ? 'step' : undefined}
            title={STAGE_LABELS[id]}
            className={`group flex h-6 w-6 items-center justify-center rounded-full transition ${
              isCurrent
                ? 'scale-110 bg-[var(--accent-a)] text-white shadow'
                : isDone
                  ? 'bg-[var(--accent-b)]/30 text-[var(--fg)] hover:bg-[var(--accent-b)]/50'
                  : 'bg-[var(--surface-subtle)] text-[var(--muted)] hover:bg-[var(--surface-track)]'
            }`}
          >
            <span className="text-[10px] font-bold">{idx + 1}</span>
          </button>
        );
      })}
    </nav>
  );
}
