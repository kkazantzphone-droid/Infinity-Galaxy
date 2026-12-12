import { useId } from 'react';
import { aimAt, distance, frogs, pools, type Pool, type Pond } from './water';
import atlas from './pads.webp';
function Flowers({ pool }: { pool: Pool }) {
  if (pool === 'bells')
    return (
      <g stroke="#45685d" strokeWidth="2.4" strokeLinecap="round">
        <path d="M-14 8Q0 3 2 -12Q-5 -14 -7 -6M2 -12q7 -4 12 0" fill="none" />
        {[-7, 12].map((x, i) => (
          <g key={x} transform={'translate(' + x + ' ' + (-5 - i * 7) + ')'}>
            <path
              d="M-4 0q1 -6 6 -4q5 1 4 5l3 5q-7 4 -15 -1Z"
              fill="#9ea8f2"
              stroke="#514e84"
              strokeWidth="1.6"
            />
            <path d="m-2 6 0 2m4 -2v3" stroke="#efd28c" strokeWidth="2.4" />
          </g>
        ))}
      </g>
    );
  return (
    <g stroke="#6b513d" strokeLinejoin="round" strokeWidth="2">
      <path d="M-13 7Q-5 -15 13 -13" stroke="#657154" fill="none" />
      <path d="M1 -10h11l3 6-4 10H3L-2 -4Z" fill="#f3c271" />
      <path d="M2 -11q0 -9 8 -4l1 4M3 8h7" fill="none" />
      <ellipse cx="6" cy="-1" rx="3" ry="5" fill="#fff3a7" stroke="none" />
    </g>
  );
}
export function Acorn() {
  return (
    <g transform="rotate(19)" stroke="#624633" strokeLinejoin="round">
      <path
        d="M-9 -4q-3 13 9 18Q12 10 10 -4Z"
        fill="#c69352"
        strokeWidth="2.4"
      />
      <path
        d="M-12 -4q1 -10 12 -10q11 0 13 10q-11 6 -25 0Z"
        fill="#805c3f"
        strokeWidth="2.4"
      />
      <path
        d="M0 -13q-2 -6 1 -9"
        fill="none"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="m-6 -9 4 3 4 -4 4 3"
        fill="none"
        stroke="#d3a66e"
        strokeWidth="2"
      />
    </g>
  );
}
export function PondArt({ s, chorus }: { s: Pond; chorus: number }) {
  const clip = useId(),
    end = s.phase === 'concert',
    moving = s.phase === 'wave',
    pulse = s.pulse;
  const recovering =
    s.phase === 'aim' && s.wider && pulse && distance(s.aim, pulse.origin) < 1;
  const span = distance(s.pads.teal, s.pads.gold);
  const behind = aimAt({
    x: s.pads.teal.x + ((s.pads.teal.x - s.pads.gold.x) * 44) / span,
    y: s.pads.teal.y + ((s.pads.teal.y - s.pads.gold.y) * 44) / span,
  });
  const guide = `M${s.aim.x} ${s.aim.y - 19} Q${(s.aim.x + behind.x) / 2} ${Math.min(behind.y, s.aim.y) - 45} ${behind.x} ${behind.y}`;
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <path d="M117 102Q164 77 259 84Q383 67 514 85Q554 90 560 107Q578 180 558 280Q557 317 526 329Q417 355 321 340Q201 351 130 323Q111 294 113 242Q105 150 117 102Z" />
        </clipPath>
      </defs>
      {(Object.keys(pools) as Pool[])
        .filter((k) => !end || k === s.pool)
        .map((k) => {
          const c = pools[k],
            lit = s.pool === k;
          return (
            <g
              key={k}
              data-ripple-spot={k}
              transform={'translate(' + c.x + ' ' + c.y + ')'}
            >
              <ellipse
                rx="100"
                ry="42"
                fill={k === 'bells' ? '#8198cb' : '#dfad62'}
                fillOpacity={lit ? 0.18 : 0.08}
                stroke={k === 'bells' ? '#d1d6f4' : '#f3db9a'}
                strokeWidth={lit ? 2.9 : 1.75}
                strokeDasharray={lit ? '2 4' : '2 7'}
              />
              <g transform="translate(-79 -22) scale(1.2)">
                <Flowers pool={k} />
              </g>
              <g transform="translate(82 18)">
                <Flowers pool={k} />
              </g>
            </g>
          );
        })}
      <g clipPath={'url(#' + clip + ')'} fill="none">
        {pulse && (
          <g
            data-ripple-last=""
            transform={
              'translate(' + pulse.origin.x + ' ' + pulse.origin.y + ')'
            }
          >
            <ellipse
              rx="10"
              ry="4"
              stroke="#c6eadc"
              opacity=".8"
              strokeWidth="2"
            />
            <circle r="2" fill="#b59056" />
          </g>
        )}
        {pulse &&
          frogs.map((id) => (
            <line
              key={id}
              data-ripple-trace={id}
              x1={pulse.from[id].x}
              y1={pulse.from[id].y}
              x2={s.pads[id].x}
              y2={s.pads[id].y}
              stroke={id === 'teal' ? '#a2eddd' : '#f5d992'}
              strokeWidth={end ? 2.5 : 2}
              strokeDasharray="3 4"
              opacity=".94"
            />
          ))}
        {moving && pulse && (
          <g>
            <circle
              data-ripple-wave=""
              cx={pulse.origin.x}
              cy={pulse.origin.y}
              r={s.radius}
              stroke="#2b6976"
              strokeWidth="6"
            />
            <circle
              cx={pulse.origin.x}
              cy={pulse.origin.y}
              r={s.radius}
              stroke="#e0fcf8"
              strokeWidth="3.1"
            />
            {s.radius > 10 && (
              <circle
                cx={pulse.origin.x}
                cy={pulse.origin.y}
                r={s.radius - 9}
                stroke="#bce9e7"
                opacity=".56"
                strokeWidth="1.8"
              />
            )}
          </g>
        )}
      </g>
      {frogs.map((id, i) => {
        const p = s.pads[id],
          hit =
            moving &&
            pulse &&
            s.radius >= distance(pulse.from[id], pulse.origin) &&
            s.radius <= distance(pulse.from[id], pulse.origin) + 40 &&
            distance(p, pulse.from[id]) > 0.3;
        return (
          <g
            key={id}
            data-ripple-pad={id}
            transform={'translate(' + p.x + ' ' + p.y + ')'}
          >
            <ellipse rx="27" ry="7" cy="5" fill="#264b52" opacity=".32" />
            {hit && (
              <ellipse
                data-ripple-contact={id}
                rx="32"
                ry="10"
                stroke="#fff0b2"
                strokeWidth="2.7"
                fill="none"
              />
            )}
            <svg
              data-ripple-frog={id}
              x="-35"
              y="-51"
              width="70"
              height="70"
              viewBox={i * 280 + ' 0 280 280'}
              overflow="hidden"
            >
              <image href={atlas} width="560" height="280" />
            </svg>
            {end && (
              <g
                data-ripple-song={id}
                transform={
                  'translate(' +
                  (i === 0 ? -18 : 18) +
                  ' ' +
                  (-46 - ((chorus + i) % 3) * 4) +
                  ')'
                }
                stroke="#314458"
                strokeLinejoin="round"
                strokeWidth="1.4"
                fill={i === 0 ? '#abf0de' : '#ffdf99'}
              >
                <path d="M0 5V-10l11 -2v13a4 3 0 1 1-3 -3v-7l-6 2v12a4 3 0 1 1-2 -3Z" />
              </g>
            )}
          </g>
        );
      })}
      {recovering && (
        <g
          data-ripple-cue="counter"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={guide} stroke="#243f4b" strokeWidth="5.6" opacity=".8" />
          <path
            d={guide}
            stroke="#ffe8ab"
            strokeWidth="2.8"
            strokeDasharray="3 7"
          />
          <ellipse
            cx={behind.x}
            cy={behind.y}
            rx="13"
            ry="7"
            stroke="#ffe4a0"
            strokeWidth="2.6"
          />
        </g>
      )}
      {s.phase === 'aim' && (
        <g
          data-ripple-aim=""
          transform={'translate(' + s.aim.x + ' ' + s.aim.y + ')'}
        >
          <ellipse
            rx="12"
            ry="5"
            fill="#173f53"
            fillOpacity=".42"
            stroke="#ffeab0"
            strokeWidth="2"
          />
          <g transform="translate(0 -20) scale(.96)">
            <Acorn />
          </g>
          {!s.used && (
            <g
              data-ripple-cue="drop"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d="M20 -30v22l-5 -6m5 6 5-6"
                stroke="#50483e"
                strokeWidth="6.6"
              />
              <path
                d="M20 -30v22l-5 -6m5 6 5-6"
                stroke="#ffdfa1"
                strokeWidth="3.6"
              />
            </g>
          )}
        </g>
      )}
    </>
  );
}
