import {
  active,
  axle,
  count,
  draw,
  halfDepth,
  halfWidth,
  height,
  knob,
  material,
  part,
  path,
  picture,
  pictures,
  projectPoint,
  sign,
  wood,
  type Picture,
  type Point,
  type Setup,
} from './hinges';
import faces from './faces.webp';
const ink = {
  coral: ['#b4494e', '#ffceb1', '#267f8b'],
  blue: ['#2c8299', '#d5faff', '#c76349'],
};
export function Print({
  name,
  x,
  y,
  width,
  height: h,
}: {
  name: Picture;
  x: number;
  y: number;
  width: number;
  height: number;
}) {
  const idx = pictures.indexOf(name);
  return (
    <svg
      x={x}
      y={y}
      width={width}
      height={h}
      viewBox={`${(idx % 2) * 320} ${Math.floor(idx / 2) * 320} 320 320`}
      preserveAspectRatio="none"
      overflow="hidden"
      data-ladder-print={name}
    >
      <image href={faces} width="640" height="640" />
    </svg>
  );
}
const lines = (points: Point[]) =>
  'M' + points.map((p) => p.x + ' ' + p.y).join('L');
function Plate({ g, j }: { g: Setup; j: number }) {
  const t = part(g.progress, j),
    s = sign(j),
    a = t * Math.PI,
    back = Math.cos(a) + 0.15 * s * Math.sin(a) < 0,
    face = back ? -halfDepth : halfDepth;
  const corner = (x: number, u: number, d: number) =>
      projectPoint(wood(j, t, x, u, d)),
    w = halfWidth;
  const faceCorners = (d: number) => [
    corner(-w, 0, d),
    corner(w, 0, d),
    corner(w, 1, d),
    corner(-w, 1, d),
  ];
  const u = 0.15 * Math.cos(a) - s * Math.sin(a) > 0 ? 1 : 0;
  const from = corner(-w, back ? 1 : 0, face),
    across = corner(w, back ? 1 : 0, face),
    down = corner(-w, back ? 0 : 1, face);
  const transform = `matrix(${(across.x - from.x) / (2 * w)} ${(across.y - from.y) / (2 * w)} ${(down.x - from.x) / height} ${(down.y - from.y) / height} ${from.x} ${from.y})`;
  const lanes = (j % 2 === 0) !== back ? [-45, 45] : [0],
    colors = ink[g.ink];
  return (
    <g
      data-ladder-block={j}
      data-fraction={t}
      data-face={back ? 'back' : 'front'}
      data-picture={picture(g.project, j, back)}
    >
      <path
        data-ladder-edge="end"
        d={path([
          corner(-w, u, -3),
          corner(w, u, -3),
          corner(w, u, 3),
          corner(-w, u, 3),
        ])}
        fill="#b87b42"
        stroke="#67432c"
        strokeWidth="1.1"
      />
      <path
        data-ladder-edge="side"
        d={path([
          corner(-w, 0, -3),
          corner(-w, 1, -3),
          corner(-w, 1, 3),
          corner(-w, 0, 3),
        ])}
        fill="#d5a064"
        stroke="#67432c"
        strokeWidth="1.1"
      />
      <path
        data-ladder-patch={j}
        d={path(faceCorners(face))}
        fill="#dca56b"
        stroke="#70482d"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <g data-ladder-paint="" transform={transform}>
        <rect x="1" y="1" width="114" height="58" rx="3" fill="#eac391" />
        <path
          d="M5 8Q18 7 28 8M90 13q10-2 22-1M3 42q12 2 19 0m72 8q9 1 17-1M12 52h15"
          stroke="#a97749"
          fill="none"
          opacity=".8"
        />
        <Print
          name={picture(g.project, j, back)}
          x={24}
          y={2}
          width={68}
          height={56}
        />
        {lanes.map((l) => (
          <g key={l} data-ladder-cloth={l}>
            <path d={`M${w + l} 0v60`} stroke="#674533" strokeWidth="7.5" />
            <path
              d={`M${w + l} 0v60`}
              stroke={l === 0 ? colors[2] : colors[0]}
              strokeWidth="5.8"
            />
            <path
              d={`M${w + l + 1} 0v60`}
              stroke={colors[1]}
              strokeWidth="1"
              strokeDasharray="3 2"
            />
            {[7.2, 52.8].map((y) => (
              <circle
                key={y}
                cx={w + l}
                cy={y}
                r="1.6"
                fill="#ecc48a"
                stroke="#925f39"
                strokeWidth=".7"
              />
            ))}
          </g>
        ))}
      </g>
    </g>
  );
}
function Joint({ g, j }: { g: Setup; j: number }) {
  const swapped = g.progress >= j + 1,
    s = sign(j),
    u = swapped ? 0 : 1,
    v = 1 - u,
    dA = swapped ? s * 3 : -s * 3,
    dB = s * 3,
    a = part(g.progress, j),
    b = part(g.progress, j + 1);
  const lanes = (j % 2 === 0) !== swapped ? [-45, 45] : [0],
    cols = ink[g.ink];
  return (
    <g data-ladder-joint={j} data-alternate={swapped ? 'far' : 'near'}>
      {lanes.map((x) => {
        const ps = [
          draw(j, a, x, u === 1 ? 0.88 : 0.12, dA),
          draw(j, a, x, u, dA),
          draw(j + 1, b, x, v, dB),
          draw(j + 1, b, x, v === 1 ? 0.88 : 0.12, dB),
        ];
        return (
          <g key={x}>
            <path
              d={lines(ps)}
              stroke="#62442e"
              strokeWidth="7.5"
              fill="none"
            />
            <path
              data-ladder-hinge-tape={x}
              d={lines(ps)}
              stroke={x === 0 ? cols[2] : cols[0]}
              strokeWidth="5.8"
              fill="none"
            />
            <path
              d={lines(ps)}
              stroke={cols[1]}
              strokeWidth="1"
              strokeDasharray="2 2"
              fill="none"
            />
            {[ps[0], ps[3]].map(
              (p, i) =>
                p && (
                  <circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r="1.8"
                    fill="#ffe2a5"
                    stroke="#8c6136"
                    strokeWidth=".8"
                  />
                ),
            )}
          </g>
        );
      })}
    </g>
  );
}
export function Toy({
  g,
  showGrip = true,
  cue = false,
  heldIndex,
}: {
  g: Setup;
  showGrip?: boolean;
  cue?: boolean;
  heldIndex?: number | null;
}) {
  const j = heldIndex ?? active(g),
    t = part(g.progress, j),
    pin = axle(j),
    hand = knob(j, t),
    order = Array.from({ length: count }, (_, i) => i).sort((a, b) => {
      const z = (i: number) => {
        const p = material(i, part(g.progress, i), 0, 0.5);
        return p.z + 0.15 * p.y;
      };
      return z(a) - z(b);
    });
  const a = draw(j, t, halfWidth, 0),
    b = draw(j, t, 72, 0),
    end = cue ? (g.direction === 1 ? 0.41 : 0.59) : t;
  const action = Array.from({ length: 19 }, (_, i) =>
      knob(j, t + ((end - t) * i) / 18),
    ),
    last = action.at(-1) ?? hand,
    previous = action.at(-2) ?? hand;
  const anchor = projectPoint({ x: -halfWidth - 3, y: pin.y, z: pin.z });
  return (
    <g data-ladder-toy={g.project} data-progress={g.progress}>
      <g data-ladder-bracket="" aria-hidden="true">
        <path
          d="M206 88q0-5 5-5h12q4 0 4 5v38q0 5-5 5h-12q-4 0-4-4Z"
          fill="#a16b42"
          stroke="#674b35"
          strokeWidth="2"
        />
        <circle cx="216" cy="90" r="2" fill="#fad58c" />
        <circle cx="216" cy="125" r="2" fill="#fad58c" />
        <path
          d="M218 103h42v5h-42Z"
          fill="#d0a76a"
          stroke="#75553a"
          strokeWidth="1.5"
        />
      </g>
      {[0, 1, 2].map((i) => (
        <Joint key={i} g={g} j={i} />
      ))}
      {order.map((i) => (
        <Plate key={i} g={g} j={i} />
      ))}
      {showGrip && (
        <>
          <g data-ladder-axle={j} data-y={pin.y} data-z={pin.z}>
            <circle
              cx={anchor.x}
              cy={anchor.y}
              r="4.3"
              fill="#edc47a"
              stroke="#715032"
              strokeWidth="1.4"
            />
          </g>
          <path
            d={lines([a, b])}
            stroke="#ad7448"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <g data-ladder-knob="" data-x={hand.x} data-y={hand.y}>
            <circle
              cx={hand.x}
              cy={hand.y}
              r="11"
              fill="#e8aa58"
              stroke="#654532"
              strokeWidth="2.3"
            />
            <circle
              cx={hand.x}
              cy={hand.y}
              r="5.5"
              fill="#f3c779"
              stroke="#ab743a"
            />
            <circle cx={hand.x - 2} cy={hand.y - 2} r="1.4" fill="#fff1bc" />
          </g>
          {g.phase === 'caught' && (
            <g
              data-ladder-caught-hand=""
              transform={`translate(${hand.x + 7} ${hand.y + 3})`}
            >
              <path
                d="M-5-3q3-5 7 0l6 3q5-2 9 2l6 8-7 12q-10-2-15-9l-7-8q-4-6 1-8Z"
                fill="#c57b43"
                stroke="#633b31"
                strokeWidth="1.6"
              />
              <path d="M7 4l5 4m-9-5 5 7" fill="none" stroke="#87502e" />
              <path d="M17 7l13 6-7 15-12-8Z" fill="#557956" stroke="#294d45" />
            </g>
          )}
          {cue && (
            <g data-ladder-arrow="" pointerEvents="none">
              {['#50332a', '#ffeda9'].map((col, i) => (
                <g
                  key={col}
                  stroke={col}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={i ? 3.5 : 7}
                >
                  <path d={lines(action)} strokeDasharray="4.5 5" />
                  <path
                    transform={`translate(${last.x} ${last.y}) rotate(${(Math.atan2(last.y - previous.y, last.x - previous.x) * 180) / Math.PI})`}
                    d="M-10-5 0 0-10 5"
                  />
                </g>
              ))}
            </g>
          )}
        </>
      )}
    </g>
  );
}
