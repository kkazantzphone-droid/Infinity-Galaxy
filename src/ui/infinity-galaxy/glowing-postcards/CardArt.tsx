import type { Desk, Print } from './workshop';
import {
  distance,
  flap,
  layout,
  maxStrip,
  pads,
  windowAt,
  type Card,
  type Pad,
  type Point,
  type Strip,
} from './foil';
import type { circuit } from './circuit';
import fireflies from './fireflies.webp';
import den from './reading-den.webp';
const images = { fireflies, den };
const glyphs: Record<Pad, string> = {
  seed: 'M-8 7Q-12-5 7-11Q13 7-2 10Zm3-2 9-11',
  leaf: 'M-11 5Q-7-11 11-9Q13 7-7 10Zm3 1 11-12',
  bell: 'M-10 5q5-4 5-10a5 5 0 0 1 10 0q0 6 5 10Zm8 3q2 5 5 0',
  moon: 'M6-11A12 12 0 1 0 10 8Q-4 7 0-5Z',
  acorn: 'M-9-3q9-10 18 0v3H-9Zm2 4q0 8 7 11 8-4 8-11M0-8q0-5 5-5',
  lamp: 'M-6 2a8 8 0 1 1 12 0l-2 4h-8Zm2 7h8m-7 3h6',
};
export function Mark({ pad }: { pad: Pad }) {
  return (
    <path
      d={glyphs[pad]}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}
const chain = (points: Point[]) =>
  points
    .map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2))
    .join(' ');
