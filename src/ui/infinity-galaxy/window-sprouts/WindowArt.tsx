import {
  beds,
  hoopRadius,
  rail,
  tip,
  type Garden,
  type Plant,
  type Shoot,
} from './growth';
import { flowers } from './paint';
import pot from './pot.webp';
import sun from './sun.webp';

function Stem({
  nodes,
  flower,
}: {
  nodes: Shoot[];
  flower?: Plant['flower'] | undefined;
}) {
  const last = tip({ nodes }),
    coords = nodes.map((p) => p.x.toFixed(3) + ',' + p.y.toFixed(3)).join(' ');
  return (
    <g>
      <polyline
        data-sprout-stem=""
        points={coords}
        fill="none"
        stroke="#275637"
        strokeWidth="8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <polyline
        points={coords}
        fill="none"
        stroke="#87aa52"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {nodes.map((p, i) => (
        <g
          key={i}
          data-sprout-leaf={i}
          transform={
            'translate(' +
            p.x +
            ' ' +
            p.y +
            ') rotate(' +
            (p.tilt * 180) / Math.PI +
            ') scale(' +
            (i % 2 === 0 ? 1 : -1) +
            ' 1)'
          }
        >
          <path
            d="M0 2 Q-6 -19 -25 -17 Q-23 -1 0 2Z"
            fill={i % 3 === 0 ? '#62a36a' : '#5f9050'}
            stroke="#275637"
            strokeWidth="1.7"
          />
          <path
            d="M-1 0 Q-10 -5 -20 -13"
            fill="none"
            stroke="#bacc82"
            strokeWidth="1.4"
          />
        </g>
      ))}
      {flower ? (
        <image
          data-sprout-flower={flower}
          href={flowers[flower]}
          x={last.x - 32}
          y={last.y - 32}
          width="64"
          height="64"
        />
      ) : (
        <g
          data-sprout-tip=""
          transform={'translate(' + last.x + ' ' + last.y + ')'}
        >
          <path
            d="M0 2Q-8 -7 -1 -18Q8 -13 0 2Z"
            fill="#9bd174"
            stroke="#2e7045"
            strokeWidth="2"
          />
          <circle r="49" fill="transparent" />
        </g>
      )}
    </g>
  );
}
function Potted({ plant }: { plant: Plant }) {
  const x = beds[plant.page].root;
  return (
    <g>
      <Stem nodes={plant.nodes} flower={plant.flower} />
      <image href={pot} x={x - 43} y="294" width="86" height="65" />
    </g>
  );
}
export function Growing({ s }: { s: Garden }) {
  const bed = beds[s.page],
    goal = bed.hoop,
    shelf = bed.shelf,
    end = tip(s);
  const minX = shelf.left,
    w = shelf.right - shelf.left,
    lr = s.page === 0 ? 1 : -1,
    support = s.page === 0 ? shelf.right - 18 : shelf.left + 18;
  return (
    <>
      <g pointerEvents="none">
        <path
          d={
            'M' +
            s.sun +
            ' 40 L' +
            (end.x - 11) +
            ' ' +
            end.y +
            ' L' +
            (end.x + 10) +
            ' ' +
            end.y +
            'Z'
          }
          fill="#fff3a7"
          opacity=".24"
        />
        <path
          d={'M' + rail.left + ' ' + rail.y + 'H' + rail.right}
          stroke="#8f7750"
          strokeWidth="4"
          strokeDasharray="2 7"
          strokeLinecap="round"
        />
        <path
          d={'M' + goal.x + ' 69v' + (goal.y - hoopRadius - 69)}
          stroke="#a9814d"
          strokeWidth="3"
        />
        <circle
          cx={goal.x}
          cy={goal.y}
          r={hoopRadius}
          fill="#f3f5b0"
          fillOpacity=".29"
          stroke="#9e6843"
          strokeWidth="7"
        />
        <circle
          cx={goal.x}
          cy={goal.y}
          r={hoopRadius}
          fill="none"
          stroke="#f8c679"
          strokeDasharray="6 6"
          strokeWidth="4"
        />
        <path
          d={'M' + support + ' ' + shelf.bottom + 'v27l' + -lr * 45 + ' -27'}
          fill="none"
          stroke="#866344"
          strokeWidth="7"
          strokeLinejoin="round"
        />
        <rect
          data-sprout-board=""
          x={minX}
          y={shelf.top}
          width={w}
          height={shelf.bottom - shelf.top}
          rx="4"
          fill="#ae8055"
          stroke="#70482d"
          strokeWidth="2.5"
        />
        <path
          d={
            'M' +
            (minX + 5) +
            ' ' +
            (shelf.top + 5) +
            'q' +
            w / 3 +
            ' -4 ' +
            w * 0.61 +
            ' 0t' +
            w * 0.34 +
            ' 0'
          }
          fill="none"
          stroke="#e4b17e"
          strokeWidth="2"
        />
      </g>
      <Stem nodes={s.nodes} flower={s.phase === 'bud' ? s.flower : undefined} />
      <image
        href={pot}
        x={bed.root - 43}
        y="294"
        width="86"
        height="65"
        pointerEvents="none"
      />
      {s.phase === 'grow' && (
        <g>
          <circle
            data-sprout-hoop=""
            cx={goal.x}
            cy={goal.y}
            r={hoopRadius + 10}
            fill="transparent"
          />
          <rect
            data-sprout-rail=""
            x={rail.left - 24}
            y="0"
            width={rail.right - rail.left + 48}
            height="77"
            rx="28"
            fill="transparent"
          />
          <g
            data-sprout-sun=""
            transform={'translate(' + s.sun + ' ' + rail.y + ')'}
          >
            <image href={sun} x="-35" y="-35" width="70" height="70" />
            <rect
              x="-54"
              y="-37"
              width="108"
              height="92"
              rx="22"
              fill="transparent"
            />
          </g>
        </g>
      )}
      {s.phase === 'bud' && (
        <circle
          data-sprout-blossom=""
          cx={end.x}
          cy={end.y}
          r="48"
          fill="transparent"
        />
      )}
    </>
  );
}
export function FlowerWindow({ s, close }: { s: Garden; close: boolean }) {
  return (
    <>
      {s.plants
        .filter((p) => !close || p.page === s.selected)
        .map((p) => {
          const scale = close ? 0.91 : 0.58;
          const bounds = p.nodes.reduce<[number, number]>(
            (v, n) => [Math.min(v[0], n.x - 31), Math.max(v[1], n.x + 31)],
            [beds[p.page].root - 43, beds[p.page].root + 43],
          );
          const centre = (bounds[0] + bounds[1]) / 2,
            tx = (close ? 306 : p.page === 0 ? 208 : 426) - scale * centre,
            ty = 346 - 359 * scale;
          return (
            <g
              key={p.page}
              data-sprout-kept={p.page}
              transform={
                'translate(' + tx + ' ' + ty + ') scale(' + scale + ')'
              }
            >
              <rect
                x={bounds[0] - 12}
                y="57"
                width={bounds[1] - bounds[0] + 24}
                height="304"
                fill="transparent"
              />
              {p.page === s.selected && (
                <ellipse
                  cx={beds[p.page].root}
                  cy="356"
                  rx="53"
                  ry="7"
                  fill="#f3c36f"
                  opacity=".92"
                />
              )}
              <Potted plant={p} />
            </g>
          );
        })}
    </>
  );
}
