import {
  body,
  bristles,
  dots,
  gates,
  last,
  reeds,
  rim,
  type Journey,
  type Lamp,
} from './senses';
import atlas from './tokens.webp';
export function Token({
  kind,
  x,
  y,
  size,
}: {
  kind: Lamp | 'shrew';
  x: number;
  y: number;
  size: number;
}) {
  return (
    <svg
      data-whisker-token={kind}
      x={x}
      y={y}
      width={size}
      height={size}
      viewBox={
        (kind === 'shrew' ? 0 : kind === 'sun' ? 240 : 480) + ' 0 240 240'
      }
      style={{ overflow: 'hidden' }}
    >
      <image href={atlas} width="720" height="240" />
    </svg>
  );
}
export function TunnelArt({
  kind,
  journey,
  frame = journey.frames.length - 1,
  active = false,
  miniature = false,
  cue = false,
}: {
  kind: Lamp;
  journey: Journey;
  frame?: number;
  active?: boolean;
  miniature?: boolean;
  cue?: boolean;
}) {
  const f = journey.frames[frame] ?? last(journey),
    lines = bristles(kind, f),
    g = gates[kind],
    gold = kind === 'sun' ? '#ffcd57' : '#b8bfff',
    angle = (f.heading * 180) / Math.PI;
  return (
    <g
      data-whisker-map={kind}
      data-frame={frame}
      data-last={journey.frames.length - 1}
    >
      <polyline
        data-whisker-trail=""
        points={dots(journey.frames.slice(0, frame + 1))}
        fill="none"
        stroke="#203835"
        strokeWidth={miniature ? 3.5 : 5.6}
        vectorEffect={miniature ? 'non-scaling-stroke' : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points={dots(journey.frames.slice(0, frame + 1))}
        fill="none"
        stroke={gold}
        strokeWidth={miniature ? 1.8 : 2.8}
        vectorEffect={miniature ? 'non-scaling-stroke' : undefined}
        strokeLinecap="round"
        strokeDasharray={miniature ? '3 1.4' : '2 5'}
      />
      <g
        data-whisker-gate={kind}
        transform={'translate(' + g.x + ' ' + g.y + ')'}
      >
        <ellipse
          rx="32"
          ry="23"
          fill="#284c3f"
          stroke={gold}
          strokeWidth="3"
          strokeDasharray="5 4"
        />
        {kind === 'sun' ? (
          <g fill="#e9b847" stroke="#6b632f" strokeWidth="1.7">
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <ellipse
                key={a}
                cx="0"
                cy="-11"
                rx="6"
                ry="10"
                transform={'rotate(' + a + ')'}
              />
            ))}
            <circle r="7" fill="#79613e" />
          </g>
        ) : (
          <g fill="#aa9cd9" stroke="#5d507d" strokeWidth="2">
            <path d="M-17 8q5 -7 7 -17 q7 -11 17 0 q2 10 10 17 q-7 6 -12 0 q-6 7 -12 0 q-6 5 -10 0Z" />
            <path
              d="M-1 -13 Q2 -24 13 -22"
              fill="none"
              stroke="#b7cba3"
              strokeWidth="4"
            />
          </g>
        )}
      </g>
      {reeds[kind].map((r, i) => (
        <g key={i} data-whisker-reed={i}>
          <rect
            data-whisker-surface=""
            x={r.x - 7}
            y={r.top - 7}
            width="14"
            height={r.bottom - r.top + 14}
            rx="7"
            fill="#b78e4c"
            stroke="#453f29"
            strokeWidth="2"
          />
          <path
            d={
              'M' +
              (r.x - 3) +
              ' ' +
              (r.top - 3) +
              ' V' +
              (r.bottom + 2) +
              ' M' +
              (r.x + 2) +
              ' ' +
              (r.top - 2) +
              ' V' +
              (r.bottom + 1)
            }
            stroke="#eacb85"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          {[0.17, 0.48, 0.82].map((v) => (
            <g
              key={v}
              transform={
                'translate(' +
                r.x +
                ' ' +
                (r.top + v * (r.bottom - r.top)) +
                ')'
              }
            >
              <path
                d="M-6 -3l12 3 -12 3"
                fill="none"
                stroke="#705336"
                strokeWidth="2.3"
              />
              <path d="M-5 -2l10 2" stroke="#cdc279" strokeWidth="1.1" />
            </g>
          ))}
          {journey.marks[i]
            ?.filter(
              (bucket) => (journey.seen[i]?.[bucket] ?? Infinity) <= frame,
            )
            .map((bucket) => (
              <polyline
                key={bucket}
                data-whisker-mark={i}
                data-bin={bucket}
                points={dots(
                  [0, 1.25, 2.5, 3.75, 5].map((off) =>
                    rim(r, bucket * 5 + off),
                  ),
                )}
                stroke="#fff386"
                strokeWidth={miniature ? 1.6 : 4.3}
                vectorEffect={miniature ? 'non-scaling-stroke' : undefined}
                strokeLinecap="round"
                fill="none"
              />
            ))}
        </g>
      ))}
      <g
        data-whisker-shrew=""
        data-x={f.x}
        data-y={f.y}
        data-heading={f.heading}
        data-sweep={f.sweep}
        transform={'translate(' + f.x + ' ' + f.y + ') rotate(' + angle + ')'}
      >
        <Token
          kind="shrew"
          x={16 - (230 * 68) / 240}
          y={(-118 * 68) / 240}
          size={68}
        />
        <Token kind={kind} x={-28} y={3} size={20} />
        <circle data-whisker-nose="" cx={body} cy="0" r="2" fill="#5b4840" />
      </g>
      {lines.map((b) => (
        <g
          key={b.side + ',' + b.index}
          data-whisker-line={b.side + ',' + b.index}
          data-length={b.length}
          data-hit={b.touch?.wall ?? ''}
          pointerEvents="none"
        >
          <polyline
            points={dots(b.points)}
            stroke="#483e31"
            strokeWidth="3.3"
            fill="none"
            strokeLinejoin="round"
          />
          <polyline
            data-whisker-fibre=""
            points={dots(b.points)}
            fill="none"
            stroke={b.touch ? '#fff39b' : '#f6ead0'}
            strokeWidth={b.touch ? 2.3 : 1.55}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {b.touch && (
            <circle
              data-whisker-contact={b.touch.wall}
              cx={b.touch.at.x}
              cy={b.touch.at.y}
              r="3"
              fill="#ffda59"
            />
          )}
        </g>
      ))}
      {active && journey.blocked && (
        <g
          data-whisker-bump=""
          pointerEvents="none"
          transform={'translate(' + f.x + ' ' + f.y + ') rotate(' + angle + ')'}
          fill="none"
          stroke="#ffe0a2"
          strokeWidth="3"
          strokeLinecap="round"
        >
          <path d="m18 -5 5 -5 m-5 15 5 5" />
        </g>
      )}
      {active &&
        Math.hypot(f.x - g.x, f.y - g.y) <= 34 &&
        journey.marks.some((v) => !v.length) &&
        (() => {
          const i = journey.marks.findIndex((v) => !v.length),
            r = reeds[kind][i];
          return r ? (
            <g
              data-whisker-missing={i}
              transform={'translate(' + r.x + ' ' + (r.top - 15) + ')'}
              fill="none"
              stroke="#ffe79b"
              strokeWidth="3"
              strokeLinecap="round"
            >
              <path d="M-18 -9 Q-5 -15 0 0 M-19 -4 Q-8 -8 0 0 M17 -8 Q7 -14 0 0" />
            </g>
          ) : null;
        })()}
      {cue && (
        <g
          data-whisker-cue=""
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        >
          <path
            d="M191 207 Q210 216 228 205 m-9 -4 10 4 -5 10"
            stroke="#3b4530"
            strokeWidth="9"
          />
          <path
            d="M191 207 Q210 216 228 205 m-9 -4 10 4 -5 10"
            stroke="#fff1a4"
            strokeWidth="4"
          />
        </g>
      )}
      {active && (
        <circle
          data-whisker-grip=""
          cx={f.x}
          cy={f.y}
          r="48"
          fill="transparent"
        />
      )}
    </g>
  );
}
