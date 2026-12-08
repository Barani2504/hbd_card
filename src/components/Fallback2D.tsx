import type { StageId } from '../scenes/sceneTypes';

export function Fallback2D({
  stage,
  lightsOn,
  doorOpen,
  giftUnwrapped,
  flamesLit,
}: {
  stage: StageId;
  lightsOn: boolean;
  doorOpen: boolean;
  giftUnwrapped: boolean;
  flamesLit: boolean;
}) {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center p-6"
      aria-hidden="true"
    >
      <div className="relative flex h-64 w-64 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--glass)] shadow-2xl">
        {(stage === 'hero' || stage === 'celebration' || stage === 'finale') && (
          <svg viewBox="0 0 200 200" className="h-48 w-48 drop-shadow-xl">
            <ellipse cx="100" cy="170" rx="74" ry="12" fill="#f5d27a" opacity="0.9" />
            <rect x="44" y="122" width="112" height="44" rx="14" fill="#ff8fc2" />
            <rect x="58" y="88" width="84" height="38" rx="12" fill="#fff3ea" />
            <rect x="74" y="58" width="52" height="32" rx="10" fill="#b79bff" />
            {[84, 100, 116].map((x) => (
              <g key={x}>
                <rect x={x - 3} y="38" width="6" height="22" rx="3" fill="#ffd36e" />
                {flamesLit && (
                  <path
                    d={`M${x} 20 C${x + 6} 29, ${x + 6} 36, ${x} 38 C${x - 6} 36, ${x - 6} 29, ${x} 20 Z`}
                    fill="#ffb84d"
                  />
                )}
              </g>
            ))}
          </svg>
        )}

        {stage === 'dark-room' && (
          <svg viewBox="0 0 160 160" className="h-36 w-36">
            <circle
              cx="80"
              cy="84"
              r="34"
              fill={lightsOn ? '#ffe699' : '#3a325c'}
              stroke="#b0b8c9"
              strokeWidth="4"
            />
            <rect x="68" y="34" width="24" height="20" rx="6" fill="#b0b8c9" />
          </svg>
        )}

        {(stage === 'empty-room' || stage === 'hallway') && (
          <svg viewBox="0 0 160 160" className="h-40 w-40">
            <rect
              x="46"
              y="24"
              width="68"
              height="112"
              rx="6"
              fill={doorOpen ? '#241447' : '#9c6644'}
              stroke="#68432b"
              strokeWidth="6"
            />
            {stage === 'hallway' && (
              <circle cx="38" cy="70" r="18" fill="#e7e4ff" opacity="0.85" />
            )}
          </svg>
        )}

        {(stage === 'gift' || stage === 'letter') && (
          <svg viewBox="0 0 160 160" className="h-36 w-36">
            <rect x="38" y="64" width="84" height="70" rx="10" fill="#7c5cff" />
            <rect x="72" y="64" width="16" height="70" fill="#ffd36e" />
            <rect
              x="32"
              y={giftUnwrapped ? '32' : '52'}
              width="96"
              height="18"
              rx="6"
              fill="#ff4fa3"
            />
          </svg>
        )}
      </div>
    </div>
  );
}
