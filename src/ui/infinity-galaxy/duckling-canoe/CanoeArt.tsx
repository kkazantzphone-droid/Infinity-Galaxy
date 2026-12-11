import crew from './crew.webp';
import type { Point } from './rowing';
export function Rider({
  kind,
  size,
}: {
  kind: 'boat' | 'willow' | 'lily';
  size: number;
}) {
  const x = kind === 'willow' ? 320 : 0,
    y = kind === 'lily' ? 320 : 0;
  return (
    <svg
      x={-size / 2}
      y={-size / 2}
      width={size}
      height={size}
      viewBox={x + ' ' + y + ' 320 320'}
      overflow="hidden"
      data-canoe-sprite={kind}
      aria-hidden="true"
    >
      <image href={crew} width="640" height="640" />
    </svg>
  );
}
export function Blade({ side, tip }: { side: 'left' | 'right'; tip: Point }) {
  const sign = side === 'left' ? -1 : 1,
    root = { x: sign * 8, y: 4 },
    angle = (Math.atan2(tip.x - root.x, root.y - tip.y) * 180) / Math.PI;
  return (
    <g data-canoe-paddle={side}>
      <line
        x1={root.x}
        y1={root.y}
        x2={tip.x}
        y2={tip.y}
        stroke="#382719"
        strokeWidth="5.6"
        strokeLinecap="round"
      />
      <line
        x1={root.x}
        y1={root.y}
        x2={tip.x}
        y2={tip.y}
        stroke="#f5bd65"
        strokeWidth="2.8"
      />
      <g
        transform={
          'translate(' + tip.x + ' ' + tip.y + ') rotate(' + angle + ')'
        }
        data-canoe-grip={side}
      >
        <path
          d="M0 8Q-6 7 -6 -3L-5 -12Q0 -17 5 -12L6 -3Q6 7 0 8Z"
          fill={side === 'right' ? '#ffbf6a' : '#ffe6a0'}
          stroke="#71411a"
          strokeWidth="2.2"
        />
        <path d="M0 4V-10" stroke="#925223" strokeWidth="1.6" />
        <circle r="23" fill="transparent" data-canoe-pick={side} />
      </g>
    </g>
  );
}
export function StrokePicture({
  kind,
}: {
  kind: 'left' | 'right' | 'both' | 'back';
}) {
  return (
    <svg viewBox="0 0 48 36" aria-hidden="true">
      <path
        d="M24 2q-9 10-6 27l6 4 6-4q3-17-6-27Z"
        fill="#287c67"
        stroke="#ffedbd"
        strokeWidth="2"
      />
      {(['left', 'right'] as const).map((s) => {
        const show = kind === s || kind === 'both' || kind === 'back';
        return (
          <g
            key={s}
            transform={s === 'right' ? 'translate(48) scale(-1 1)' : undefined}
            opacity={show ? 1 : 0.2}
          >
            <path
              d="m20 18-11-8"
              stroke="#ffd484"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M12 12 3 10 2 4l4-1 7 7Z"
              fill="#ffbf68"
              stroke="#926332"
              strokeWidth=".8"
            />
          </g>
        );
      })}
      <path
        d={
          kind === 'back'
            ? 'M40 11v16m-4-5 4 5 4-5'
            : kind === 'both'
              ? 'M39 28V12m-4 5 4-5 4 5'
              : kind === 'left'
                ? 'M30 21q9 0 12-9m-6 1 7-3v7'
                : 'M18 21q-9 0-12-9m6 1-7-3v7'
        }
        fill="none"
        stroke="#fff4d8"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function Symbol({
  name,
}: {
  name: 'home' | 'parade' | 'step' | 'encore' | 'replay';
}) {
  const d = {
    home: 'M3 9l8-5 10 5 8-5v21l-8 5-10-5-8 5ZM11 4v21M21 9v21',
    parade: 'M22 3a11 11 0 1 0 7 17A13 13 0 0 1 22 3ZM4 28q5-4 10 0t10 0',
    step: 'm8 6 13 10-13 10ZM25 6v20',
    encore: 'M7 12a11 11 0 1 1-1 6m-2-9 3 6 7-3',
    replay: 'M7 12a11 11 0 1 1-1 6m-2-9 3 6 7-3',
  };
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={d[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
