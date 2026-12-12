import {
  column,
  centre,
  COUNT,
  FLOOR,
  UNIT,
  X,
  rock,
  origin,
  flowerX,
  hoofs,
  surface,
  place,
  pathPoint,
  type Bed,
  type Land,
  type Grain,
  type Point,
} from './scree';
import bells from './bell.webp';
import star from './star.webp';
import goats from './goats.webp';
export function Pebble({ g }: { g: Grain }) {
  const shade = g.id % 3;
  return g.kind === 'amber' ? (
    <g
      fill={['#d98731', '#efb64f', '#c87732'][shade]}
      stroke="#895029"
      strokeWidth=".47"
    >
      <ellipse rx="4.3" ry="2" />
      <path
        d="M-2-.7q1.5-1 3-.8"
        stroke="#ffe0a0"
        fill="none"
        strokeWidth=".65"
      />
    </g>
  ) : (
    <g
      fill={['#647d92', '#7995a7', '#577084'][shade]}
      stroke="#3a5467"
      strokeWidth=".55"
    >
      <path d="m-4.4.5 1-2.2 4.7-.35 2.8 1.65-1.3 2.15h-5.3Z" />
      <path d="m-2.8-1 3.3-.35" stroke="#d4e5e9" strokeWidth=".65" />
    </g>
  );
}
export function Bloom({ bed }: { bed: Bed }) {
  return bed === 'star' ? (
    <g>
      {Array.from({ length: 7 }, (_, i) => (
        <path
          key={i}
          d="M0 1Q-5-7-2-15Q3-10 2-1Z"
          transform={'rotate(' + (i * 360) / 7 + ')'}
          fill="#fff3cd"
          stroke="#7b7856"
          strokeWidth="1.1"
        />
      ))}
      <circle r="4.8" fill="#d9a13f" />
    </g>
  ) : (
    <g>
      <path
        d="M-2 12Q-5-10 3-15q5-4 9 2"
        fill="none"
        stroke="#45794c"
        strokeWidth="2.7"
      />
      {[
        [-6, -1],
        [7, -6],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={'translate(' + x + ' ' + y + ')'}
          d="M-2-6Q-8-4-7 3l-2 3q4 2 7 0q4 2 7 0L3 3Q4-6-2-6Z"
          fill="#9e8dcb"
          stroke="#655382"
          strokeWidth="1.1"
        />
      ))}
    </g>
  );
}
function Ibex({
  bed,
  land,
  x,
  rest,
}: {
  bed: Bed;
  land: Land;
  x: number;
  rest: boolean;
}) {
  const legs = hoofs(bed, land, x),
    backX = x - 14,
    frontX = x + 14,
    by = surface(bed, land.columns, backX),
    fy = surface(bed, land.columns, frontX);
  const angle = Math.atan2(fy - by, 28),
    cy = (fy + by) / 2 - 15,
    hip1 = bed === 'bell' ? 66 : 76,
    hip2 = bed === 'bell' ? 185 : 196,
    py = bed === 'bell' ? 266 : 265,
    scale = 0.243,
    mid = (hip1 + hip2) / 2,
    offset = bed === 'bell' ? 0 : 320;
  return (
    <g data-pebble-ibex={bed} data-x={x} data-angle={angle}>
      {legs.map((q, i) => {
        const a = (i < 2 ? hip1 - mid : hip2 - mid) * scale,
          dx = x + a * Math.cos(angle),
          dy = cy + a * Math.sin(angle),
          yy = rest ? q.ground : q.y;
        const knee = {
          x: (dx + q.x) / 2 + (i < 2 ? -2.8 : 2.5),
          y: (dy + yy) / 2,
        };
        return (
          <g key={i}>
            <path
              data-pebble-leg={i}
              d={
                'M' +
                dx +
                ' ' +
                dy +
                'L' +
                knee.x +
                ' ' +
                knee.y +
                'L' +
                q.x +
                ' ' +
                (yy - 1)
              }
              stroke={i % 2 ? '#a56d38' : '#765033'}
              strokeWidth={i % 2 ? 3.7 : 3}
              fill="none"
              strokeLinejoin="round"
            />
            <circle cx={knee.x} cy={knee.y} r="1" fill="#d7a958" />
            <ellipse
              data-pebble-hoof={i}
              data-ground={q.ground}
              data-toe={yy}
              cx={q.x}
              cy={yy - 0.85}
              rx="2.25"
              ry=".85"
              fill="#543c34"
            />
          </g>
        );
      })}
      <g
        transform={
          'translate(' +
          x +
          ' ' +
          cy +
          ') rotate(' +
          (angle * 180) / Math.PI +
          ') scale(' +
          scale +
          ') translate(' +
          -mid +
          ' ' +
          -py +
          ')'
        }
      >
        <svg
          data-pebble-torso={bed}
          width="320"
          height="320"
          viewBox={offset + ' 0 320 320'}
        >
          <image href={goats} width="640" height="320" />
        </svg>
      </g>
    </g>
  );
}
const cupSlot = (i: number): Point => ({
  x: -46 + (i % 9) * 4.7,
  y: 2 + Math.floor(i / 9) * 2.1 - 0.13 * (i % 9),
});
function Scoop({
  land,
  angle,
  active,
  cue,
  previous,
  t,
}: {
  land: Land;
  angle: number;
  active: boolean;
  cue: boolean;
  previous?: Point | undefined;
  t: number;
}) {
  const donors = new Map<number, Point>();
  if (previous)
    for (const travel of land.moved) {
      const first = travel.points[0];
      if (first) donors.set(travel.grain.id, first);
    }
  const donorsInCup = land.cup
    .map((g) => donors.get(g.id))
    .filter((p): p is Point => !!p);
  const target = donorsInCup.length
    ? {
        x: donorsInCup.reduce((n, p) => n + p.x, 0) / donorsInCup.length + 26,
        y: Math.max(...donorsInCup.map((p) => p.y)) - 9,
      }
    : { x: land.x, y: land.y };
  const base = previous
    ? [
        { x: previous.x, y: previous.y },
        target,
        target,
        { x: land.x, y: land.y },
      ]
    : [];
  const f = t < 0.42 ? t / 0.42 : t < 0.6 ? 1 : (t - 0.6) / 0.4;
  const start = t < 0.6 ? base[0] : base[2],
    end = t < 0.6 ? base[1] : base[3];
  const smooth = f * f * (3 - 2 * f);
  const x = start && end ? start.x + (end.x - start.x) * smooth : land.x,
    y = start && end ? start.y + (end.y - start.y) * smooth : land.y;
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <g
        data-pebble-scoop=""
        data-x={x}
        data-y={y}
        data-angle={angle}
        transform={'rotate(' + angle + ')'}
      >
        <path
          d="M-109-15Q-85-16-47-5"
          fill="none"
          stroke="#663f2c"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d="M-107-15Q-84-15-47-5"
          fill="none"
          stroke="#b37c4a"
          strokeWidth="7.5"
          strokeLinecap="round"
        />
        <path
          d="M-101-17Q-81-16-57-10"
          fill="none"
          stroke="#e0b172"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M-57-7Q-57 18-34 20Q-11 21 0 0L-4-3Q-27 4-57-7Z"
          fill="#bed9d5"
          fillOpacity=".87"
          stroke="#596b65"
          strokeWidth="2.8"
        />
        {land.cup.map((g, i) => {
          const p = cupSlot(i),
            initial = donors.get(g.id),
            grab = Math.min(1, Math.max(0, (t - 0.4) / 0.2));
          const dx =
              previous && initial
                ? (initial.x - x) * (1 - grab) + p.x * grab
                : p.x,
            dy =
              previous && initial
                ? (initial.y - y) * (1 - grab) + p.y * grab
                : p.y;
          return (
            <g
              data-pebble-cargo={g.id}
              data-kind={g.kind}
              key={g.id}
              transform={
                'translate(' +
                dx +
                ' ' +
                dy +
                ') scale(' +
                (previous ? 1 - 0.4 * grab : 0.6) +
                ')'
              }
            >
              <Pebble g={g} />
            </g>
          );
        })}
        <path
          d="M-56-7Q-29 3-1-1"
          fill="none"
          stroke="#e6f2e7"
          strokeWidth="3.1"
        />
        <circle
          cx="-106"
          cy="-14"
          r="6.6"
          fill="#d4a756"
          stroke="#70482a"
          strokeWidth="1.9"
        />
        {active && (
          <>
            <rect
              data-pebble-grip="carry"
              x="-67"
              y="-38"
              width="91"
              height="90"
              rx="26"
              fill="transparent"
            />
            <circle
              data-pebble-grip="tip"
              cx="-106"
              cy="-14"
              r="45"
              fill="transparent"
            />
          </>
        )}
      </g>
      {cue && (
        <g
          data-pebble-cue=""
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        >
          <path
            d="M-106-14Q-104-48-77-75m-12 1 13-3-3 14"
            stroke="#455748"
            strokeWidth="8"
          />
          <path
            d="M-106-14Q-104-48-77-75"
            stroke="#ffe29a"
            strokeWidth="4"
            strokeDasharray="2 7"
          />
          <path d="m-89-74 13-3-3 14" stroke="#ffe29a" strokeWidth="4" />
        </g>
      )}
    </g>
  );
}
export function PebbleArt({
  bed,
  land,
  position = origin(bed),
  rest = true,
  work = false,
  cue = false,
  angle = 0,
  t = 1,
  stop,
  excavation,
}: {
  bed: Bed;
  land: Land;
  position?: number;
  rest?: boolean;
  work?: boolean;
  cue?: boolean;
  angle?: number;
  t?: number;
  stop?: number | undefined;
  excavation?: Point | undefined;
}) {
  const core = Array.from({ length: COUNT }, (_, i) => ({
      x: centre(i),
      y: FLOOR - rock(bed, i) * UNIT,
    })),
    top = Array.from({ length: COUNT }, (_, i) => ({
      x: centre(i),
      y: surface(bed, land.columns, centre(i)),
    }));
  const line = (pts: Point[]) =>
      pts.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' '),
    end = centre(COUNT - 1);
  const travel = new Map(land.moved.map((j, i) => [j.grain.id, { j, i }]));
  return (
    <g data-pebble-board={bed}>
      <image
        href={bed === 'bell' ? bells : star}
        width="600"
        height="400"
        data-pebble-art={bed}
        pointerEvents="none"
      />
      <path
        d={line(core) + 'L' + end + ' 356H' + X + 'Z'}
        fill={bed === 'bell' ? '#9b7955' : '#91785b'}
        stroke="#6b624e"
        strokeWidth="1.2"
      />
      {[8, 21, 32].map((h, i) => (
        <path
          key={h}
          d={line(
            core.map((p) => ({
              x: p.x,
              y: Math.min(351, p.y + h + 2 * Math.sin(p.x * 0.05 + i)),
            })),
          )}
          stroke={i === 1 ? '#b8a078' : '#816c53'}
          fill="none"
          strokeWidth={i === 1 ? 2 : 1.1}
        />
      ))}
      <path d={line(core)} stroke="#677e54" fill="none" strokeWidth="3.4" />
      <path d={'M' + X + ' 356H' + end} stroke="#725735" strokeWidth="4" />
      <g
        data-pebble-flower={bed}
        transform={
          'translate(' +
          flowerX(bed) +
          ' ' +
          (surface(bed, land.columns, flowerX(bed)) - 2) +
          ')'
        }
      >
        <path
          d="M0 0Q-2-12 2-23m-3 15q6-9 12-9q-1 7-12 9"
          fill="#6a8d59"
          stroke="#56794b"
          strokeWidth="2"
        />
        <g transform="translate(2 -23)">
          <Bloom bed={bed} />
        </g>
      </g>
      {land.columns.map((_, i) =>
        column(land.columns, i).map((g, z) => {
          const dest = place(bed, i, z),
            item = travel.get(g.id),
            ft =
              t < 1 && item
                ? Math.max(
                    0,
                    Math.min(
                      1,
                      (t - (0.26 * item.i) / Math.max(1, travel.size)) / 0.74,
                    ),
                  )
                : 1,
            pt = ft < 1 && item ? pathPoint(item.j.points, ft) : dest;
          return (
            <g
              key={g.id}
              data-pebble-grain={g.id}
              data-kind={g.kind}
              data-column={i}
              data-level={z}
              transform={'translate(' + pt.x + ' ' + pt.y + ')'}
            >
              <Pebble g={g} />
            </g>
          );
        }),
      )}
      <path
        data-pebble-surface=""
        d={line(top)}
        stroke="#504d41"
        strokeWidth="1.05"
        fill="none"
        pointerEvents="none"
      />
      {stop !== undefined && (
        <g
          pointerEvents="none"
          data-pebble-stop=""
          transform={
            'translate(' +
            (stop + 8) +
            ' ' +
            (surface(bed, land.columns, stop + 8) - 1) +
            ')'
          }
        >
          <path
            d="M-7 0 5-6"
            fill="none"
            stroke="#ffc665"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {land.columns.some((c) => c.length) ? (
            <g data-pebble-recovery="cut" transform="translate(-1 -4)">
              <path
                d="M-25-37Q-8-33 0-5m-8-6 8 7 3-10"
                fill="none"
                stroke="#614830"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M-25-37Q-8-33 0-5m-8-6 8 7 3-10"
                fill="none"
                stroke="#ffdfa1"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </g>
          ) : (
            <g data-pebble-recovery="fill">
              <path
                d="M-20-62Q-18-39-5-19m-8-4 9 5 1-10"
                stroke="#524733"
                strokeWidth="6"
                fill="none"
              />
              <path
                d="M-20-62Q-18-39-5-19m-8-4 9 5 1-10"
                stroke="#ffe0a2"
                strokeWidth="2.8"
                fill="none"
              />
            </g>
          )}
        </g>
      )}
      <Ibex bed={bed} land={land} x={position} rest={rest} />
      {work && (
        <>
          <path
            d={line(top)}
            fill="none"
            stroke="transparent"
            strokeWidth="27"
            data-pebble-ground=""
            pointerEvents="stroke"
          />
          <Scoop
            land={land}
            angle={angle}
            active
            cue={cue}
            previous={excavation}
            t={t}
          />
        </>
      )}
    </g>
  );
}
