import type { State, Shape, Point, Repair } from './tube';
import { centre, waterline, radius, point, jets, riders } from './tube';
import cloth from './cloth.webp';
import mira from './mira.webp';
import rabbit from './rabbit.webp';
import hedgehog from './hedgehog.webp';
const clothCentre = { x: 123, y: 217 },
  pumpCentre = { x: 120, y: 178 };
export function Patch({ shape }: { shape: Shape }) {
  return shape === 'leaf' ? (
    <g stroke="#344b38" strokeWidth="2">
      <path d="M-14 3Q-9-13 12-9Q14 9-7 12Z" fill="#9fc476" />
      <path d="M-8 7 8-5m-8 6 1-5" fill="none" />
    </g>
  ) : (
    <g stroke="#754234" strokeWidth="1.5">
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse
          key={a}
          rx="5.8"
          ry="7"
          cy="-6"
          fill="#e58d6b"
          transform={'rotate(' + a + ')'}
        />
      ))}
      <circle r="4.3" fill="#f3cb5c" />
    </g>
  );
}
function SealMark({
  at,
  shape,
  rotation,
  r,
  origin = centre,
  small = false,
}: {
  at: number;
  shape: Shape;
  rotation: number;
  r: number;
  origin?: Point;
  small?: boolean;
}) {
  const p = point(at + rotation, r, origin);
  return (
    <g
      data-patch-seal=""
      data-at={at}
      data-shape={shape}
      transform={`translate(${p.x} ${p.y}) rotate(${at + rotation + 90}) scale(${small ? 0.44 : 0.82})`}
      pointerEvents="none"
    >
      <Patch shape={shape} />
    </g>
  );
}
const angles = Array.from({ length: 24 }, (_, i) => i * 15);
export function TubeArt({
  s,
  push,
  held,
}: {
  s: State;
  push: number;
  held: { name: string; p: Point } | null;
}) {
  const r = radius(s.pressure),
    bath = s.stage === 'bath',
    bubbles = jets(s.who, s.patches, s.rotation, s.pressure),
    mark = s.mark === null ? null : point(s.mark + s.rotation, r);
  const valve = point(s.rotation, r - 10);
  return (
    <>
      <image
        href={mira}
        x="486"
        y="46"
        width="124"
        height="156"
        pointerEvents="none"
      />
      {bath && (
        <g pointerEvents="none">
          <path
            d="M167 200Q304 177 444 200L427 296Q306 333 186 297Z"
            fill="#7faeae"
            stroke="#394e4c"
            strokeWidth="4"
          />
          <path
            d="M168 203Q304 189 443 203L432 270Q313 300 180 272Z"
            fill="#93d2d3"
          />
          <path
            d="M167 202Q305 181 443 202"
            fill="none"
            stroke="#e1e6ce"
            strokeWidth="6"
          />
        </g>
      )}
      <g data-patch-ring="">
        <circle
          cx={centre.x}
          cy={centre.y}
          r={r}
          fill="none"
          stroke="#373942"
          strokeWidth="22"
        />
        <circle
          cx={centre.x}
          cy={centre.y}
          r={r + 4}
          fill="none"
          stroke="#686877"
          strokeWidth="3.7"
        />
        <circle
          cx={centre.x}
          cy={centre.y}
          r={r - 7}
          fill="none"
          stroke="#494b56"
          strokeWidth="2"
        />
        {angles
          .filter((_, i) => i % 2 === 0)
          .map((a) => {
            const p = point(a + s.rotation, r);
            return (
              <path
                key={a}
                d="M-2.8-4 3 4"
                transform={`translate(${p.x} ${p.y}) rotate(${a + s.rotation})`}
                stroke="#797980"
                strokeWidth="2"
              />
            );
          })}
        <g transform={`translate(${valve.x} ${valve.y}) rotate(${s.rotation})`}>
          <path d="M1 0h-18" stroke="#a99b73" strokeWidth="6" />
          <path d="M-13 0h-7" stroke="#f6c26c" strokeWidth="8" />
        </g>
        {s.patches.map((p, i) => (
          <SealMark key={i} {...p} rotation={s.rotation} r={r} />
        ))}
        <circle
          cx={centre.x}
          cy={centre.y}
          r={r}
          strokeWidth="44"
          vectorEffect="non-scaling-stroke"
          stroke="transparent"
          fill="none"
        />
      </g>
      {bath && (
        <g pointerEvents="none">
          <path
            d={`M170 ${waterline} Q200 206 222 210t54 0t54 0t54 0t56 0l-10 67q-124 33-248-2Z`}
            fill="#56aaba"
            opacity=".37"
          />
          <path
            d="M169 211q25-6 52 0t54 0t54 0t54 0t58-1"
            fill="none"
            stroke="#d6f1db"
            strokeWidth="3"
          />
          <path
            d="M186 294q114 33 241 0l-5 10q-114 29-232-1Z"
            fill="#4e8d92"
            stroke="#4b6a65"
            strokeWidth="3"
          />
        </g>
      )}
      {mark && (
        <g
          data-patch-chalk=""
          transform={`translate(${mark.x} ${mark.y})`}
          pointerEvents="none"
        >
          <circle r="17" fill="none" stroke="#493b47" strokeWidth="5" />
          <circle
            r="17"
            fill="none"
            stroke="#ffe6aa"
            strokeWidth="3"
            strokeDasharray="16 3"
          />
          <path d="m-4-4 8 8m-8 0 8-8" stroke="#fff1d2" strokeWidth="2" />
        </g>
      )}
      {bath &&
        bubbles.map(({ at, source }) => (
          <g
            key={at}
            data-patch-jet=""
            data-at={at}
            data-source-x={source.x}
            data-source-y={source.y}
          >
            {Array.from({ length: s.pressure > 54 ? 5 : 3 }, (_, i) => {
              const f = (i + 1) / (s.pressure > 54 ? 6 : 4),
                y = source.y - (source.y - waterline + 6) * f;
              return (
                <circle
                  key={i}
                  cx={source.x + Math.sin(i * 2.7) * 3.2}
                  cy={y}
                  r={2.2 + i * 0.55}
                  fill="#e2f5ee"
                  fillOpacity=".76"
                  stroke="#3b7c8c"
                  strokeWidth="1.6"
                />
              );
            })}
            <circle
              cx={source.x}
              cy={source.y}
              r="5.5"
              fill="none"
              stroke="#fff2b0"
              strokeWidth="2"
            />
            <path
              d={`M${source.x} ${source.y + 3}V${waterline - 8}`}
              stroke="transparent"
              strokeWidth="44"
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
            />
          </g>
        ))}
      {bath && (
        <>
          <g
            data-patch-pump=""
            transform={`translate(${pumpCentre.x} ${pumpCentre.y})`}
          >
            <path
              d="M10 58q15 22 37 19t35-32"
              fill="none"
              stroke="#574836"
              strokeWidth="5"
            />
            <path
              d="M-17 73h37l4 8h-45Z"
              fill="#b79451"
              stroke="#5d4834"
              strokeWidth="3"
            />
            <rect
              x="-12"
              y="6"
              width="25"
              height="68"
              rx="7"
              fill="#7ca492"
              stroke="#4b594b"
              strokeWidth="3"
            />
            <path
              d={`M1 ${-31 + push}v${40 - push}`}
              stroke="#81786c"
              strokeWidth="7"
            />
            <g transform={`translate(0 ${push})`}>
              <rect
                x="-27"
                y="-39"
                width="54"
                height="14"
                rx="7"
                fill="#c59a66"
                stroke="#60492e"
                strokeWidth="3"
              />
              <path
                d="M5-51v-17m-6 10 6 8 6-8"
                fill="none"
                stroke="#ffe293"
                strokeWidth="4"
              />
            </g>
            <rect
              x="-40"
              y="-53"
              width="80"
              height="136"
              rx="20"
              fill="transparent"
            />
          </g>
          {s.testing && (
            <g data-patch-inspection="" pointerEvents="none">
              {angles.map((a, i) => {
                const p = point(a + s.rotation, r - 20);
                return (
                  <circle
                    key={a}
                    cx={p.x}
                    cy={p.y}
                    r={3.5}
                    fill={s.mask & (1 << i) ? '#a6e2a8' : '#8c897b'}
                    stroke="#464d44"
                    strokeWidth="1.3"
                  />
                );
              })}
            </g>
          )}
        </>
      )}
      {!bath && s.stage === 'bench' && (
        <>
          <g
            data-patch-cloth=""
            transform={`translate(${held?.name === 'cloth' ? held.p.x : clothCentre.x} ${held?.name === 'cloth' ? held.p.y : clothCentre.y})`}
          >
            <image href={cloth} x="-43" y="-34" width="86" height="68" />
            <rect x="-46" y="-43" width="92" height="86" fill="transparent" />
          </g>
          {(['leaf', 'flower'] as const).map((shape, i) => {
            const p =
              held?.name === shape ? held.p : { x: 475, y: 204 + i * 75 };
            return (
              <g
                key={shape}
                data-patch-pick={shape}
                transform={`translate(${p.x} ${p.y})`}
              >
                <circle
                  r="25"
                  fill="#f2dfa5"
                  stroke={shape === s.shape ? '#ffe87e' : '#8c7956'}
                  strokeWidth={shape === s.shape ? 5 : 2}
                />
                <g transform="scale(1.35)">
                  <Patch shape={shape} />
                </g>
                <circle r="38" fill="transparent" />
              </g>
            );
          })}
          {!s.dry &&
            [29, 106, 237, 304].map((a) => {
              const p = point(a, r + 3);
              return (
                <path
                  key={a}
                  transform={`translate(${p.x} ${p.y})`}
                  d="M0-6q-8 8-4 12t8 0Q7 3 0-6"
                  fill="#9dd8df"
                  stroke="#447f89"
                  strokeWidth="1.6"
                  pointerEvents="none"
                />
              );
            })}
          {s.note === 'slipped' && (
            <g
              data-patch-slip=""
              transform="translate(337 282) rotate(25)"
              pointerEvents="none"
            >
              <path
                d="m-10-25 6 12m6-20 1 11"
                stroke="#d6e7ea"
                strokeWidth="3"
              />
              <Patch shape={s.shape} />
            </g>
          )}
        </>
      )}
    </>
  );
}
function Wheel({
  x,
  y,
  spin,
  repair,
}: {
  x: number;
  y: number;
  spin: number;
  repair?: Repair;
}) {
  const origin = { x: 0, y: 0 };
  return (
    <g transform={`translate(${x} ${y}) rotate(${spin})`}>
      <circle r="31" fill="#faeac180" stroke="#353942" strokeWidth="6" />
      <circle r="26" fill="none" stroke="#bca87c" strokeWidth="2" />
      {[0, 45, 90, 135].map((a) => (
        <path
          key={a}
          d="M-26 0h52"
          transform={`rotate(${a})`}
          stroke="#796e60"
          strokeWidth="1.6"
        />
      ))}
      {repair?.patches.map((p, i) => (
        <SealMark key={i} {...p} rotation={0} r={31} origin={origin} small />
      ))}
    </g>
  );
}
export function Picnic({ s }: { s: State }) {
  return (
    <>
      {riders.map((who, i) => {
        const repair = s.kept[who];
        if (!repair) return null;
        const t = s.positions[who],
          dx = 125 * t,
          spin = (dx * 180) / (Math.PI * 31);
        return (
          <g
            key={who}
            data-patch-keepsake={who}
            data-riding={s.riding === who}
            data-travel={t}
            transform={`translate(${60 + i * 170 + dx} ${i ? 118 : 204}) scale(${i ? 0.79 : 0.93})`}
          >
            <Wheel x={41} y={65} spin={spin} repair={repair} />
            <Wheel x={151} y={65} spin={spin} />
            <g
              stroke={i ? '#405b53' : '#8e5140'}
              strokeWidth="5"
              strokeLinejoin="round"
              strokeLinecap="round"
              fill="none"
            >
              <path d="M41 65 72 26 94 65ZM72 26l57 4-35 35m57 0-24-54 15-3M72 26l-5-12h-9" />
            </g>
            <path
              d="M53 15h25"
              stroke="#503f36"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <image
              href={i ? hedgehog : rabbit}
              x="39"
              y="-81"
              width="99"
              height="134"
              preserveAspectRatio="xMidYMax meet"
            />
            <circle cx="94" cy="65" r="6" fill="#887456" />
            <rect x="7" y="-79" width="179" height="181" fill="transparent" />
          </g>
        );
      })}
    </>
  );
}
