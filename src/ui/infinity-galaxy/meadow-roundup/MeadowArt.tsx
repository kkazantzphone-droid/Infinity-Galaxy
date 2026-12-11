import { animals } from './animal-paint';
import {
  gate,
  gap,
  hedge,
  screen,
  type Lamb,
  type Meadow,
  type P,
} from './flock';
const tones = ['#ca4d43', '#51849c', '#8c657e', '#b68e2e'];
function trail(l: Lamb, lane: 0 | 1) {
  return l.trail
    .map((p, i) => {
      const a = screen(p, lane);
      return (i ? 'L' : 'M') + a.x.toFixed(1) + ' ' + a.y.toFixed(1);
    })
    .join(' ');
}
function Rail({ from, to, lane }: { from: P; to: P; lane: 0 | 1 }) {
  const a = screen(from, lane),
    b = screen(to, lane),
    n = Math.max(2, Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 37));
  return (
    <g>
      <path
        d={'M' + a.x + ' ' + (a.y - 6) + 'L' + b.x + ' ' + (b.y - 6)}
        stroke="#75553a"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d={'M' + a.x + ' ' + (a.y - 8) + 'L' + b.x + ' ' + (b.y - 8)}
        stroke="#c79b61"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {Array.from({ length: n + 1 }, (_, i) => {
        const x = a.x + ((b.x - a.x) * i) / n,
          y = a.y + ((b.y - a.y) * i) / n;
        return (
          <g key={i}>
            <ellipse
              cx={x + 3}
              cy={y + 2}
              rx="8"
              ry="3"
              fill="#657941"
              opacity=".58"
            />
            <path
              d={'M' + (x - 3) + ' ' + (y + 1) + 'v-21l3-3 3 3v21Z'}
              fill="#b78a54"
              stroke="#705336"
              strokeWidth="1.5"
            />
            <path
              d={'M' + (x - 1) + ' ' + (y - 2) + 'v-16'}
              stroke="#ead09b"
              strokeWidth="1.3"
            />
          </g>
        );
      })}
    </g>
  );
}
function Sheep({ l, lane }: { l: Lamb; lane: 0 | 1 }) {
  const p = screen(l.p, lane);
  return (
    <g
      data-roundup-lamb={l.id}
      data-roundup-at={l.p.u.toFixed(3) + ',' + l.p.v.toFixed(3)}
      data-roundup-home={String(l.home)}
      transform={'translate(' + p.x + ' ' + p.y + ')'}
    >
      <ellipse cy="9" rx="17" ry="4.3" fill="#536939" opacity=".35" />
      <image
        href={l.dark ? animals.dark : animals.cream}
        x="-20"
        y="-24"
        width="40"
        height="34"
        transform={l.east ? '' : 'scale(-1 1)'}
      />
      <circle cx={l.east ? 7 : -7} cy="-9" r="2.1" fill={tones[l.id]} />
    </g>
  );
}
export function Pasture({ s }: { s: Meadow }) {
  const d = screen(s.dog, s.lane),
    mid = gate(s.lane),
    target = screen({ u: hedge + 19, v: mid }, s.lane);
  return (
    <>
      <g
        data-roundup-gate={s.lane}
        data-gate-limits={[mid - gap, mid + gap].join(',')}
      >
        <Rail
          lane={s.lane}
          from={{ u: hedge, v: -133 }}
          to={{ u: hedge, v: mid - gap }}
        />
        <Rail
          lane={s.lane}
          from={{ u: hedge, v: mid + gap }}
          to={{ u: hedge, v: 135 }}
        />
        <g transform={'translate(' + target.x + ' ' + target.y + ')'}>
          <path
            d="M-17 1q-3 16 17 18 20-2 17-18Z"
            fill="#c59b63"
            stroke="#805842"
            strokeWidth="2"
          />
          <ellipse
            rx="17"
            ry="5"
            fill="#899a50"
            stroke="#88603c"
            strokeWidth="2"
          />
          {[0, 1, 2].map((n) => (
            <g
              key={n}
              transform={
                'translate(' + (n - 1) * 9 + ' ' + (-2 - (n % 2) * 2) + ')'
              }
            >
              <circle r="5" fill={s.lane === 0 ? '#daca78' : '#be6451'} />
              <path
                d="M0-4q0-5 5-6"
                fill="none"
                stroke="#567b46"
                strokeWidth="2"
              />
            </g>
          ))}
        </g>
      </g>
      {s.sheep.map((l) => (
        <path
          key={l.id}
          data-roundup-trail={l.id}
          d={trail(l, s.lane)}
          fill="none"
          stroke="#695a32"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="1 9"
          opacity=".5"
        />
      ))}
      {[...s.sheep]
        .sort((a, b) => screen(a.p, s.lane).y - screen(b.p, s.lane).y)
        .map((l) => (
          <Sheep key={l.id} l={l} lane={s.lane} />
        ))}
      <g data-roundup-dog="" transform={'translate(' + d.x + ' ' + d.y + ')'}>
        <ellipse cy="11" rx="23" ry="5" fill="#56643a" opacity=".4" />
        <image
          href={animals.bram}
          x="-28"
          y="-34"
          width="57"
          height="50"
          transform={s.dog.u > hedge - 15 && s.lane === 0 ? 'scale(-1 1)' : ''}
        />
        <rect x="-32" y="-37" width="65" height="58" fill="transparent" />
      </g>
    </>
  );
}
export function Evening({ s }: { s: Meadow }) {
  return (
    <>
      {s.visits.map((flock, i) => {
        const lane = i === 0 ? 0 : 1,
          x = i === 0 ? 146 : 449,
          y = 225;
        const tracks = flock.flatMap((lamb) =>
          lamb.trail.map((p) => screen(p, lane)),
        );
        const xs = tracks.map((p) => p.x),
          ys = tracks.map((p) => p.y);
        const left = Math.min(...xs),
          right = Math.max(...xs);
        const top = Math.min(...ys),
          bottom = Math.max(...ys);
        const scale = Math.min(
          196 / Math.max(1, right - left),
          85 / Math.max(1, bottom - top),
        );
        const middleX = (right + left) / 2,
          middleY = (top + bottom) / 2;
        const selected = s.chosen === i;
        return (
          <g
            key={i}
            data-roundup-paddock={i}
            data-roundup-selected={String(s.chosen === i)}
          >
            {s.chosen === i && (
              <ellipse
                cx={x}
                cy={y + 3}
                rx="124"
                ry="69"
                fill="#ffdd8d"
                opacity=".28"
              />
            )}
            {flock.map((l) => {
              const points = l.trail
                .map((p, n) => {
                  const q = screen(p, lane);
                  return (
                    (n ? 'L' : 'M') +
                    (x + scale * (q.x - middleX)).toFixed(1) +
                    ' ' +
                    (y - 22 + scale * (q.y - middleY)).toFixed(1)
                  );
                })
                .join(' ');
              return (
                <g key={l.id}>
                  <path
                    d={points}
                    fill="none"
                    stroke="#ffedbf"
                    strokeWidth={selected ? 8 : 6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={selected ? 0.96 : 0.68}
                  />
                  <path
                    data-roundup-supper-trail={l.id}
                    data-roundup-source-path={trail(l, lane)}
                    d={points}
                    fill="none"
                    stroke={tones[l.id]}
                    opacity={selected ? 1 : 0.86}
                    strokeWidth={selected ? 4.8 : 3.8}
                    strokeLinecap="round"
                    strokeDasharray="2.1 7"
                  />
                </g>
              );
            })}
            {flock.map((l, n) => (
              <image
                key={l.id}
                data-roundup-guest={l.id}
                href={l.dark ? animals.dark : animals.cream}
                x={x - 76 + n * 31}
                y={y + 18 + (n % 2) * 7}
                width="45"
                height="39"
              />
            ))}
            <rect
              x={x - 130}
              y={y - 90}
              width="258"
              height="175"
              fill="transparent"
            />
          </g>
        );
      })}
    </>
  );
}
