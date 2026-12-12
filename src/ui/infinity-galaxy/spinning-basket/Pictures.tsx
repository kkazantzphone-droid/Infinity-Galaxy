import type { Basket } from './spinner';
import {
  collectorOuter,
  crankRadius,
  hub,
  waterRadius,
  type Drive,
} from './crank';
import greens from './greens.webp';

export function Paint() {
  return (
    <defs>
      <image
        id="runa-sprites"
        href={greens}
        width="400"
        height="400"
        preserveAspectRatio="none"
      />
      <radialGradient id="runa-glass" cx=".35" cy=".27" r=".82">
        <stop stopColor="#fcf1c8" stopOpacity=".33" />
        <stop offset=".74" stopColor="#ddd1a9" stopOpacity=".28" />
        <stop offset="1" stopColor="#678986" stopOpacity=".82" />
      </radialGradient>
      <linearGradient id="runa-brass" x2=".73" y2="1">
        <stop stopColor="#85562c" />
        <stop offset=".23" stopColor="#fae39d" />
        <stop offset=".45" stopColor="#bd8a46" />
        <stop offset=".68" stopColor="#f4d18c" />
        <stop offset="1" stopColor="#947047" />
      </linearGradient>
      <radialGradient id="runa-metal" cx=".46" cy=".38" r=".70">
        <stop stopColor="#6d643b" />
        <stop offset=".72" stopColor="#bfa263" />
        <stop offset="1" stopColor="#755a39" />
      </radialGradient>
      <linearGradient id="runa-water" x2=".55" y2="1">
        <stop stopColor="#9bdef0" />
        <stop offset="1" stopColor="#39809a" />
      </linearGradient>
      <radialGradient id="runa-wood" cx=".32" cy=".25" r=".86">
        <stop stopColor="#ffe7a7" />
        <stop offset=".48" stopColor="#cc914f" />
        <stop offset="1" stopColor="#774922" />
      </radialGradient>
    </defs>
  );
}
function Painted({
  cell,
  x,
  y,
  size,
}: {
  cell: number;
  x: number;
  y: number;
  size: number;
}) {
  return (
    <svg
      x={x}
      y={y}
      width={size}
      height={size}
      viewBox={`${(cell % 2) * 200} ${Math.floor(cell / 2) * 200} 200 200`}
      preserveAspectRatio="none"
      overflow="hidden"
    >
      <use href="#runa-sprites" />
    </svg>
  );
}
export function Leaves({
  round,
  angle,
  wet,
}: {
  round: number;
  angle: number;
  wet: number;
}) {
  return (
    <g
      data-runa-leaves={round}
      data-angle={angle}
      data-wet={wet}
      transform={`rotate(${angle})`}
    >
      {[0, 74, 144, 220, 286].map((deg, i) => (
        <g
          key={deg}
          transform={`rotate(${deg}) translate(0 ${-32 + (i % 2) * 5}) rotate(${((i % 3) - 1) * 12})`}
        >
          <Painted cell={round ? 1 : 0} x={-39} y={-41} size={80} />
          {wet > 0 &&
            [
              [-2, -10],
              [8, -2],
              [-8, 4],
            ].map(([x, y], j) => {
              const amount =
                Math.sqrt(wet) * (j === 0 ? 4.8 : j === 1 ? 3.5 : 2.4);
              return (
                <g key={j} transform={`translate(${x} ${y})`}>
                  <ellipse
                    data-runa-dewdrop=""
                    rx={amount * 0.84}
                    ry={amount}
                    fill="#69b7c8"
                    stroke="#427d88"
                    strokeWidth={Math.min(0.8, amount * 0.2)}
                  />
                  <circle
                    cx={-amount * 0.23}
                    cy={-amount * 0.31}
                    r={amount * 0.25}
                    fill="#f3ffff"
                  />
                </g>
              );
            })}
        </g>
      ))}
    </g>
  );
}
export function Jar({
  amount,
  capacity,
  name,
}: {
  amount: number;
  capacity: number;
  name: string;
}) {
  const height = (62 * amount) / capacity;
  return (
    <g
      data-runa-jar={name}
      data-amount={amount}
      data-capacity={capacity}
      transform={`scale(${capacity / 10} 1)`}
    >
      <path
        d="M-19-33C-25-32-31-34-29-39Q-20-40-14-36L12-36Q17-33 20-30L22 24Q22 32 15 33H-16Q-23 32-23 26Z"
        fill="#d4e4dc"
        fillOpacity=".70"
        stroke="#4f6860"
        strokeWidth="2.6"
      />
      <path
        d="M20-20Q45-28 37-3Q35 6 22 10"
        fill="none"
        stroke="#536b60"
        strokeWidth="7"
      />
      <path
        d="M21-20Q42-27 35-5Q33 4 22 8"
        fill="none"
        stroke="#e0e6c6"
        strokeWidth="3.3"
      />
      <rect
        data-runa-level=""
        x="-18"
        y={29 - height}
        width="35"
        height={height}
        rx={Math.min(3, height / 2)}
        fill="url(#runa-water)"
      />
      {amount > 0 && (
        <ellipse
          cx="-.5"
          cy={29 - height}
          rx="17.5"
          ry={Math.min(1.7, height / 2)}
          fill="#c1eef0"
        />
      )}
      <path
        d="M-23-33Q2-38 17-31M-17-23L-18 17M-12 30H12"
        fill="none"
        stroke="#fff9dd"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
      <path d="M-23-2H-14" stroke="#78513a" strokeWidth="2" />
    </g>
  );
}
const holes = Array.from({ length: 44 }, (_, i) => {
  const n = i < 28 ? 28 : 16,
    j = i < 28 ? i : i - 28,
    r = i < 28 ? 75 : 57,
    a = (j * 2 * Math.PI) / n;
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
});
export function Rig({
  drive,
  round,
  braking,
  spray,
  flow,
}: {
  drive: Drive;
  round: number;
  braking: boolean;
  spray: number;
  flow: boolean;
}) {
  const b = drive.basket,
    capacity = round ? 10 : 8,
    inner = waterRadius(b.inBowl, capacity);
  return (
    <>
      <path
        d="M422 162Q461 153 485 188L488 196"
        stroke="#71563a"
        strokeWidth="13"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M422 162Q461 153 485 188L488 196"
        stroke="url(#runa-brass)"
        strokeWidth="9"
        fill="none"
        strokeLinecap="round"
      />
      {flow && (
        <path
          data-runa-stream=""
          d="M486 187Q492 193 495 206"
          stroke="#88d4df"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
      )}
      <svg
        className="runa-wheel"
        x={hub.x - 113}
        y={hub.y - 113}
        width="226"
        height="226"
        viewBox="-113 -113 226 226"
        overflow="visible"
      >
        <rect
          x="-113"
          y="-113"
          width="226"
          height="226"
          fill="transparent"
          pointerEvents="none"
        />
        <ellipse cy="5" rx="108" ry="107" fill="#4a3724" opacity=".3" />
        <circle
          r="109"
          fill="url(#runa-glass)"
          stroke="#517475"
          strokeWidth="3"
        />
        <circle r="106" fill="none" stroke="#e6ecd0" strokeWidth="2" />
        <circle
          data-runa-collector=""
          data-amount={b.inBowl}
          data-inner={inner}
          data-outer={collectorOuter}
          r={(inner + collectorOuter) / 2}
          fill="none"
          stroke="url(#runa-water)"
          strokeWidth={collectorOuter - inner}
        />
        <g
          data-runa-rotor=""
          data-angle={b.angle}
          transform={`rotate(${b.angle})`}
        >
          <circle
            r="89"
            fill="url(#runa-metal)"
            stroke="#694c2a"
            strokeWidth="2.5"
          />
          <circle r="86" fill="none" stroke="#e2bb73" strokeWidth="3" />
          {holes.map(({ x, y }, i) => (
            <g key={i}>
              <ellipse cx={x} cy={y + 1} rx="3.2" ry="3.8" fill="#e0b56d" />
              <ellipse cx={x} cy={y} rx="3.2" ry="3.2" fill="#584c31" />
            </g>
          ))}
        </g>
        <Leaves round={round} angle={b.angle} wet={b.onLeaves / capacity} />
        {spray > 0 && (
          <g data-runa-shed={spray} transform={`rotate(${b.angle})`}>
            {[0, 74, 144, 220, 286].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <path
                  d="M4 -71q3-6 7-10"
                  fill="none"
                  stroke="#a9e3e7"
                  strokeWidth={Math.min(3, 1 + spray)}
                  strokeLinecap="round"
                />
                <ellipse
                  cx="17"
                  cy="-93"
                  rx="2.3"
                  ry="3.6"
                  transform="rotate(22 17 -93)"
                  fill="#83d3dc"
                  stroke="#f4fff0"
                  strokeWidth=".8"
                />
              </g>
            ))}
          </g>
        )}
        <path
          d="M-101-17A103 103 0 0 1-51-89M38 96A103 103 0 0 0 86 55"
          fill="none"
          stroke="#fff9e0"
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".86"
        />
        <path
          d="M-91 46Q-64 32 0 0T93-45"
          stroke="#6b552f"
          strokeWidth="8"
          fill="none"
        />
        <path
          d="M-91 45L93-46"
          stroke="url(#runa-brass)"
          strokeWidth="5"
          fill="none"
        />
        <g
          data-runa-hand=""
          data-degrees={drive.hand}
          transform={`rotate(${drive.hand})`}
        >
          <path
            d={`M-8 3Q-11-3-4-7L${crankRadius - 4}-8Q${crankRadius + 8}-6 ${crankRadius + 7} 3L6 8Z`}
            fill="url(#runa-brass)"
            stroke="#6d4726"
            strokeWidth="2.4"
          />
          <circle r="9" fill="#a77237" stroke="#efd69b" strokeWidth="3" />
          <circle cx={crankRadius} cy="3" r="13" fill="#704b34" />
          <circle
            cx={crankRadius}
            cy="-1"
            r="15"
            fill="url(#runa-wood)"
            stroke="#855530"
            strokeWidth="2"
          />
          <Painted cell={2} x={crankRadius - 18} y={-19} size={36} />
        </g>
      </svg>
      <g transform={`translate(${hub.x} ${hub.y}) rotate(-36.86989765)`}>
        <path
          d="M111-10H150Q161 0 150 10H111Z"
          fill="#8f7753"
          stroke="#594d37"
          strokeWidth="2"
        />
        <g
          data-runa-brake-pad=""
          transform={`translate(${braking ? -9 : 0} 0)`}
        >
          <path
            d="M100-8L132-7L151-12L157 0L151 12L132 7L100 8Z"
            fill="url(#runa-brass)"
            stroke="#735737"
            strokeWidth="2"
          />
          <path
            d="M99-8Q95 0 99 8H104V-8Z"
            fill="#795048"
            stroke="#5d3d35"
            strokeWidth="1.5"
          />
          <ellipse
            cx="154"
            rx="16"
            ry="12.5"
            fill="#b46651"
            stroke="#744334"
            strokeWidth="2"
          />
          <Painted cell={3} x={136} y={-18} size={36} />
        </g>
      </g>
      <g transform="translate(501 234)">
        <Jar name="working" amount={b.poured} capacity={capacity} />
      </g>
    </>
  );
}
export function Dish({
  round,
  b,
  raised,
  painted = true,
}: {
  round: number;
  b: Basket;
  raised: boolean;
  painted?: boolean;
}) {
  const capacity = round ? 10 : 8;
  return (
    <g data-runa-dish={round} data-amount={b.poured} data-raised={raised}>
      {painted && (
        <>
          <ellipse rx="74" ry="46" fill="#95744d" opacity=".25" cy="5" />
          <ellipse
            rx="74"
            ry="44"
            fill="#f0d7aa"
            stroke="#776442"
            strokeWidth="2"
          />
          <ellipse
            rx="66"
            ry="36"
            stroke="#72938a"
            fill="#f9e5bc"
            strokeWidth="3"
          />
          <ellipse rx="61" ry="31" fill="none" stroke="#b89057" />
        </>
      )}
      {raised && (
        <g transform="translate(0 1)">
          <Jar name={String(round)} amount={b.poured} capacity={capacity} />
        </g>
      )}
      {raised && (
        <g data-runa-spoon="" transform="translate(0 -61)">
          <path
            d="M25 0Q49 4 72 24"
            fill="none"
            stroke="#795333"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M25 -1Q49 3 72 23"
            fill="none"
            stroke="#d7a262"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <ellipse
            rx="49"
            ry="17"
            fill="#dbb57c"
            stroke="#936d47"
            strokeWidth="2"
          />
          <ellipse rx="41" ry="12" fill="#c59b63" />
        </g>
      )}
      <g transform={`translate(0 ${raised ? -64 : -5}) scale(1.13 .54)`}>
        <Leaves round={round} angle={b.angle} wet={b.onLeaves / capacity} />
      </g>
    </g>
  );
}
