import type { ReactNode } from 'react';
import {
  bank,
  boatX,
  bow,
  cargoY,
  clamp,
  ends,
  loadOf,
  post,
  shelfY,
  winding,
  type Point,
  type Trip,
} from './rig';
import art from './craft.webp';
import canal from './canal.webp';
import evening from './evening.webp';
type Bit = 'boat' | 'gold' | 'pink' | 'handle';
const cells: Record<Bit, [number, number]> = {
  boat: [0, 0],
  gold: [320, 0],
  pink: [0, 320],
  handle: [320, 320],
};
function Sprite({
  bit,
  p,
  fix,
  size,
}: {
  bit: Bit;
  p: Point;
  fix: Point;
  size: number;
}) {
  const [cx, cy] = cells[bit],
    s = size / 320;
  return (
    <svg
      data-sigrid-sprite={bit}
      x={p.x - fix.x * s}
      y={p.y - fix.y * s}
      width={size}
      height={size}
      viewBox={`${cx} ${cy} 320 320`}
      overflow="hidden"
    >
      <image href={art} width="640" height="640" />
    </svg>
  );
}
function Cord({ d, tag }: { d: string; tag?: string }) {
  return (
    <g data-sigrid-cord={tag} pointerEvents="none">
      <path
        d={d}
        fill="none"
        stroke="#542e2b"
        strokeWidth="6.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        fill="none"
        stroke="#bd5348"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        data-sigrid-rope={tag}
        d={d}
        fill="none"
        stroke="#ffc28b"
        strokeWidth="1.2"
        strokeDasharray="2.1 3.8"
        strokeLinecap="round"
      />
    </g>
  );
}
const pt = (p: Point) => p.x + ' ' + p.y;
function Arrow({
  path,
  end,
  angle,
}: {
  path: string;
  end: Point;
  angle: number;
}) {
  const head = 'M-11 -5 0 0-11 5';
  return (
    <g data-sigrid-arrow="" pointerEvents="none">
      {['#624837', '#ffe8a0'].map((col, i) => (
        <g
          key={col}
          stroke={col}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={i ? 3 : 6.5}
          fill="none"
        >
          <path d={path} />
          <path
            d={head}
            transform={`translate(${end.x} ${end.y}) rotate(${angle})`}
          />
        </g>
      ))}
    </g>
  );
}
export function Token({
  round,
  p,
  size,
}: {
  round: number;
  p: Point;
  size: number;
}) {
  return (
    <Sprite
      bit={round ? 'pink' : 'gold'}
      p={p}
      fix={round ? { x: 162, y: 295 } : { x: 155, y: 292 }}
      size={size}
    />
  );
}
function Post() {
  return (
    <g
      data-sigrid-post=""
      data-cx={post.x}
      data-cy={post.y}
      data-radius={post.r}
      data-projection={post.k}
    >
      <ellipse cx="176" cy="296" rx="43" ry="12" fill="#573d33" opacity=".32" />
      <path
        d="M140 216A28 16 0 0 1 196 216V277A28 17 0 0 1 140 277Z"
        fill="url(#sigrid-wood)"
        stroke="#745130"
        strokeWidth="2.5"
      />
      {[144, 149, 155, 177, 183, 191].map((x, i) => (
        <path
          key={x}
          d={`M${x} 223 q${i % 2 ? 1.5 : -1.6} 24 0 52`}
          stroke="#9e713f"
          fill="none"
          opacity=".75"
          strokeWidth={i % 2 ? 1 : 1.9}
        />
      ))}
      <ellipse
        cx="168"
        cy="216"
        rx="28"
        ry="15"
        fill="#ecbd76"
        stroke="#926b42"
        strokeWidth="2"
      />
      <ellipse cx="168" cy="216" rx="17" ry="8" fill="none" stroke="#c6965d" />
      <path
        d="M149 215Q166 203 186 215"
        stroke="#ffe0a6"
        fill="none"
        strokeWidth="2"
      />
    </g>
  );
}
function dock(round: number) {
  const [lo, hi] = bank(round),
    x = boatX(lo),
    w = (hi - lo) * 26,
    m = x + w / 2;
  return (
    <g data-sigrid-jetty="" data-start={x} data-end={x + w}>
      <path
        d={`M${x - 4} 125h${w + 8}v17h-${w + 8}z`}
        fill="#97633c"
        stroke="#58422e"
        strokeWidth="2"
      />
      <path
        d={`M${x - 7} 132l6-14h${w + 6}l7 14Z`}
        fill="#d2a266"
        stroke="#6b4c32"
        strokeWidth="1.6"
      />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${x + 4 + (i * w) / 4} 130l3-10`} stroke="#967148" />
      ))}
      <path
        d={`M${x + 3} 139v11m${w - 6} -11v11`}
        stroke="#6d5038"
        strokeWidth="6"
      />
      <path d={`M${m} 118v-20`} stroke="#745237" strokeWidth="6" />
      <ellipse
        cx={m}
        cy="99"
        rx="18"
        ry="15"
        fill="#fbdea1"
        stroke="#806642"
        strokeWidth="2"
      />
      <Token round={round} p={{ x: m, y: 109 }} size={24} />
    </g>
  );
}
export function Scene({
  trip,
  settle = 0,
  display = false,
  cue,
  children,
}: {
  trip: Trip;
  settle?: number;
  display?: boolean;
  cue?: 'boat' | 'wrap' | 'tail' | 'dock' | undefined;
  children?: ReactNode;
}) {
  const { position, round, wraps, tail } = trip,
    x = boatX(position),
    eye = bow(position),
    lead = ends(trip),
    path = winding(trip),
    all = 'M' + path.map(pt).join('L'),
    free = 'M' + pt(lead.knot) + 'L' + pt(lead.tail);
  let front = '';
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    if (a && b && Math.sin((a.angle + b.angle) / 2) >= 0)
      front += 'M' + pt(a) + 'L' + pt(b);
  }
  const dx = eye.x - lead.entry.x,
    dy = eye.y - lead.entry.y,
    sag = (1 - tail) * 6;
  const incoming =
    'M' +
    pt(eye) +
    'C' +
    pt({ x: eye.x - dx * 0.29, y: eye.y - dy * 0.29 + sag }) +
    ' ' +
    pt({ x: lead.entry.x + dx * 0.27, y: lead.entry.y + dy * 0.27 }) +
    ' ' +
    pt(lead.entry);
  const [lo, hi] = bank(round),
    dockX = boatX((lo + hi) / 2),
    potMargin = round ? 24 : 12,
    shoreX = clamp(x, boatX(lo) + potMargin, boatX(hi) - potMargin),
    carryX = x + (shoreX - x) * settle,
    direct = position > hi ? -1 : 1;
  return (
    <>
      <image href={display ? evening : canal} width="600" height="400" />
      {dock(round)}
      <g data-sigrid-flow="" transform="translate(134 170)">
        <ellipse rx="23" ry="10" fill="#337e82" opacity=".7" />
        <path
          d="M-19 0q6-5 12 0t12 0t12 0m-23 5q5-3 10 0"
          fill="none"
          stroke="#bce8d9"
          strokeWidth="2"
        />
      </g>
      <ellipse
        cx={x + 2}
        cy="204"
        rx="40"
        ry="7"
        fill="#2b4747"
        opacity=".40"
      />
      <g data-sigrid-hull="" data-x={x} data-y="184">
        <Sprite bit="boat" p={eye} fix={{ x: 31.5, y: 206.5 }} size={96} />
      </g>
      <g
        data-sigrid-cargo=""
        data-count={round ? 2 : 1}
        data-load={loadOf(round)}
        data-base-y={cargoY + (shelfY - cargoY) * settle}
      >
        {(round
          ? [
              { dx: -13, size: 41 },
              { dx: 14, size: 45 },
            ]
          : [{ dx: 1, size: 53 }]
        ).map(({ dx, size }, i) => (
          <g
            key={i}
            data-sigrid-pot={i}
            data-base-x={carryX + dx}
            data-base-y={cargoY + (shelfY - cargoY) * settle}
          >
            <Token
              round={round}
              p={{ x: carryX + dx, y: cargoY + (shelfY - cargoY) * settle }}
              size={size}
            />
          </g>
        ))}
      </g>
      <Cord d={incoming} tag="boat" />
      <Cord d={all} tag="helix" />
      <Cord d={free} tag="tail" />
      <Post />
      {front && <Cord d={front} tag="near-wraps" />}
      {Math.sin(lead.a) >= 0 && <Cord d={incoming} tag="shown-boat" />}
      {(() => {
        const sy = post.r * Math.sin(lead.b),
          vy = Math.cos(lead.b) * lead.l;
        const f = (u: number) => ({
          x: lead.knot.x + (lead.tail.x - lead.knot.x) * u,
          y: lead.knot.y + (lead.tail.y - lead.knot.y) * u,
        });
        if (sy < 0 && sy + vy < 0) return null;
        const t = vy ? Math.min(1, Math.max(0, -sy / vy)) : 0;
        return (
          <Cord
            d={'M' + pt(f(sy < 0 ? t : 0)) + 'L' + pt(f(sy + vy < 0 ? t : 1))}
            tag="shown-tail"
          />
        );
      })()}
      <circle data-sigrid-eye="" cx={eye.x} cy={eye.y} r="2" fill="#8f352a" />
      <g
        data-sigrid-contact=""
        data-angle={lead.b}
        data-x={lead.knot.x}
        data-y={lead.knot.y}
      >
        <circle
          cx={lead.knot.x}
          cy={lead.knot.y}
          r="5.6"
          fill="#b94a36"
          stroke="#ffd19b"
          strokeWidth="1.8"
        />
      </g>
      <g
        data-sigrid-toggle=""
        data-x={lead.tail.x}
        data-y={lead.tail.y}
        data-length={lead.l}
        transform={`translate(${lead.tail.x} ${lead.tail.y}) rotate(${(Math.atan2(post.k * Math.cos(lead.b), -Math.sin(lead.b)) * 180) / Math.PI})`}
      >
        <Sprite
          bit="handle"
          p={{ x: 0, y: 0 }}
          fix={{ x: 58, y: 158.5 }}
          size={45}
        />
        <circle r="2.5" fill="#a63e2e" />
      </g>
      {cue === 'boat' && (
        <Arrow
          path={`M${x} 182q${30 * direct} -14 ${62 * direct} -4`}
          end={{ x: x + 62 * direct, y: 178 }}
          angle={direct > 0 ? 14 : 166}
        />
      )}
      {cue === 'dock' && (
        <Arrow
          path={`M${x + 10} 166Q${dockX + 21} 152 ${dockX} 117`}
          end={{ x: dockX, y: 117 }}
          angle={-108}
        />
      )}
      {cue === 'wrap' &&
        (() => {
          const ps = Array.from({ length: 26 }, (_, i) => {
            const a = lead.b + (i / 25) * Math.PI * 1.35;
            return {
              x: post.x + (post.r + 3) * Math.cos(a),
              y: post.y + 8 * wraps + (post.r + 3) * post.k * Math.sin(a),
            };
          });
          const last = ps.at(-1) ?? lead.knot,
            prev = ps.at(-2) ?? lead.knot;
          return (
            <Arrow
              path={'M' + ps.map(pt).join('L')}
              end={last}
              angle={
                (Math.atan2(last.y - prev.y, last.x - prev.x) * 180) / Math.PI
              }
            />
          );
        })()}
      {cue === 'tail' &&
        (() => {
          const end = {
            x: lead.tail.x - 35 * Math.sin(lead.b),
            y: lead.tail.y + 35 * post.k * Math.cos(lead.b),
          };
          return (
            <Arrow
              path={'M' + pt(lead.tail) + 'L' + pt(end)}
              end={end}
              angle={
                (Math.atan2(end.y - lead.tail.y, end.x - lead.tail.x) * 180) /
                Math.PI
              }
            />
          );
        })()}
      {children}
    </>
  );
}
export function Wood() {
  return (
    <defs>
      <linearGradient id="sigrid-wood">
        <stop stopColor="#b88148" />
        <stop offset=".24" stopColor="#e6b16a" />
        <stop offset=".5" stopColor="#edc586" />
        <stop offset=".8" stopColor="#bc854a" />
        <stop offset="1" stopColor="#8b613d" />
      </linearGradient>
    </defs>
  );
}
