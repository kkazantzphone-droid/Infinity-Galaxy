import { combOrigin } from './dances';
import type { Flower, Point } from './dances';
export function Pollen({
  kind,
  marked = false,
}: {
  kind: Flower;
  marked?: boolean;
}) {
  return (
    <g data-waggle-pollen={marked ? kind : undefined} strokeLinejoin="round">
      {kind === 'cornflower' ? (
        <>
          <path
            d="m0 -16 3 6 6 -5 0 7 7 -2 -3 7 5 4 -8 2 2 7 -7 -3 -5 8 -3 -7 -7 2 1 -7 -7 -2 5 -5 -4 -6 7 0 1 -7 5 4Z"
            fill="#809bd2"
            stroke="#424c82"
            strokeWidth="1.7"
          />
          <circle r="6.5" fill="#acbfea" stroke="#5d648b" strokeWidth="1.4" />
          <circle cx="-2" cy="-1" r="1.7" fill="#f3de9b" />
        </>
      ) : (
        <>
          <path
            d="M-12 0Q-16 -9 -6 -12Q-1 -17 6 -12Q17 -10 13 -1Q18 7 8 12Q0 17 -8 11Q-16 9 -12 0Z"
            fill="#e0a046"
            stroke="#a25135"
            strokeWidth="2"
          />
          {[
            [-5, -4],
            [3, -7],
            [6, 0],
            [-2, 1],
            [-5, 7],
            [3, 6],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2" fill="#ad5638" />
          ))}
          <path
            d="M-10 -4Q-8 -9 -5 -9"
            fill="none"
            stroke="#ffe2a0"
            strokeWidth="2"
          />
        </>
      )}
    </g>
  );
}
export function Bee({
  p,
  angle,
  scale = 1,
  load,
  mark,
}: {
  p: Point;
  angle: number;
  scale?: number;
  load?: Flower | null;
  mark?: 'recruit' | 'replay' | 'dancer';
}) {
  return (
    <g
      transform={`translate(${p.x} ${p.y})`}
      data-waggle-recruit={mark === 'recruit' ? '' : undefined}
      data-waggle-replay-bee={mark === 'replay' ? '' : undefined}
      data-waggle-dancer={mark === 'dancer' ? '' : undefined}
    >
      <g
        transform={`rotate(${angle}) scale(${scale})`}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="m-4 3 -5 6m12 -7 -2 7m5 -8 3 5"
          fill="none"
          stroke="#554938"
          strokeWidth="1.9"
        />
        <path
          d="M-17 1Q-15 -8 -6 -8Q3 -9 7 0Q5 7 -5 7Q-12 7 -17 1Z"
          fill="#e6ad48"
          stroke="#594d37"
          strokeWidth="1.8"
        />
        <path
          d="M-12 -6q3 6 -1 10m8 -12q3 8 -1 14"
          stroke="#5d503b"
          strokeWidth="3"
          fill="none"
        />
        <path
          d="M0 -3Q-14 -17 -7 -21Q2 -22 5 -7Q9 -19 14 -16Q17 -8 7 -3Z"
          fill="#dbe9df"
          fillOpacity=".92"
          stroke="#788f8b"
          strokeWidth="1.4"
        />
        <circle
          cx="7"
          cy="-1"
          r="6"
          fill="#b68e4e"
          stroke="#584b38"
          strokeWidth="1.5"
        />
        <circle cx="10" cy="-2" r="2" fill="#342e28" />
        <path
          d="M11 -6q2 -5 6 -4"
          fill="none"
          stroke="#634f38"
          strokeWidth="1.6"
        />
        {load && (
          <g data-waggle-carry={load} transform="translate(-2 6) scale(.34)">
            <Pollen kind={load} />
          </g>
        )}
      </g>
    </g>
  );
}
export function Sun({ p, scale = 1 }: { p: Point; scale?: number }) {
  return (
    <g
      transform={`translate(${p.x} ${p.y}) scale(${scale})`}
      fill="#f5cb70"
      stroke="#916b3c"
      strokeWidth="1.3"
    >
      <circle r="5" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <path
          key={a}
          transform={`rotate(${a})`}
          d="M0 -7v-4"
          stroke="#c28c42"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}
const cells = Array.from({ length: 13 }, (_, i) =>
  Array.from(
    { length: 10 },
    (_, j) => `translate(${i * 20 - 1} ${j * 23 + (i % 2) * 11.5 - 10})`,
  ),
).flat();
export function Comb({
  run,
  fraction,
  replay = false,
  hint = false,
}: {
  run: Point;
  fraction: number;
  replay?: boolean;
  hint?: boolean;
}) {
  const end = { x: combOrigin.x + run.x, y: combOrigin.y + run.y },
    angle = (Math.atan2(run.y, run.x) * 180) / Math.PI;
  return (
    <svg
      viewBox="0 0 240 200"
      data-waggle-comb={replay ? undefined : ''}
      data-waggle-replay-comb={replay ? '' : undefined}
      aria-hidden="true"
    >
      <rect width="240" height="200" rx="8" fill="#cfa367" />
      <g fill="#e3ba77" stroke="#b48b57" strokeWidth=".95">
        {cells.map((t, i) => (
          <path
            key={i}
            transform={t}
            d="M-13 0 -6.5 -11.5 6.5 -11.5 13 0 6.5 11.5 -6.5 11.5Z"
          />
        ))}
      </g>
      <g stroke="#806d4d" opacity=".53" fill="none">
        <circle
          cx={combOrigin.x}
          cy={combOrigin.y}
          r="82"
          strokeWidth="1.3"
          strokeDasharray="2.6 6.5"
        />
        <circle
          cx={combOrigin.x}
          cy={combOrigin.y}
          r="49"
          strokeWidth="1"
          strokeDasharray="2 7.5"
        />
      </g>
      <Sun p={{ x: 120, y: 12 }} scale={0.82} />
      {hint && (
        <g data-waggle-cue="draw" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M113 72Q103 59 82 48m4 10 -7 -12 14 -1"
            fill="none"
            stroke="#674728"
            strokeWidth="5.6"
          />
          <path
            d="M113 72Q103 59 82 48"
            fill="none"
            stroke="#ffe89a"
            strokeWidth="3"
            strokeDasharray="4 4"
          />
          <path
            d="m86 58 -7 -12 14 -1"
            fill="none"
            stroke="#ffe89a"
            strokeWidth="2.8"
          />
        </g>
      )}
      <line
        data-waggle-run={replay ? undefined : ''}
        data-waggle-replay-run={replay ? '' : undefined}
        x1={combOrigin.x}
        y1={combOrigin.y}
        x2={end.x}
        y2={end.y}
        stroke="#725134"
        strokeWidth="5.6"
        strokeLinecap="round"
      />
      <line
        x1={combOrigin.x}
        y1={combOrigin.y}
        x2={end.x}
        y2={end.y}
        stroke="#ffe49a"
        strokeWidth="2.3"
        strokeDasharray="3 4"
        strokeLinecap="round"
      />
      <circle
        cx={combOrigin.x}
        cy={combOrigin.y}
        r="5.1"
        fill="#fff0b0"
        stroke="#785c3c"
        strokeWidth="2"
      />
      <circle
        data-waggle-handle=""
        cx={end.x}
        cy={end.y}
        r="9"
        stroke="#ffeab0"
        strokeWidth="2.1"
        fill="#ba7e3e"
        fillOpacity=".3"
      />
      <Bee
        p={{
          x: combOrigin.x + run.x * fraction,
          y: combOrigin.y + run.y * fraction,
        }}
        angle={angle}
        scale={0.65}
        mark="dancer"
      />
    </svg>
  );
}
