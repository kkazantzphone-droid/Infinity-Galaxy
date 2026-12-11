import type { Flower, Garden, Point, Station } from './pollen';
import {
  beds,
  count,
  fieldGrains,
  flowers,
  inAir,
  other,
  seedPose,
  stationInfo,
  stations,
} from './pollen';
import amber from './amber.webp';
import rose from './rose.webp';
import bee from './bee.webp';
import pod from './pod.webp';
const art = { amber, rose },
  colour = { amber: '#f4c643', rose: '#ed9a92' };
export function Grain({
  p,
  flower,
  r = 3.8,
}: {
  p: Point;
  flower: Flower;
  r?: number;
}) {
  return (
    <g transform={`translate(${p.x} ${p.y})`} pointerEvents="none">
      {flower === 'amber' ? (
        <circle
          r={r}
          fill={colour[flower]}
          stroke="#78532b"
          strokeWidth="1.25"
        />
      ) : (
        <path
          d={`M0 ${-r - 1}l${r + 1} ${r + 1} ${-r - 1} ${r + 1} ${-r - 1} ${-r - 1}Z`}
          fill={colour[flower]}
          stroke="#8c514e"
          strokeWidth="1.2"
        />
      )}
    </g>
  );
}
export function VisitIcon({ station }: { station: Station }) {
  const { flower, kind } = stationInfo(station);
  return (
    <>
      <image href={art[flower]} x="0" y="6" width="27" height="25" />
      {kind === 'dust' ? (
        <g fill={colour[flower]} stroke="#714b30" strokeWidth="1">
          <circle cx="23" cy="5" r="3.1" />
          <circle cx="30" cy="9" r="2.7" />
          <circle cx="29" cy="2" r="2.1" />
        </g>
      ) : (
        <path
          d="M22 17q4-11 7-10m-3 1q-2-6 2-6 3-3 5 0 2 4-5 8"
          stroke="#abd995"
          strokeWidth="2.7"
          fill="#6a9c74"
        />
      )}
    </>
  );
}
function Stems({ flower }: { flower: Flower }) {
  const left = flower === 'amber',
    base = left ? { x: 107, y: 241 } : { x: 510, y: 271 },
    geo = beds[flower];
  return (
    <g pointerEvents="none">
      <path
        d={`M${base.x - 18} 369Q${base.x + 19} 294 ${base.x} ${base.y}`}
        fill="none"
        stroke="#536f41"
        strokeWidth="6"
      />
      <path
        d={`M${base.x - 5} 315q-51-13-40-35 33 4 41 30m1-18q20-37 43-34-5 25-42 38`}
        fill="#81a160"
        stroke="#587444"
        strokeWidth="2.6"
      />
      <image
        href={art[flower]}
        x={base.x - (left ? 43 : 103)}
        y={base.y - 111}
        width="147"
        height="127"
      />
      {[-20, -5, 10, 20].map((dx, i) => (
        <g key={dx}>
          <path
            d={`M${base.x + (left ? 24 : -20)} ${base.y - 45}Q${geo.dust.x + dx} ${geo.dust.y + 28} ${geo.dust.x + dx} ${geo.dust.y + (i % 2 ? 4 : -3)}`}
            fill="none"
            stroke="#927340"
            strokeWidth="3.8"
          />
          <ellipse
            cx={geo.dust.x + dx}
            cy={geo.dust.y + (i % 2 ? 4 : -3)}
            rx="7"
            ry="3.8"
            fill="#a87d45"
            stroke="#6b4c39"
            strokeWidth="1.5"
          />
        </g>
      ))}
      <path
        d={`M${base.x + (left ? 28 : -20)} ${base.y - 45}Q${geo.centre.x + (left ? -38 : 21)} ${geo.centre.y + 28} ${geo.centre.x} ${geo.centre.y}`}
        fill="none"
        stroke="#6f9267"
        strokeWidth="6"
      />
      <g
        transform={`translate(${geo.centre.x} ${geo.centre.y})`}
        stroke="#50714f"
        strokeWidth="2"
      >
        <ellipse rx="15" ry="7" fill="#b9d69f" />
        <ellipse cx="-5" cy="-4" rx="8" ry="6" fill="#cfe4ac" />
        <ellipse cx="7" cy="-4" rx="7" ry="6" fill="#bcdc9b" />
      </g>
    </g>
  );
}
export function Meadow({ s }: { s: Garden }) {
  const used = new Set([...s.fur, ...s.seeds].map((g) => g.id));
  return (
    <>
      {flowers.map((f) => (
        <Stems key={f} flower={f} />
      ))}
      {fieldGrains()
        .filter((g) => !used.has(g.id))
        .map((g) => (
          <g key={g.id} data-pollen-source={g.id}>
            <Grain p={g.source} flower={g.flower} />
          </g>
        ))}
      {s.seeds.map((g) => {
        const target = beds[g.target].centre;
        return (
          <g key={g.id} data-pollen-delivered={g.id}>
            <Grain
              p={{ x: target.x + g.touch.x, y: target.y + g.touch.y }}
              flower={g.flower}
              r={2.6}
            />
          </g>
        );
      })}
      {stations.map((name) => {
        const { point: p, kind, flower } = stationInfo(name);
        const suggested =
          kind === 'dust'
            ? !s.fur.length && count(s, other(flower)) < 3
            : s.fur.some((g) => g.flower !== flower);
        return (
          <g
            key={name}
            data-pollen-station={name}
            transform={`translate(${p.x} ${p.y})`}
          >
            {suggested && (
              <ellipse
                rx={kind === 'dust' ? 31 : 23}
                ry={kind === 'dust' ? 18 : 15}
                fill="none"
                stroke="#886338"
                strokeWidth="2.8"
                strokeDasharray="4.5 4"
                pointerEvents="none"
              />
            )}
            <path
              d="M-1 0H1"
              stroke="transparent"
              strokeWidth="44"
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
            />
          </g>
        );
      })}
      <g data-pollen-bee="" transform={`translate(${s.bee.p.x} ${s.bee.p.y})`}>
        <g transform={`scale(${s.bee.facing} 1)`}>
          <image
            href={bee}
            x="-40"
            y="-35"
            width="82"
            height="61"
            preserveAspectRatio="none"
          />
        </g>
        {s.fur.map((g) => {
          const p = inAir(g, s.bee);
          return (
            <g
              key={g.id}
              data-pollen-carried={g.id}
              data-offset-x={g.offset.x}
              data-offset-y={g.offset.y}
            >
              <Grain
                p={{ x: p.x - s.bee.p.x, y: p.y - s.bee.p.y }}
                flower={g.flower}
                r={3.5}
              />
            </g>
          );
        })}
        <path
          d="M-7 0H7"
          stroke="transparent"
          strokeWidth="44"
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
        />
      </g>
    </>
  );
}
export function Pod({ s, flower }: { s: Garden; flower: Flower }) {
  const isOpen = s.opened[flower],
    x = flower === 'amber' ? 161 : 459,
    clip = 'aya-' + flower;
  return (
    <g
      data-pollen-pod={flower}
      data-open={isOpen}
      transform={`translate(${x} 187)`}
    >
      <defs>
        <clipPath id={clip + '-lower'}>
          <rect x="-123" y="0" width="246" height="81" />
        </clipPath>
        <clipPath id={clip + '-upper'}>
          <rect x="-123" y="-74" width="246" height="81" />
        </clipPath>
      </defs>
      <ellipse cx="1" cy="51" rx="104" ry="13" fill="#334c35" opacity=".27" />
      <image
        href={pod}
        x="-120"
        y="-70"
        width="240"
        height="140"
        preserveAspectRatio="none"
        clipPath={`url(#${clip}-lower)`}
      />
      <g visibility={isOpen ? 'visible' : 'hidden'}>
        {s.seeds
          .filter((g) => g.target === flower)
          .map((g) => {
            const p = seedPose(g);
            return (
              <g
                key={g.id}
                data-pollen-seed={g.id}
                data-target={g.target}
                data-origin={g.flower}
                data-touch-x={g.touch.x}
                data-touch-y={g.touch.y}
                transform={`translate(${p.x} ${p.y + 11}) rotate(${g.offset.y * 3})`}
              >
                <ellipse
                  rx="5.8"
                  ry="9.3"
                  fill={g.flower === 'amber' ? '#dca257' : '#ba8068'}
                  stroke="#684a35"
                  strokeWidth="2"
                />
                <path
                  d="M-2-4Q1-1 1 4"
                  stroke="#f6ddb2"
                  strokeWidth="1.4"
                  fill="none"
                />
              </g>
            );
          })}
      </g>
      <g transform={isOpen ? '' : 'rotate(25 -107 -3)'}>
        <image
          href={pod}
          x="-120"
          y="-70"
          width="240"
          height="140"
          preserveAspectRatio="none"
          clipPath={`url(#${clip}-upper)`}
        />
      </g>
      <g transform="translate(-2 78)">
        <image href={art[flower]} x="-18" y="-17" width="36" height="34" />
      </g>
      <rect x="-123" y="-74" width="246" height="162" fill="transparent" />
    </g>
  );
}
