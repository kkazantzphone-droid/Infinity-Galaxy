import {
  around,
  docks,
  driver,
  driven,
  friends,
  handleAt,
  orbit,
  output,
  radius,
  riders,
  seatAt,
  wheels,
  type Friend,
  type Pair,
  type Point,
  type Ride,
  type Rider,
  type Rig,
} from './gears';
import art from './figures.webp';
const local = (p: Point) => 'translate(' + p.x + ' ' + p.y + ')';
type Figure = Rider | Friend;
const parts: Record<Figure, readonly [number, number, number, number]> = {
  seahorse: [0, 0, 130.7, 298],
  dolphin: [320, 0, 142.9, 297.1],
  rabbit: [0, 320, 169.7, 297.8],
  duck: [320, 320, 119, 297],
};
const saddles: Record<Rider, Point> = {
  seahorse: { x: 126.2, y: 134.9 },
  dolphin: { x: 156, y: 190 },
};
export function Figurine({ id, size }: { id: Figure; size: number }) {
  const [x, y, baseX, baseY] = parts[id];
  return (
    <svg
      data-carousel-figure={id}
      x={(-baseX * size) / 320}
      y={(-baseY * size) / 320}
      width={size}
      height={size}
      viewBox={x + ' ' + y + ' 320 320'}
      overflow="hidden"
      aria-hidden="true"
    >
      <image href={art} width="640" height="640" />
    </svg>
  );
}
export function Mount({
  id,
  guest,
  size,
}: {
  id: Rider;
  guest: Friend | null;
  size: number;
}) {
  const [, , baseX, baseY] = parts[id],
    saddle = saddles[id];
  return (
    <>
      <Figurine id={id} size={size} />
      {guest && (
        <g
          data-carousel-passenger={guest}
          transform={local({
            x: ((saddle.x - baseX) * size) / 320,
            y: ((saddle.y - baseY) * size) / 320,
          })}
        >
          <Figurine id={guest} size={size * 0.64} />
        </g>
      )}
    </>
  );
}
function tooth(count: number) {
  const r = radius(count),
    p = 360 / count;
  const corners: readonly (readonly [number, number])[] = [
    [-0.31, r - 4.8],
    [-0.205, r - 0.8],
    [-0.115, r + 3.6],
    [0.115, r + 3.6],
    [0.205, r - 0.8],
    [0.31, r - 4.8],
  ];
  return corners
    .map(([angle, length]) => {
      const pt = around({ x: 0, y: 0 }, length, angle * p);
      return pt.x + ',' + pt.y;
    })
    .join(' ');
}
export function Gear({
  kind,
  teeth,
  angle,
  chip = false,
}: {
  kind: 'driver' | 'driven';
  teeth: number;
  angle: number;
  chip?: boolean;
}) {
  const r = radius(teeth),
    input = kind === 'driver',
    color = input ? '#ddaa67' : '#75b6ac',
    rim = input ? '#855738' : '#386e70',
    points = tooth(teeth);
  return (
    <g
      data-carousel-gear={chip ? undefined : kind}
      data-carousel-teeth={teeth}
      transform={'rotate(' + angle + ')'}
    >
      <g
        transform={'rotate(' + (input ? 0 : 180 / teeth) + ')'}
        fill={color}
        stroke={rim}
        strokeWidth={1.6}
        strokeLinejoin="round"
      >
        {Array.from({ length: teeth }, (_, i) => (
          <polygon
            key={i}
            data-carousel-tooth={chip ? undefined : i}
            points={points}
            transform={'rotate(' + (360 * i) / teeth + ')'}
          />
        ))}
      </g>
      <circle r={r - 4.1} fill={color} stroke={rim} strokeWidth="2" />
      <circle
        data-carousel-pitch={chip ? undefined : ''}
        r={r}
        fill="none"
        stroke={input ? '#ffe5ae' : '#c6f0dc'}
        strokeWidth="1.25"
        strokeDasharray="1.7 4"
        opacity=".8"
      />
      {r > 25 && (
        <g fill="#455e63" stroke={rim} strokeWidth="1.6">
          {Array.from({ length: 5 }, (_, i) => (
            <path
              key={i}
              transform={'rotate(' + i * 72 + ')'}
              d={
                'M ' +
                r * 0.3 +
                ' ' +
                -r * 0.16 +
                ' Q ' +
                r * 0.32 +
                ' ' +
                -r * 0.3 +
                ' ' +
                r * 0.53 +
                ' ' +
                -r * 0.34 +
                ' Q ' +
                r * 0.7 +
                ' ' +
                -r * 0.32 +
                ' ' +
                r * 0.7 +
                ' ' +
                -r * 0.12 +
                ' L ' +
                r * 0.65 +
                ' ' +
                r * 0.12 +
                ' Q ' +
                r * 0.62 +
                ' ' +
                r * 0.24 +
                ' ' +
                r * 0.41 +
                ' ' +
                r * 0.15 +
                ' Z'
              }
            />
          ))}
        </g>
      )}
      <circle
        r={Math.min(11, r * 0.3)}
        fill={rim}
        stroke="#f3d9ae"
        strokeWidth="1.8"
      />
      <path d={'M 0 ' + (-r + 8) + ' l -3 5 h 6 Z'} fill="#fff3c9" />
    </g>
  );
}
export function GearChip({ pair }: { pair: Pair }) {
  const [a, b] = wheels[pair];
  return (
    <svg viewBox="-4 -100 231 200" aria-hidden="true">
      <g transform={'translate(' + radius(a) + ' 0)'}>
        <Gear kind="driver" teeth={a} angle={0} chip />
      </g>
      <g transform={'translate(' + (radius(a) + 108) + ' 0)'}>
        <Gear kind="driven" teeth={b} angle={0} chip />
      </g>
    </svg>
  );
}
function Dock({
  friend,
  here,
  guests,
  working,
}: {
  friend: Friend;
  here: boolean;
  guests: Ride['rigs'];
  working: Rider;
}) {
  const spot = docks[friend],
    right = friend === 'rabbit',
    parked = riders.find((id) => id !== working && guests[id].guest === friend);
  return (
    <g data-carousel-dock={friend} transform={local(spot)}>
      <g transform={right ? 'rotate(0)' : 'rotate(-90)'}>
        <path
          d="M5-14h44q6 0 6 6v18H5Z"
          fill="#c69d69"
          stroke="#75553e"
          strokeWidth="2.4"
        />
        <path
          d="M16-12v20m12-20v20m12-20v20"
          stroke="#956c4b"
          strokeWidth="1.6"
        />
        <path
          d="M9-15v5m42-5v5"
          stroke="#fff1b7"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
      {here && (
        <g
          data-carousel-friend={friend}
          transform={right ? 'translate(35 -3)' : 'translate(6 -19)'}
        >
          <Figurine id={friend} size={53} />
        </g>
      )}
      {parked && (
        <g
          data-carousel-parked={parked}
          transform={right ? 'translate(39 10)' : 'translate(26 -12)'}
        >
          <Mount id={parked} guest={friend} size={49} />
        </g>
      )}
    </g>
  );
}
export function CarouselRig({
  id,
  rig,
  state,
  fair,
  cue,
}: {
  id: Rider;
  rig: Rig;
  state: Ride;
  fair: boolean;
  cue: boolean;
}) {
  const [a, b] = wheels[rig.pair],
    out = output(rig.pair, rig.input),
    seat = seatAt(rig.pair, rig.input),
    knob = handleAt(rig.input);
  return (
    <>
      {fair && (
        <g
          data-carousel-stand=""
          fill="#99754f"
          stroke="#674d40"
          strokeWidth="2.1"
          strokeLinejoin="round"
        >
          <path d="M253 320h13l-2 36-8 3Zm192-1h12l-2 35-8 2Z" />
          <path
            d="m257 326 130-45 3 6-121 45Zm188 3-76-40 4-6 79 41Z"
            fill="#b68e59"
          />
          <path d="m229 315 232-3 15 11-2 7-242 4-12-10Z" fill="#cea46c" />
          <path d="m222 325 249-3" stroke="#f4ce91" strokeWidth="3" />
        </g>
      )}
      <ellipse
        cx="371"
        cy="214"
        rx="150"
        ry="126"
        fill="#233943"
        opacity=".17"
      />
      <circle
        cx={driven.x}
        cy={driven.y}
        r={orbit}
        fill="#b5d3c7"
        fillOpacity=".30"
        stroke="#667b78"
        strokeWidth="9"
      />
      <circle
        cx={driven.x}
        cy={driven.y}
        r={orbit}
        fill="none"
        stroke="#f3d59b"
        strokeWidth="4.3"
      />
      <circle
        cx={driven.x}
        cy={driven.y}
        r={orbit - 6}
        fill="none"
        stroke="#7d9188"
        strokeWidth="1.5"
        strokeDasharray="2 7"
      />
      {!fair &&
        friends.map((friend) => (
          <Dock
            key={friend}
            friend={friend}
            working={id}
            guests={state.rigs}
            here={!riders.some((r) => state.rigs[r].guest === friend)}
          />
        ))}
      {/* The carousel arm runs off the back of the output axle. The gears and
      front-mounted crank are above it on the plate, including on a full turn. */}
      <g
        data-carousel-spoke=""
        transform={local(driven) + ' rotate(' + (90 + out) + ')'}
      >
        <path
          d="M0 3 108 4"
          stroke="#684e43"
          strokeWidth="11"
          strokeLinecap="round"
          opacity=".45"
        />
        <path
          d="M0 0H107"
          fill="none"
          stroke="#765843"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M0 0H107"
          fill="none"
          stroke="#f6c37c"
          strokeWidth="6.8"
          strokeLinecap="round"
        />
        <path d="M17-1H96" stroke="#ffe8ab" strokeWidth="1.5" />
      </g>
      <g transform={local(driver)}>
        <Gear kind="driver" teeth={a} angle={rig.input} />
      </g>
      <g transform={local(driven)}>
        <Gear kind="driven" teeth={b} angle={out} />
      </g>
      <circle
        cx={driven.x}
        cy={driven.y}
        r="9"
        fill="#c47a50"
        stroke="#634c40"
        strokeWidth="2.5"
      />
      <circle cx={driven.x} cy={driven.y} r="3" fill="#f3d5a5" />
      <line
        x1={driver.x}
        y1={driver.y}
        x2={knob.x}
        y2={knob.y}
        stroke="#684a41"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <line
        x1={driver.x}
        y1={driver.y}
        x2={knob.x}
        y2={knob.y}
        stroke="#e8a361"
        strokeWidth="6.8"
        strokeLinecap="round"
      />
      <circle
        cx={driver.x}
        cy={driver.y}
        r="6.2"
        fill="#f0c992"
        stroke="#705446"
        strokeWidth="2"
      />
      <g data-carousel-handle="" transform={local(knob)}>
        <circle r="11" fill="#a44232" stroke="#523d3a" strokeWidth="2.7" />
        <circle cy="-1" r="7.5" fill="#df7554" />
        <circle cx="-2.5" cy="-3.6" r="2.2" fill="#ffe1af" />
      </g>
      <g data-carousel-seat={id} transform={local(seat)}>
        <ellipse cy="2" rx="17" ry="4" fill="#6d6151" opacity=".55" />
        <Mount id={id} guest={rig.guest} size={fair ? 112 : 84} />
      </g>
      {cue && (
        <g
          data-carousel-cue="turn"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M254 245Q234 240 228 219m-4 9 4-10 9 4"
            stroke="#4d4a47"
            strokeWidth="7"
          />
          <path
            d="M254 245Q234 240 228 219m-4 9 4-10 9 4"
            stroke="#ffdfa1"
            strokeWidth="3.5"
          />
        </g>
      )}
      {!fair && (state.result === 'water' || state.result === 'empty') && (
        <g
          data-carousel-miss=""
          transform={local({ x: seat.x + 9, y: seat.y + 8 })}
          fill="none"
          stroke="#e8fbeb"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          <path d="M-19 2q6-5 12 0 6 5 12 0 6-5 12 0m-24 6q6 5 13 0m0-14 3-5m-11 5-2-4" />
        </g>
      )}
    </>
  );
}
