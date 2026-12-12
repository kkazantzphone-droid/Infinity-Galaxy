import { useId, type PointerEvent } from 'react';
import {
  inlet,
  standAt,
  length,
  spot,
  rim,
  valley,
  reaches,
  pitch,
  wetEnds,
  type Brook,
  type Bath,
} from './water';
import art from './stream.webp';
import bird from './wren.webp';
import hog from './hedgehog.webp';
type Controls = {
  onPointerDown: (e: PointerEvent<SVGGElement>) => void;
  onPointerUp: (e: PointerEvent<SVGGElement>) => void;
  onPointerMove: (e: PointerEvent<SVGGElement>) => void;
  onPointerCancel: (e: PointerEvent<SVGGElement>) => void;
  onLostPointerCapture: (e: PointerEvent<SVGGElement>) => void;
};
function pipe(s: Brook, from: number, to: number) {
  const n = Math.max(2, Math.ceil(Math.abs(to - from) * 44)),
    points = [];
  for (let i = 0; i <= n; i++) {
    const p = spot(from + ((to - from) * i) / n, s.phase, s.angle);
    points.push((i ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2));
  }
  return points.join('');
}
export function SpiralScene({
  s,
  bath,
  control,
  tilt,
  scene,
  dip,
}: {
  s: Brook;
  bath: Bath;
  control: Controls;
  tilt: Controls;
  scene: string;
  dip: () => void;
}) {
  const id = useId(),
    coil = pipe(s, 0, length),
    tip = spot(length, s.phase, s.angle),
    mouth = spot(0, s.phase, s.angle),
    lip = spot(length, length + (valley(s.angle) ?? 0), s.angle);
  const a = (s.angle * Math.PI) / 180,
    rimY = rim(bath),
    topY = inlet.y - length * pitch * Math.sin(a),
    topX = inlet.x + length * pitch * Math.cos(a),
    supportX = inlet.x + standAt * pitch * Math.cos(a),
    supportY = inlet.y - standAt * pitch * Math.sin(a);
  const feeds = reaches(s.angle, bath);
  const channel = feeds
    ? 'M' +
      (lip.x + 15) +
      ' ' +
      (lip.y + 3) +
      'Q' +
      (lip.x + 32) +
      ' ' +
      (lip.y + 4) +
      ' 343 ' +
      (rimY - 1)
    : 'M' +
      (lip.x + 15) +
      ' ' +
      (lip.y + 4) +
      'Q' +
      (lip.x + 4) +
      ' ' +
      (lip.y + 23) +
      ' ' +
      (lip.x - 24) +
      ' ' +
      (lip.y + 40);
  const bowlX = 390,
    waterY = rimY + 25 - (22 * s.bowl) / 2.4;
  const bathShape = 'M340 ' + rimY + 'q14 46 50 46t50-46Z',
    angle = s.phase * 360;
  return (
    <svg
      className="frits-brook"
      viewBox="0 -22 480 342"
      aria-label={scene}
      data-brook-ground=""
    >
      <defs>
        <clipPath id={id + 'bath'}>
          <path d={bathShape} />
        </clipPath>
        <linearGradient id={id + 'wood'} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#f9d496" />
          <stop offset=".4" stopColor="#bc844c" />
          <stop offset="1" stopColor="#704822" />
        </linearGradient>
      </defs>
      <image
        href={art}
        y="-22"
        width="480"
        height="342"
        preserveAspectRatio="none"
      />
      <g
        data-brook-intake={s.deep ? 'deep' : 'shallow'}
        onClick={dip}
        className="frits-intake"
      >
        <path
          d={
            'M33 ' + (s.deep ? 301 : 284) + 'Q48 298 ' + mouth.x + ' ' + mouth.y
          }
          fill="none"
          stroke="#573e2b"
          strokeWidth="12"
        />
        <path
          d={
            'M33 ' + (s.deep ? 301 : 284) + 'Q48 298 ' + mouth.x + ' ' + mouth.y
          }
          fill="none"
          stroke="#e9b86f"
          strokeWidth="7"
        />
        <g transform={'translate(32 ' + (s.deep ? 301 : 284) + ') rotate(-24)'}>
          <path
            d="M-12 3-10-6l17-2 2 7Z"
            fill="#c68b44"
            stroke="#77502e"
            strokeWidth="2"
          />
          <ellipse
            cx="-2"
            cy="3"
            rx="11"
            ry="3"
            fill="#427b82"
            stroke="#ffe0a2"
            strokeWidth="1.8"
          />
          <circle r="19" fill="transparent" />
        </g>
      </g>
      <path
        d={
          'M' +
          (supportX - 6) +
          ' 282V' +
          supportY +
          'm12 0v' +
          (282 - supportY)
        }
        stroke="#815c38"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={'M' + inlet.x + ' 253L' + topX + ' ' + topY}
        stroke="#775235"
        strokeWidth="17"
        strokeLinecap="round"
      />
      <path
        d={'M' + inlet.x + ' 249L' + topX + ' ' + (topY - 4)}
        stroke={'url(#' + id + 'wood)'}
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d={coil}
        data-brook-helix=""
        fill="none"
        stroke="#356578"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d={coil}
        fill="none"
        stroke="#c6eeee"
        strokeWidth="9"
        strokeLinecap="round"
      />
      {s.pockets.map((p) => {
        const ends = wetEnds(s, p);
        if (!ends) return null;
        const x = Math.max(0, ends[0]),
          y = Math.min(length, ends[1]);
        if (y <= x) return null;
        return (
          <g
            key={p.id}
            data-brook-pocket={p.id}
            data-water-volume={p.volume}
            data-water-from={ends[0]}
            data-water-to={ends[1]}
          >
            <path
              d={pipe(s, x, y)}
              fill="none"
              stroke="#067fbd"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path
              d={pipe(s, x, y)}
              fill="none"
              stroke="#60d9ef"
              strokeWidth="2.4"
            />
          </g>
        );
      })}

      <path
        d={
          'M' +
          tip.x +
          ' ' +
          tip.y +
          'Q' +
          (tip.x + 12) +
          ' ' +
          (tip.y - 1) +
          ' ' +
          (tip.x + 21) +
          ' ' +
          (tip.y + 5)
        }
        stroke="#9c7d52"
        fill="none"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        data-brook-gutter={feeds ? 'bath' : 'return'}
        d={channel}
        stroke="#72513b"
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d={'M' + (lip.x + 3) + ' ' + (lip.y + 1) + 'q11 6 24 0l-7 9h-10Z'}
        fill="#c49b67"
        stroke="#7b573b"
        strokeWidth="1.6"
      />
      <path
        d={channel}
        stroke={s.last > 0 || s.spilled > 0 ? '#62cce3' : '#dba15d'}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      {s.last > 0 && (
        <path
          data-brook-pour=""
          d={'M343 ' + (rimY - 1) + 'q7 1 11 12'}
          stroke="#a9eef4"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
      )}
      {s.spilled > 0 && (
        <g
          data-brook-spilled={s.spilled}
          fill="#8adbf1"
          stroke="#337f9f"
          strokeWidth=".8"
        >
          {[0, 1, 2].map((n) => (
            <ellipse
              key={n}
              cx={lip.x - 24 - n * 3}
              cy={lip.y + 44 + n * 6}
              rx="2.1"
              ry="3"
            />
          ))}
        </g>
      )}
      <path
        d={'M349 ' + (rimY + 33) + 'q38 25 78-1l6 17q-39 16-91-1Z'}
        fill="#8d957b"
      />
      <path d={bathShape} fill="#b9ada0" stroke="#625647" strokeWidth="3" />
      <g clipPath={'url(#' + id + 'bath)'}>
        <rect
          x="337"
          y={waterY}
          width="106"
          height="50"
          fill="#50aab4"
          data-brook-waterline={s.bowl}
          opacity={s.bowl > 0 ? 0.96 : 0}
        />
        <path
          d={'M338 ' + waterY + 'q13 4 25 0t25 0t25 0t25 0'}
          stroke="#d4ffff"
          strokeWidth="3"
          fill="none"
          opacity={s.bowl > 0 ? 1 : 0}
        />
      </g>
      <ellipse
        cx={bowlX}
        cy={rimY}
        rx="50"
        ry="7"
        fill="none"
        stroke="#866846"
        strokeWidth="4"
      />
      <image
        data-brook-guest={bath}
        href={bath === 'wren' ? bird : hog}
        x={bath === 'wren' ? 367 : 378}
        y={rimY - (bath === 'wren' ? 65 : 62)}
        width={bath === 'wren' ? 70 : 82}
        height={bath === 'wren' ? 65 : 62}
      />
      <path d="M56 223l26 29" stroke="#684221" strokeWidth="8" />
      <g data-brook-crank="" {...control}>
        <circle
          cx="60"
          cy="220"
          r="44"
          fill="#6d462d"
          stroke="#42301e"
          strokeWidth="3"
        />
        <circle
          cx="60"
          cy="220"
          r="39"
          fill="#c4884e"
          stroke="#f6ce8b"
          strokeWidth="3"
        />
        <g
          transform={'rotate(' + angle + ' 60 220)'}
          stroke="#8b5831"
          strokeWidth="5"
        >
          <path d="M25 220h70m-35-35v70m-25-60 50 50m-50 0 50-50" />
          <path d="M60 220v-30" stroke="#ffd592" strokeWidth="8" />
          <g data-brook-grip="">
            <circle
              cx="60"
              cy="190"
              r="12"
              fill="#cf5937"
              stroke="#6b402a"
              strokeWidth="2.5"
            />
            <circle cx="57" cy="187" r="3" fill="#ffb88c" stroke="none" />
          </g>
        </g>
        <circle cx="60" cy="220" r="7" fill="#704a36" />
        <circle cx="60" cy="220" r="47" fill="transparent" />
      </g>
      <g data-brook-stand="" {...tilt}>
        <rect
          x={supportX - 14}
          y={supportY - 10}
          rx="8"
          width="28"
          height="20"
          fill="#e1ae65"
          stroke="#664b33"
          strokeWidth="2.5"
        />
        <circle
          cx={supportX}
          cy={supportY}
          r="15"
          fill="#27776e"
          stroke="#ffe0a2"
          strokeWidth="2.5"
        />
        <path
          d={
            'M' +
            (supportX - 5) +
            ' ' +
            (supportY - 4) +
            'l5-4 5 4m-10 8 5 4 5-4'
          }
          fill="none"
          stroke="#fff4cc"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle
          cx={supportX}
          cy={supportY}
          r="39"
          fill="transparent"
          data-brook-grasp=""
        />
      </g>
    </svg>
  );
}
