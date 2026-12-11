import cup from './cup.webp';
import { toys } from './toys';
import {
  pointOf,
  slots,
  tableau,
  toyTrail,
  type Cup,
  type Pair,
  type Picnic,
  type Spot,
} from './picnic';
export type Piece =
  | { kind: 'cup'; slot: Cup }
  | { kind: 'toy' }
  | { kind: 'ribbon'; pair: Pair }
  | { kind: 'review' }
  | { kind: 'tray'; tray: Pair };
const charm = ['#a44034', '#3b6b42', '#74528b'];
export function CupArt({
  id,
  x,
  y,
  lifted = 0,
  size = 1,
}: {
  id: Cup;
  x: number;
  y: number;
  lifted?: number;
  size?: number;
}) {
  return (
    <g
      transform={
        'translate(' + x + ' ' + (y - lifted) + ') scale(' + size + ')'
      }
    >
      <image href={cup} x="-69" y="-102" width="138" height="102" />
      {id === 0 ? (
        <circle
          cx="-11"
          cy="-42"
          r="6"
          fill={charm[id]}
          stroke="#fff1d2"
          strokeWidth="2"
        />
      ) : id === 1 ? (
        <path
          d="M-19-39q4-18 17-11-3 15-17 11Z"
          fill={charm[id]}
          stroke="#fff1d2"
          strokeWidth="2"
        />
      ) : (
        <path
          d="m-11-51 8 10-8 9-8-9Z"
          fill={charm[id]}
          stroke="#fff1d2"
          strokeWidth="2"
        />
      )}
    </g>
  );
}
function Ribbon({
  x,
  y,
  length,
  progress,
  colour,
  kind,
}: {
  x: number;
  y: number;
  length: number;
  progress: number;
  colour: string;
  kind: Record<string, string>;
}) {
  const pos = x + length * progress;
  return (
    <g {...kind}>
      <rect
        x={x - 27}
        y={y - 30}
        width={length + 54}
        height="60"
        rx="18"
        fill="transparent"
      />
      <path
        d={'M' + x + ' ' + y + 'h' + length}
        fill="none"
        stroke="#67472f"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d={'M' + x + ' ' + y + 'h' + length}
        fill="none"
        stroke={colour}
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d={'M' + (x + 10) + ' ' + (y - 1) + 'h' + (length - 21)}
        fill="none"
        stroke="#fff1ca"
        strokeWidth="2"
        strokeDasharray="4 8"
      />
      <path
        d={'m' + (x + length - 11) + ' ' + (y - 7) + ' 12 7-12 7'}
        fill="none"
        stroke="#68442d"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <g transform={'translate(' + pos + ' ' + y + ')'}>
        <path
          d="M-2-2q-31-31-29-8 5 19 29 11M2-2q30-30 30-7-6 17-30 11"
          fill={colour}
          stroke="#6b4d38"
          strokeWidth="3"
        />
        <path
          d="m-4 3-11 20 9-4 4 5 5-18 11 15 3-6 7 3L6 2Z"
          fill={colour}
          stroke="#70513e"
          strokeWidth="2"
        />
        <circle r="6" fill="#ffd47a" stroke="#795535" strokeWidth="2" />
      </g>
    </g>
  );
}
export function Table({ s, toyAt }: { s: Picnic; toyAt: Spot | null }) {
  const frame = tableau(s);
  const stack = slots
    .map((slot) => ({
      slot,
      id: frame.order[slot],
      at: pointOf(slot, frame.pair, frame.t),
    }))
    .sort((a, b) => a.at.y - b.at.y);
  const hide = s.phase === 'hide',
    review = s.phase === 'review';
  return (
    <>
      {stack.map(({ id, at }) => (
        <ellipse
          key={id}
          cx={at.x - 4}
          cy={at.y + 1}
          rx="55"
          ry="10"
          fill="#684523"
          opacity=".24"
        />
      ))}
      {stack.map(({ slot, id, at }) => {
        const revealed =
          (s.phase === 'found' || s.phase === 'guess') && s.shown === id;
        const peeking = review && s.review < 0.08 && id === s.carrier;
        return (
          <g
            key={id}
            data-peek-cup={slot}
            data-peek-identity={id}
            data-peek-location={at.x.toFixed(2) + ',' + at.y.toFixed(2)}
          >
            {((revealed && s.carrier === id) || peeking) && (
              <image
                data-peek-found-toy=""
                href={toys[s.round]}
                x={at.x - 32}
                y={at.y - 39}
                width="64"
                height="44"
              />
            )}
            {revealed && s.carrier !== id && (
              <g
                data-peek-crumb=""
                fill="#c08238"
                stroke="#91572d"
                strokeWidth="2"
              >
                <path
                  d={'m' + (at.x - 8) + ' ' + (at.y - 4) + ' 3-6 6 1 4 4-6 3Z'}
                />
                <circle cx={at.x + 9} cy={at.y - 3} r="3.3" />
              </g>
            )}
            <CupArt
              id={id}
              x={at.x}
              y={at.y}
              lifted={
                revealed
                  ? 58
                  : peeking
                    ? 48 * (1 - s.review / 0.08)
                    : hide
                      ? 12
                      : 0
              }
            />
            <rect
              x={at.x - 75}
              y={at.y - (revealed ? 155 : 118)}
              width="150"
              height={revealed ? 165 : 130}
              fill="transparent"
            />
          </g>
        );
      })}
      {hide && (
        <>
          {!toyAt && (
            <path
              d="M286 304Q224 283 143 241m3 13-7-15 17 2"
              fill="none"
              stroke="#754122"
              strokeWidth="4"
              strokeDasharray="4 7"
              strokeLinecap="round"
              pointerEvents="none"
            />
          )}
          <g
            data-peek-toy=""
            transform={
              'translate(' + (toyAt?.x ?? 300) + ' ' + (toyAt?.y ?? 303) + ')'
            }
          >
            <ellipse rx="39" ry="7" cy="15" opacity=".22" fill="#6c4a31" />
            <image
              href={toys[s.round]}
              x="-40"
              y="-34"
              width="80"
              height="58"
            />
            <rect x="-47" y="-43" width="94" height="84" fill="transparent" />
          </g>
        </>
      )}
      {s.phase === 'swap' &&
        ([0, 1] as const).map((pair) => (
          <Ribbon
            key={pair}
            kind={{ 'data-peek-ribbon': String(pair) }}
            x={pair === 0 ? 68 : 356}
            y={310}
            length={166}
            progress={s.pair === pair ? s.progress : 0}
            colour={pair === 0 ? '#d97663' : '#7ba786'}
          />
        ))}
      {review && (
        <Ribbon
          kind={{ 'data-peek-review': '' }}
          x={85}
          y={310}
          length={430}
          progress={s.review}
          colour="#c896bf"
        />
      )}
    </>
  );
}
export function Tea({ s, time }: { s: Picnic; time: number }) {
  return (
    <>
      {s.guests.map((v, i) => {
        const trail = toyTrail(v),
          x = i === 0 ? 158 : 448,
          y = 225;
        const into = (p: Spot) => ({
          x: x - 91 + ((p.x - 112) / 376) * 182,
          y: y + (p.y - 221) * 0.56,
        });
        const marks = trail.map(into),
          selected = i === s.chosen;
        const at = marks[Math.round((selected ? time : 1) * 32)] ?? { x, y };
        const path = marks
          .map(
            (p, n) => (n ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1),
          )
          .join(' ');
        return (
          <g
            key={v.round}
            data-peek-tray={i}
            data-peek-track={trail
              .map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1))
              .join(' ')}
            data-peek-guest-cup={v.cup}
          >
            {selected && (
              <ellipse
                cx={x}
                cy={y + 4}
                rx="116"
                ry="50"
                fill="#fff1a8"
                opacity=".34"
              />
            )}
            {slots.map((slot) => (
              <circle
                key={slot}
                cx={x - 91 + 91 * slot}
                cy={y}
                r="5"
                fill="#d2a062"
                stroke="#9e7034"
                strokeWidth="2"
              />
            ))}
            <path
              d={path}
              fill="none"
              stroke="#fff8d4"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d={path}
              fill="none"
              stroke={i === 0 ? '#985145' : '#96691a'}
              strokeWidth="5"
              strokeDasharray="2 7"
              strokeLinecap="round"
            />
            <CupArt
              id={v.cup}
              x={at.x + 9}
              y={at.y - 3}
              lifted={10}
              size={0.4}
            />
            <image
              href={toys[v.round]}
              x={at.x - 21}
              y={at.y - 11}
              width="42"
              height="36"
            />
            <rect
              x={x - 132}
              y={y - 67}
              width="264"
              height="136"
              fill="transparent"
            />
          </g>
        );
      })}
    </>
  );
}