function Copper({ strips }: { strips: Strip[] }) {
  return (
    <g
      pointerEvents="none"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {strips.map((s, i) => {
        const d = chain(s.points);
        return (
          <g key={i}>
            <path d={d} stroke="#77482e" strokeWidth="11" />
            <path
              data-post-strip=""
              data-from={s.from}
              data-to={s.to}
              data-length={s.length}
              d={d}
              stroke="#cb8952"
              strokeWidth="8"
            />
            <path d={d} stroke="#ffdaa3" strokeWidth="2" />
          </g>
        );
      })}
    </g>
  );
}
export function Glow({ card, power }: { card: Card; power: number }) {
  const w = windowAt(card),
    level = power > 0 ? 0.46 + 0.54 * power : 0;
  return (
    <g
      pointerEvents="none"
      data-post-glow={power}
      opacity={level}
      transform={`translate(${w.x} ${w.y})`}
    >
      <ellipse rx={w.w * 0.98} ry={w.h * 0.96} fill="#ffcc57" opacity=".23" />
      <path
        d={`M${-w.w / 2},${w.h / 2}v${-w.h * 0.6}a${w.w / 2} ${w.h * 0.41} 0 0 1 ${w.w},0v${w.h * 0.6}Z`}
        fill="#fff3a4"
        stroke="#e5a84c"
        strokeWidth="2.5"
      />
      <path
        d={`M0 ${-w.h / 2}v${w.h}M${-w.w / 2} 1h${w.w}`}
        stroke="#aa7d47"
        strokeWidth="3.3"
      />
      {[
        [-1, -1],
        [0.6, -1.2],
        [1.15, 0.42],
        [-1.28, 0.4],
      ].map(([x = 0, y = 0], i) => (
        <path
          key={i}
          d="M0-5Q1-1 5 0Q1 1 0 5Q-1 1-5 0Q-1-1 0-5"
          transform={`translate(${x * w.w * 0.75} ${y * w.h * 0.7})`}
          fill="#fff0ab"
        />
      ))}
    </g>
  );
}
function Traces({ card }: { card: Card }) {
  const geo = layout(card),
    w = windowAt(card);
  return (
    <g
      pointerEvents="none"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d={`M${geo.lamp.x} ${geo.lamp.y} Q${w.x - 43} ${geo.lamp.y},${w.x - 18} ${w.y + w.h * 0.55}M${w.x + 18} ${w.y + w.h * 0.55} L575 181 V307 H133`}
        stroke="#7d664e"
        strokeWidth="4"
        strokeDasharray="9 3"
      />
      <path
        d={`M${geo.seed.x} ${geo.seed.y}Q55 225 66 284`}
        stroke="#785c3f"
        strokeWidth="5"
      />
    </g>
  );
}
export function Art({
  s,
  net,
  loose,
}: {
  s: Desk;
  net: ReturnType<typeof circuit>;
  loose: Point[] | null;
}) {
  const geo = layout(s.card),
    active = geo[s.selected ?? 'seed'],
    lit = s.closed && s.forward && net.connected;
  const window = windowAt(s.card),
    plug = { x: 503, y: s.card === 'fireflies' ? 193 : 228 };
  return (
    <>
      <Traces card={s.card} />
      <Glow card={s.card} power={lit ? net.glow : 0} />
      <Copper strips={s.strips} />
      {loose && (
        <path
          data-post-loose=""
          d={chain(loose)}
          stroke="#b87740"
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        />
      )}
      {pads.map((id) => {
        const p = geo[id],
          selected = s.selected === id,
          linked = net.livePads.has(id),
          next =
            s.selected !== null &&
            id !== s.selected &&
            distance(active, p) <= maxStrip;
        return (
          <g
            key={id}
            data-foil-pad={id}
            data-reachable={linked}
            data-selected={selected}
            transform={`translate(${p.x} ${p.y})`}
          >
            {(selected || (s.note === 'start' && id === 'seed') || next) && (
              <circle
                r="23"
                fill="none"
                stroke={selected ? '#894a29' : '#8c7951'}
                strokeWidth={selected ? 3 : 2}
                strokeDasharray={selected ? '5 2' : '2 4'}
              />
            )}
            <circle
              r="16.4"
              fill={linked ? '#f8cb82' : '#ead8b5'}
              stroke="#6b4c32"
              strokeWidth="2.6"
            />
            <circle r="13.8" fill="none" stroke="#fff1cd" strokeWidth="1.5" />
            <g color="#5e472e">
              <Mark pad={id} />
            </g>
            <path
              d="M-.1 0h.2"
              stroke="transparent"
              strokeWidth="44"
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
            />
          </g>
        );
      })}
      <path
        d={`M${plug.x + 5} ${plug.y - 18}L${window.x + 8} ${window.y + window.h * 0.52}`}
        fill="none"
        stroke="#887353"
        strokeWidth="3"
        pointerEvents="none"
      />
      <g data-post-part="plug" transform={`translate(${plug.x} ${plug.y})`}>
        <rect
          x="-24"
          y="-13"
          width="48"
          height="26"
          rx="8"
          fill="#eee3ba"
          stroke="#6b543d"
          strokeWidth="2.6"
        />
        <g transform={s.forward ? '' : 'rotate(180)'}>
          <circle cx="-14" r="5" fill="#bd6451" />
          <path d="M-5-7 6 0-5 7Z" fill="#876145" />
          <path d="M7-8v16" stroke="#876145" strokeWidth="2.5" />
          <circle cx="16" r="4" fill="#719699" />
        </g>
        {s.note === 'backwards' && (
          <path
            d="M-20-19q19-15 38 0m-8 0h10v-10"
            fill="none"
            stroke="#a4632b"
            strokeWidth="3.8"
            pointerEvents="none"
          />
        )}
        <path
          d="M-5 0H5"
          stroke="transparent"
          strokeWidth="44"
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
        />
      </g>
      <g
        data-post-part="flap"
        data-pressed={s.closed}
        transform={`translate(${flap.x} ${flap.y})`}
      >
        <rect
          x="-27"
          y="-14"
          width="64"
          height="30"
          rx="8"
          fill="#ba8759"
          stroke="#70513e"
          strokeWidth="3"
        />
        <circle cx="20" cy="0" r="6" fill="#ffe4a8" />
        <path
          d={
            s.closed
              ? 'M-33-19 31-15 40 14-26 20Z'
              : 'M-34-21 13-38 33-15-25 16Z'
          }
          fill="#f3deb1"
          stroke="#8a6546"
          strokeWidth="3"
        />
        <path
          d={s.closed ? 'M-7 1h22' : 'M-8-12l18-6'}
          stroke="#b57745"
          strokeWidth="6"
        />
        <path
          d="M-8 0H8"
          stroke="transparent"
          strokeWidth="44"
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
        />
      </g>
    </>
  );
}
export function Display({
  card,
  print,
  lit,
}: {
  card: Card;
  print: Print;
  lit: boolean;
}) {
  const x = card === 'fireflies' ? 20 : 318,
    y = card === 'fireflies' ? 111 : 133,
    geo = layout(card);
  return (
    <g
      data-post-keepsake={card}
      data-lit={lit}
      transform={`translate(${x} ${y}) scale(.455)`}
    >
      <rect
        x="-5"
        y="-5"
        width="630"
        height="375"
        rx="12"
        fill="#f4e3bf"
        stroke="#675944"
        strokeWidth="4"
      />
      <image
        href={images[card]}
        width="620"
        height="365"
        preserveAspectRatio="none"
      />
      <Traces card={card} />
      <Copper strips={print.strips} />
      {pads.map((id) => (
        <circle
          key={id}
          cx={geo[id].x}
          cy={geo[id].y}
          r="9"
          fill="#ebc68a"
          stroke="#815c38"
          strokeWidth="2"
        />
      ))}
      <Glow card={card} power={lit ? print.glow : 0} />
      <path
        d="M46 330l24-54 57 28-28 29Z"
        fill={lit ? '#efb775' : '#f3ddb0'}
        stroke="#986e42"
        strokeWidth="3"
      />
      <rect width="620" height="365" fill="transparent" />
    </g>
  );
}
