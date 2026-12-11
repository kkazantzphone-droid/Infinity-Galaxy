import tokens from './tokens.webp';
import {
  ends,
  line,
  sample,
  stars,
  type Flight,
  type Point,
  type Star,
} from './gravity';
type Token = 'moon' | 'comet' | Star;
// The moon centre, brass comet nose and embroidered star hearts inside the painted atlas cells.
const pivots = {
  moon: [120, 119],
  comet: [182, 114],
  gold: [120, 112],
  ice: [120, 98],
} as const;
const cells = { moon: 0, comet: 1, gold: 2, ice: 3 };
export function TokenArt({
  kind,
  x,
  y,
  size,
  angle = 0,
}: {
  kind: Token;
  x: number;
  y: number;
  size: number;
  angle?: number;
}) {
  const [px, py] = pivots[kind];
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <svg
        x={(-px * size) / 240}
        y={(-py * size) / 240}
        width={size}
        height={size}
        viewBox={`${cells[kind] * 240} 0 240 240`}
        overflow="hidden"
      >
        <image href={tokens} width="960" height="240" />
      </svg>
    </g>
  );
}
export function Moon({ p, grab = false }: { p: Point; grab?: boolean }) {
  return (
    <g data-comet-moon="" data-x={p.x} data-y={p.y}>
      <circle
        cx={p.x}
        cy={p.y}
        r="23"
        fill="#121726"
        opacity=".55"
        transform="translate(2 3)"
      />
      <TokenArt kind="moon" {...p} size={65} />
      {grab && (
        <foreignObject x={p.x - 46} y={p.y - 46} width="92" height="92">
          <div className="comet-grip" data-comet-grip="moon" />
        </foreignObject>
      )}
    </g>
  );
}
export function Badge({ id, lit }: { id: Star; lit: boolean }) {
  const p = stars[id];
  return (
    <g
      data-comet-star={id}
      data-lit={lit ? 'yes' : 'no'}
      transform={`translate(${p.x} ${p.y})`}
    >
      {lit && (
        <g
          data-comet-glow=""
          fill="none"
          stroke={id === 'gold' ? '#ffde8a' : '#a2efff'}
        >
          <circle r="26" strokeDasharray="3 7" strokeWidth="2.8" />
          <path
            d="M-25-14l-7-4m28-9 -1-7m29 15 7-5m-4 30 7 3"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      )}
      <TokenArt kind={id} x={0} y={0} size={59} />
    </g>
  );
}
export function BoardFilm({
  run,
  frame,
  id,
  kept = [],
}: {
  run: Flight;
  frame: number;
  id: Star | 'work';
  kept?: Star[];
}) {
  const pt = sample(run, frame),
    d = line(run, frame),
    awake = run.hit !== null && frame >= run.wake,
    ink = run.hit === 'ice' ? '#a6efff' : '#ffe19a';
  return (
    <g
      data-comet-show={id}
      data-comet-frame={frame}
      data-frame={frame}
      data-count={run.frames.length}
      data-moon-x={run.moon.x}
      data-moon-y={run.moon.y}
      data-hit={run.hit ?? ''}
      data-wake={run.wake}
      data-end={run.end}
    >
      <path
        d={d}
        fill="none"
        stroke="#07293a"
        strokeWidth="7"
        strokeLinejoin="round"
        strokeLinecap="round"
        opacity=".85"
      />
      {awake && (
        <path
          data-comet-ribbon=""
          d={d}
          fill="none"
          stroke={run.hit === 'ice' ? '#34899e' : '#c07140'}
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <path
        data-comet-trace=""
        d={d}
        fill="none"
        stroke={awake ? ink : '#e9e9d8'}
        strokeWidth={awake ? 2.6 : 2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {awake && (
        <path
          d={d}
          fill="none"
          stroke="#f8fff8"
          strokeWidth=".95"
          strokeDasharray="1 9"
          transform="translate(0 1.8)"
        />
      )}
      <Moon p={run.moon} />
      {ends
        .filter((k) => id === 'work' || k === id)
        .map((k) => (
          <Badge
            key={k}
            id={k}
            lit={kept.includes(k) || (awake && k === run.hit)}
          />
        ))}
      <g
        data-comet-probe=""
        data-x={pt.x}
        data-y={pt.y}
        data-vx={pt.vx}
        data-vy={pt.vy}
        data-t={pt.t}
      >
        <TokenArt
          kind="comet"
          x={pt.x}
          y={pt.y}
          size={55}
          angle={(Math.atan2(pt.vy, pt.vx) * 180) / Math.PI}
        />
      </g>
      {frame === run.frames.length - 1 && run.end === 'moon' && (
        <g
          transform={`translate(${pt.x} ${pt.y})`}
          fill="none"
          stroke="#ffd789"
          strokeWidth="2.5"
        >
          <path d="M-10-12l-4-5m12-2v-6m13 11 4-5" />
          <circle cx="-16" cy="5" r="2" />
        </g>
      )}
    </g>
  );
}
export function Guide({ p }: { p: Point }) {
  const d = `M${p.x - 6} ${p.y - 24}q-5 -14 -14 -25m-1 11 1 -11 10 3`;
  return (
    <g
      data-comet-cue="moon"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      pointerEvents="none"
    >
      <path d={d} stroke="#3b293e" strokeWidth="7" />
      <path d={d} stroke="#ffe59e" strokeWidth="3.5" />
    </g>
  );
}
