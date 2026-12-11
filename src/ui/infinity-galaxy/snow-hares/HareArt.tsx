import { paint } from './paint';
import {
  footprint,
  joins,
  powder,
  radius,
  collar,
  type Garden,
  type Snow,
  type Mark,
  type Ears,
} from './snow';
function Thread({ garden }: { garden: Garden }) {
  const red = garden === 0;
  return (
    <g>
      <path
        d="M-21 1q-11 0-13 7 11 1 17-5M9 5q0 12 9 20l5-3 5-1Q16 10 20 1"
        fill={red ? '#bf5a49' : '#397e83'}
        stroke={red ? '#874638' : '#315f66'}
        strokeWidth="1.8"
      />
      <path
        d="M-23-3C-18-11 15-12 24-5q10 10-13 13C-6 10-27 4-23-3Z"
        fill={red ? '#ce6551' : '#469295'}
        stroke={red ? '#924838' : '#37696e'}
        strokeWidth="2"
      />
      <path d="M-17-2C-8-7 11-7 18-3q-9 5-22 4Z" fill="#758494" />
      <path
        d="m-20 1 4 3m4-2 4 4m4-3 4 4m4-4 4 3m5-5 4 2m3 13 3-2"
        fill="none"
        stroke="#f4d29e"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </g>
  );
}
function Rabbit({
  x,
  y,
  r,
  ears,
  garden,
  turn,
  flecks,
}: {
  x: number;
  y: number;
  r: number;
  ears: Ears;
  garden: Garden;
  turn: number;
  flecks: number;
}) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <ellipse
        rx={r * 1.14}
        ry={r * 0.23}
        cy={r * 0.72}
        fill="#707c9c"
        opacity=".39"
      />
      <image
        href={paint.ball}
        x={-r}
        y={-r * 1.08}
        width={r * 2}
        height={r * 1.9}
      />
      <g transform={'translate(0 ' + -r * 0.39 + ') scale(' + r / 39 + ')'}>
        <Thread garden={garden} />
      </g>
      <image
        href={paint[ears]}
        x={-r * 0.64}
        y={-r * 2.52}
        width={1.32 * r}
        height={1.3 * r}
      />
      <image
        href={paint.ball}
        x={-r * 0.65}
        y={-r * 1.66}
        width={1.3 * r}
        height={1.23 * r}
      />
      <g transform={'translate(0 ' + -r * 0.99 + ') scale(' + r / 34 + ')'}>
        <circle cx="-8" cy="-2" r="1.9" fill="#493a3a" />
        <circle cx="7" cy="-2" r="1.9" fill="#493a3a" />
        <path d="m-3 2 6-.4-3 3.5Z" fill="#a16f62" />
        <path
          d="M0 5q-2 4-5 2m5-2q2 3 5 1m-15-1-8-2m8 5-8 1m26-3 7-3m-7 6 8 1"
          fill="none"
          stroke="#7c6860"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </g>
      {Array.from({ length: Math.min(11, flecks) }, (_, i) => {
        const a = i * 2.4 + turn,
          far = r * (0.22 + 0.04 * (i % 6));
        return (
          <ellipse
            key={i}
            cx={Math.cos(a) * far}
            cy={Math.sin(a) * far * 0.65 + r * 0.18}
            rx={r * 0.04 + 1}
            ry={r * 0.025 + 0.8}
            fill={i % 2 ? '#8f7761' : '#b57867'}
            opacity=".84"
          />
        );
      })}
    </g>
  );
}
function path(trail: Mark[]) {
  return trail
    .map((p, n) => (n ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1))
    .join(' ');
}
export function PowderField({ s }: { s: Snow }) {
  const r = radius(s.snow),
    bed = joins[s.garden],
    seen = new Set(s.harvest),
    sculpt = s.phase === 'ears';
  const flecks = powder(s.garden).filter((p) => p.fleck && seen.has(p.id));
  return (
    <>
      {powder(s.garden).map((p) =>
        seen.has(p.id) ? (
          <g key={p.id} data-hare-patch={p.id} data-hare-fresh="false">
            <ellipse
              cx={p.x}
              cy={p.y}
              rx="13"
              ry="6"
              fill="#afada0"
              opacity=".4"
            />
            {p.id % 4 === 0 && (
              <path
                d={'M' + (p.x - 3) + ' ' + (p.y + 2) + 'q-4-7-6-5m6 5q0-9 5-11'}
                stroke="#908f74"
                strokeWidth="1.8"
                fill="none"
              />
            )}
          </g>
        ) : (
          <g key={p.id} data-hare-patch={p.id} data-hare-fresh="true">
            <path
              d={
                'M' + (p.x - 10) + ' ' + (p.y + 2) + 'q4-9 15-6l6 4q-9-1-15 4Z'
              }
              fill="#fffdf3"
              opacity={0.3 + p.volume / 8500}
            />
            {p.fleck && (
              <ellipse
                cx={p.x}
                cy={p.y}
                rx="2.7"
                ry="1.4"
                fill={p.fleck === 'petal' ? '#ad726c' : '#978473'}
                opacity=".83"
              />
            )}
          </g>
        ),
      )}
      <g data-hare-rut="" opacity=".38" stroke="#a19cab" strokeLinecap="round">
        {s.trail.slice(1).map((mark, i) => {
          const previous = s.trail[i];
          if (!previous) return null;
          const width = 2 * footprint(previous.r);
          return (
            <line
              key={i}
              data-hare-sweep-width={width.toFixed(3)}
              x1={previous.x}
              y1={previous.y}
              x2={mark.x}
              y2={mark.y}
              strokeWidth={width}
            />
          );
        })}
      </g>
      <path
        data-hare-trail=""
        d={path(s.trail)}
        stroke="#e9e3da"
        opacity=".68"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {!sculpt && (
        <g
          data-hare-scarf=""
          transform={
            'translate(' +
            (bed.x + (s.note === 'small' ? 36 : 0)) +
            ' ' +
            (bed.y + (s.note === 'small' ? 15 : 6)) +
            ') rotate(' +
            (s.note === 'small' ? 22 : 0) +
            ') scale(' +
            collar(s.garden) / 25 +
            ')'
          }
        >
          <ellipse rx="39" ry="18" cy="3" fill="#e1dfd4" opacity=".78" />
          <Thread garden={s.garden} />
          <rect x="-45" y="-35" width="91" height="73" fill="transparent" />
        </g>
      )}
      {sculpt ? (
        <Rabbit
          x={bed.x}
          y={bed.y - 3}
          r={r}
          ears={s.ears}
          garden={s.garden}
          turn={s.turn}
          flecks={flecks.length}
        />
      ) : (
        <g
          data-hare-ball=""
          transform={'translate(' + s.p.x + ' ' + s.p.y + ')'}
        >
          <ellipse
            cx={r * 0.17}
            cy={r * 0.44}
            rx={r * 1.12}
            ry={r * 0.27}
            fill="#8790aa"
            opacity=".45"
          />
          <image
            href={paint.ball}
            x={-r}
            y={-r * 1.31}
            width={r * 2}
            height={r * 2}
          />
          <g
            transform={
              'translate(0 ' +
              -r * 0.33 +
              ') rotate(' +
              (s.turn * 180) / Math.PI +
              ')'
            }
          >
            <path
              d={
                'M' +
                -r * 0.55 +
                ' ' +
                -r * 0.2 +
                'q' +
                r * 0.28 +
                ' ' +
                -r * 0.2 +
                ' ' +
                r * 0.4 +
                ' ' +
                -r * 0.07
              }
              stroke="#96a9cd"
              strokeWidth={r * 0.075}
              fill="none"
              opacity=".85"
            />
            {flecks.slice(0, 14).map((p, i) => (
              <ellipse
                key={p.id}
                cx={Math.cos(i * 2.4) * r * (0.3 + (i % 4) * 0.1)}
                cy={Math.sin(i * 2.4) * r * (0.3 + (i % 4) * 0.1)}
                rx={2.2}
                ry={1.45}
                fill={p.fleck === 'seed' ? '#856544' : '#ad6964'}
              />
            ))}
          </g>
          <circle cy={-r * 0.33} r={Math.max(r + 5, 35)} fill="transparent" />
        </g>
      )}
      {!sculpt && ['start', 'next', 'small'].includes(s.note) && (
        <path
          d={
            s.garden === 0
              ? 'M173 234q30-15 58-43m-14 3 15-4-3 15'
              : 'M443 224q-25-24-56-34m9 13-11-14 16-2'
          }
          fill="none"
          stroke="#7d6883"
          strokeWidth="4"
          strokeDasharray="3 7"
          strokeLinecap="round"
          pointerEvents="none"
        />
      )}
      {sculpt &&
        (['twigs', 'leaves'] as const).map((ears, i) => {
          const x = (s.garden === 0 ? 338 : 111) + i * 104;
          return (
            <g
              key={ears}
              data-hare-choice={ears}
              transform={'translate(' + x + ' 231)'}
            >
              <path
                d="m-40-29 75-3 6 62-77 4Z"
                fill={s.ears === ears ? '#ffe5aa' : '#f3d9bb'}
                stroke="#a47e6d"
                strokeWidth="3"
              />
              <path
                d="m-34-23 63-3 4 50-65 3Z"
                fill="none"
                stroke="#ab8d78"
                strokeDasharray="4 6"
              />
              <image
                href={paint[ears]}
                x="-27"
                y="-25"
                width="54"
                height="51"
              />
            </g>
          );
        })}
    </>
  );
}
export function SnowParty({ s }: { s: Snow }) {
  return (
    <>
      {s.hares.map((h, i) => {
        const x = i === 0 ? 160 : 440,
          y = 258,
          selected = s.chosen === i,
          length = Math.max(1, h.trail.length);
        const pts = h.trail
          .map(
            (p, n) =>
              (n ? 'L' : 'M') +
              (x - 99 + p.x * 0.34).toFixed(1) +
              ' ' +
              (252 + p.y * 0.23).toFixed(1),
          )
          .join(' ');
        return (
          <g
            key={i}
            data-hare-guest={i}
            data-hare-radius={radius(h.snow).toFixed(3)}
            data-hare-ears={h.ears}
            data-hare-tracks={length}
            data-hare-source-path={path(h.trail)}
            data-hare-collected={h.harvest.join(',')}
          >
            <ellipse
              cx={x}
              cy={y + 23}
              rx="104"
              ry="26"
              fill={selected ? '#fff1c8' : '#d6d5e0'}
              opacity=".52"
            />
            <path
              d={pts}
              fill="none"
              stroke="#fff4dd"
              strokeWidth={selected ? 9 : 6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pts}
              fill="none"
              stroke={i === 0 ? '#ab7776' : '#5f8692'}
              strokeWidth={selected ? 4.8 : 3.3}
              strokeDasharray="2 7"
              strokeLinecap="round"
            />
            <Rabbit
              x={x}
              y={y}
              r={radius(h.snow)}
              ears={h.ears}
              garden={h.garden}
              turn={h.turn}
              flecks={
                powder(h.garden).filter(
                  (p) => p.fleck && h.harvest.includes(p.id),
                ).length
              }
            />
            <rect
              x={x - 115}
              y="67"
              width="230"
              height="270"
              fill="transparent"
            />
          </g>
        );
      })}
    </>
  );
}
