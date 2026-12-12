import {
  readings,
  turnBetween,
  type Pose,
  type Bed,
  type Point,
} from './field';
import art from './tokens.webp';
const at = (p: Point) => 'translate(' + p.x + ' ' + p.y + ')';
type TokenId = 'jewel' | 'lady' | Bed;
const cells: Record<TokenId, readonly [number, number]> = {
  jewel: [0, 0],
  lady: [1, 0],
  daisy: [0, 1],
  poppy: [1, 1],
};
const anchors: Record<TokenId, readonly [number, number, number]> = {
  jewel: [146 / 320, 164 / 320, (Math.atan2(-3, 107) * 180) / Math.PI],
  lady: [149 / 320, 160 / 320, (Math.atan2(-2, 97) * 180) / Math.PI],
  daisy: [0.5, 144 / 320, 0],
  poppy: [0.5, 135 / 320, 0],
};
export function Token({ id, size }: { id: TokenId; size: number }) {
  const [col, row] = cells[id],
    [x, y, angle] = anchors[id];
  return (
    <g transform={'rotate(' + -angle + ')'}>
      <svg
        data-comp-token={id}
        x={-size * x}
        y={-size * y}
        width={size}
        height={size}
        viewBox={col * 100 + ' ' + row * 100 + ' 100 100'}
        overflow="hidden"
        aria-hidden="true"
      >
        <image href={art} width="200" height="200" />
      </svg>
    </g>
  );
}
function Magnet({ p }: { p: Pose }) {
  return (
    <g data-comp-magnet="" transform={at(p) + ' rotate(' + p.angle + ')'}>
      <rect
        x="-45"
        y="-10"
        width="90"
        height="23"
        rx="8"
        fill="#584437"
        opacity=".3"
      />
      <rect
        x="-44"
        y="-12"
        width="88"
        height="24"
        rx="6"
        fill="#304e73"
        stroke="#313d49"
        strokeWidth="2.7"
      />
      <path
        d="M0-12h37q7 0 7 6V7q0 5-7 5H0Z"
        fill="#bf584a"
        stroke="#783f37"
        strokeWidth="2"
      />
      <path
        d="M-39-8h77"
        fill="none"
        stroke="#fce2b3"
        opacity=".6"
        strokeWidth="2"
      />
      <g data-comp-pole="red" transform="translate(34 0)">
        <path
          d="m-5-7 10 7-10 7Z"
          fill="#ffe2a5"
          stroke="#793e35"
          strokeWidth="1.7"
        />
      </g>
      <g data-comp-pole="blue" transform="translate(-34 0)">
        <circle r="5.6" fill="none" stroke="#dae8ec" strokeWidth="2.8" />
      </g>
      <g data-comp-grip="">
        <rect
          x="-10"
          y="-13"
          width="20"
          height="26"
          rx="4"
          fill="#dfc492"
          stroke="#6b5744"
          strokeWidth="2"
        />
        <path d="M-4-7V7m4-14V7m4-14V7" stroke="#907757" strokeWidth="1.6" />
      </g>
    </g>
  );
}
function Guide({ p, to, start }: { p: Pose; to: Pose | null; start: boolean }) {
  if (!to && !start) return null;
  const goal = to ?? { x: p.x - 72, y: p.y, angle: p.angle },
    dx = goal.x - p.x,
    dy = goal.y - p.y,
    length = Math.hypot(dx, dy);
  if (start || length > 8) {
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI,
      end = Math.min(length, 75);
    return (
      <g
        data-comp-cue="slide"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {!start && (
          <circle
            cx={goal.x}
            cy={goal.y}
            r="10"
            stroke="#ffe0a2"
            strokeWidth="2.6"
            strokeDasharray="3 4"
          />
        )}
        <g transform={at(p) + ' rotate(' + deg + ')'}>
          <path
            d={'M0 17Q' + end * 0.5 + ' 28 ' + end + ' 16m-9-1 9 1-3 8'}
            stroke="#384449"
            strokeWidth="6.8"
          />
          <path
            d={'M0 17Q' + end * 0.5 + ' 28 ' + end + ' 16m-9-1 9 1-3 8'}
            stroke="#ffe29d"
            strokeWidth="3"
            strokeDasharray="4 3"
          />
        </g>
      </g>
    );
  }
  const sign = turnBetween(p.angle, goal.angle) >= 0 ? 1 : -1;
  return (
    <g
      data-comp-cue="rotate"
      transform={at(p) + ' rotate(' + p.angle + ') scale(1 ' + sign + ')'}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <path
        d="M49 1q-1 21-14 32m2-10-3 11 11-2"
        stroke="#39464b"
        strokeWidth="7"
      />
      <path
        d="M49 1q-1 21-14 32m2-10-3 11 11-2"
        stroke="#ffe29d"
        strokeWidth="3.3"
      />
    </g>
  );
}
export function CompassBed({
  bed,
  p,
  hint,
  start,
  lit = false,
}: {
  bed: Bed;
  p: Pose;
  hint: Pose | null;
  start: boolean;
  lit?: boolean;
}) {
  const needles = readings(p, bed),
    all = needles.every((n) => n.aligned);
  return (
    <>
      {!lit && (
        <g>
          <rect
            x="177"
            y="215"
            width="350"
            height="120"
            rx="27"
            fill="#a8ad8a"
            fillOpacity=".42"
            stroke="#747e69"
            strokeWidth="2"
          />
          <path
            d="M231 237h240m-240 72h240"
            stroke="#667b6a"
            strokeWidth="1.8"
            strokeDasharray="2 7"
            opacity=".64"
          />
          {[230, 278, 326, 374, 422, 470].map((x) => (
            <circle
              key={x}
              cx={x}
              cy="284"
              r="2"
              fill="#5b7765"
              opacity=".48"
            />
          ))}
        </g>
      )}
      {needles.map(({ pivot, angle, aligned, target }, i) => {
        const id = i === 0 ? 'jewel' : 'lady';
        return (
          <g key={id}>
            <g
              transform={at(target)}
              data-comp-flower={id}
              data-comp-bloom={aligned}
            >
              {aligned && (
                <>
                  <circle
                    r={lit ? 31 : 24}
                    fill={bed === 'daisy' ? '#ffdd8a' : '#ffa880'}
                    opacity=".42"
                  />
                  <circle
                    r={lit ? 26 : 21}
                    fill="none"
                    stroke="#ffdf91"
                    strokeWidth="1.7"
                    strokeDasharray="2 6"
                  />
                </>
              )}
              <Token id={bed} size={lit ? 59 : aligned ? 51 : 41} />
            </g>
            <g transform={at(pivot)}>
              <circle
                r={lit ? 32 : 28}
                fill={lit ? '#485a60' : '#526562'}
                stroke="#8a6e4c"
                strokeWidth="4"
              />
              <circle
                r={lit ? 28 : 24.5}
                fill={lit ? '#314b57' : '#d8dcc2'}
                stroke="#eed5a1"
                strokeWidth="2"
              />
              {Array.from({ length: 8 }, (_, k) => (
                <path
                  key={k}
                  d={lit ? 'M0-26v3' : 'M0-22v2.6'}
                  transform={'rotate(' + k * 45 + ')'}
                  stroke={lit ? '#e7c68b' : '#7b836d'}
                  strokeWidth="1.7"
                />
              ))}
              <g data-comp-needle={id} transform={'rotate(' + angle + ')'}>
                <path
                  d={lit ? 'M20 -4 33 0 20 4Z' : 'M17 -4 28 0 17 4Z'}
                  fill="#f3c973"
                  stroke="#63513a"
                  strokeWidth="1.5"
                />
                <Token id={id} size={lit ? 69 : 51} />
              </g>
            </g>
          </g>
        );
      })}
      <Magnet p={p} />
      {!lit && !all && <Guide p={p} to={hint} start={start} />}
    </>
  );
}
