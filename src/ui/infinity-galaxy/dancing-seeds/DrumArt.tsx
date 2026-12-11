import type { Drum, Frame, Scoop } from './membrane';
import { field, modes, SIZE } from './membrane';
import beetle from './beetle.webp';

export function Badge({ drum }: { drum: Drum }) {
  return (
    <g>
      {drum === 'acorn' ? (
        <>
          <path
            d="M-8-4Q-7 8 0 11Q9 5 8-4Z"
            fill="#ecaa4a"
            stroke="#573827"
            strokeWidth="1.6"
          />
          <path d="M-10-3Q-9-11 0-10Q9-11 10-3Z" fill="#85502b" />
          <path
            d="M0-10q0-5 4-6"
            fill="none"
            stroke="#582e1d"
            strokeWidth="2.5"
          />
        </>
      ) : (
        <>
          <path d="M0-3q3-10 10-9q-3 8-10 9" fill="#789d5a" />
          {[
            [-5, 0],
            [4, 0],
            [0, 6],
          ].map(([x, y]) => (
            <circle
              key={x}
              cx={x}
              cy={y}
              r="5.6"
              fill="#dc6880"
              stroke="#703752"
              strokeWidth="1.3"
            />
          ))}
        </>
      )}
    </g>
  );
}
export function Target({ drum }: { drum: Drum }) {
  return (
    <g strokeLinecap="round">
      <rect
        x="-32"
        y="-32"
        width="64"
        height="64"
        rx="8"
        fill="#263e47"
        stroke="#d7a65a"
        strokeWidth="4"
      />
      <path
        d={drum === 'acorn' ? 'M-22 0H22' : 'M-20 21 20-21'}
        stroke={drum === 'acorn' ? '#ffcd72' : '#ffb2b1'}
        strokeWidth="7"
        strokeDasharray=".5 6"
        fill="none"
      />
      <g transform="translate(0 43)">
        <Badge drum={drum} />
      </g>
    </g>
  );
}
export function ScoopArt({ scoop }: { scoop: Scoop }) {
  return (
    <g>
      {[
        [0, -6],
        [-7, 1],
        [7, 2],
        [-2, 7],
      ].map(([x, y], i) => (
        <ellipse
          key={i}
          cx={x}
          cy={y}
          rx={scoop === 'gold' ? 3 : 4}
          ry={scoop === 'gold' ? 6 : 4.2}
          fill={scoop === 'gold' ? '#f8c667' : '#f79d99'}
          stroke="#6b4537"
          strokeWidth="1"
          transform={'rotate(' + i * 43 + ' ' + x + ' ' + y + ')'}
        />
      ))}
    </g>
  );
}
const mat = '#344b53';
export function DrumArt({
  drum,
  scoop,
  frame,
  active = false,
  cue = false,
  moving = false,
  guide = false,
}: {
  drum: Drum;
  scoop: Scoop;
  frame: Frame;
  active?: boolean;
  cue?: boolean;
  moving?: boolean;
  guide?: boolean;
}) {
  const { foot, grains, pulse } = frame,
    x = foot.u * SIZE,
    y = foot.v * SIZE,
    mix = modes(foot);
  const intensity = Math.hypot(mix.a, mix.b),
    wave = moving ? Math.sin(pulse * 0.97) : 0;
  const preferred =
    drum === 'acorn'
      ? ([
          [0.5, 0.25],
          [0.5, 0.75],
          [0.25, 0.5],
          [0.75, 0.5],
        ] as const)
      : ([
          [0.25, 0.25],
          [0.75, 0.25],
          [0.25, 0.75],
          [0.75, 0.75],
        ] as const);
  const [tu, tv] = preferred.reduce((near, point) =>
    Math.hypot(point[0] - foot.u, point[1] - foot.v) <
    Math.hypot(near[0] - foot.u, near[1] - foot.v)
      ? point
      : near,
  );
  const dx = (tu - foot.u) * SIZE,
    dy = (tv - foot.v) * SIZE,
    length = Math.max(16, Math.hypot(dx, dy)),
    angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <g
      data-seed-board={drum}
      data-seed-scoop={scoop}
      data-pulse={pulse}
      data-mode-a={mix.a}
      data-mode-b={mix.b}
    >
      <rect
        x="-12"
        y="-11"
        width="292"
        height="295"
        rx="14"
        fill="#483424"
        stroke="#302a27"
        strokeWidth="4"
      />
      <rect
        x="-8"
        y="-8"
        width="284"
        height="284"
        rx="11"
        fill="#bb8650"
        stroke="#e1ae6d"
        strokeWidth="3"
      />
      <rect
        width={SIZE}
        height={SIZE}
        rx="3"
        fill={mat}
        stroke="#735037"
        strokeWidth="3"
      />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={'rotate(' + i * 90 + ' 134 134)'}>
          <path d="M8 -4H258" stroke="#e8bd7e" opacity=".8" />
          {[27, 82, 134, 188, 241].map((t) => (
            <circle key={t} cx={t} cy="-4" r="2" fill="#75502e" />
          ))}
        </g>
      ))}
      {Array.from({ length: 11 }, (_, i) => {
        const v = (i + 1) / 12;
        return (
          <path
            key={i}
            data-seed-skin=""
            d={Array.from({ length: 29 }, (_, j) => {
              const u = j / 28;
              return (
                (j ? 'L' : 'M') +
                (u * SIZE).toFixed(2) +
                ' ' +
                (v * SIZE - wave * field({ u, v }, mix).w * 5).toFixed(2)
              );
            }).join(' ')}
            fill="none"
            stroke="#98adb0"
            opacity={moving ? 0.26 : 0.1}
            strokeWidth="1.4"
          />
        );
      })}
      {grains.map((g, i) => {
        const px = g.u * SIZE,
          py = g.v * SIZE,
          h = moving
            ? Math.abs(Math.sin(pulse * 0.93 + i * 2.731)) * g.hop * 8
            : 0,
          ink =
            scoop === 'gold'
              ? i % 4 === 0
                ? '#ffe9a7'
                : '#ffc35e'
              : i % 4 === 0
                ? '#ffceb0'
                : '#ff8b91';
        return (
          <g key={i} data-seed-grain={i} data-u={g.u} data-v={g.v} data-hop={h}>
            <ellipse
              data-seed-shadow=""
              cx={px}
              cy={py + 1.6}
              rx="3.3"
              ry="1.45"
              fill="#1d3039"
              opacity=".75"
            />
            <g
              transform={
                'translate(' +
                px +
                ' ' +
                (py - h) +
                ') rotate(' +
                (((i * 37) % 175) - 85) +
                ')'
              }
            >
              <ellipse
                data-seed-kernel=""
                rx={scoop === 'gold' ? 2.32 : 3.18}
                ry={scoop === 'gold' ? 4.15 : 3.2}
                fill={ink}
                stroke="#713f32"
                strokeWidth=".65"
              />
              <path
                d={scoop === 'gold' ? 'M-.45-2v3' : 'M-1.6-.6q.4-1.2 1.3-1.1'}
                fill="none"
                stroke={scoop === 'gold' ? '#ad763b' : '#ffe6c3'}
                strokeWidth="1"
                strokeLinecap="round"
              />
            </g>
          </g>
        );
      })}
      <g
        data-seed-beetle=""
        data-u={foot.u}
        data-v={foot.v}
        transform={'translate(' + x + ' ' + y + ')'}
      >
        {moving && intensity > 0.001 && (
          <ellipse
            cx="0"
            cy="0"
            rx={6 + Math.abs(wave) * 7}
            ry={3 + Math.abs(wave) * 3.5}
            fill="none"
            stroke="#8cdee0"
            strokeWidth="1.9"
          />
        )}
        <path d="M0-17 0 0" stroke="#745130" strokeWidth="5" />
        <ellipse
          data-seed-contact=""
          cx="0"
          cy="0"
          rx="4"
          ry="2.8"
          fill="#ffd47f"
          stroke="#6f502e"
          strokeWidth="1.5"
        />
        <image
          data-seed-bug-art=""
          href={beetle}
          x="-26"
          y="-54"
          width="52"
          height="54"
          transform={'rotate(' + (moving ? wave * 3.4 : 0) + ' 0 -18)'}
        />
        {active && (
          <rect
            data-seed-grip=""
            x="-48"
            y="-66"
            width="96"
            height="96"
            rx="42"
            fill="transparent"
          />
        )}
      </g>
      {cue && (
        <g
          data-seed-cue=""
          transform={
            'translate(' + x + ' ' + (y - 18) + ') rotate(' + angle + ')'
          }
          pointerEvents="none"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={'M10 0H' + (length - 3)} stroke="#233d44" strokeWidth="8" />
          <path
            d={'M10 0H' + (length - 3)}
            stroke="#ffe8a3"
            strokeWidth="4.3"
            strokeDasharray="2 7"
          />
          <path
            d={'M' + (length - 11) + ' -7l10 7-10 7'}
            stroke="#55381e"
            strokeWidth="8"
          />
          <path
            d={'M' + (length - 11) + ' -7l10 7-10 7'}
            stroke="#ffe8a3"
            strokeWidth="4.2"
          />
        </g>
      )}
      {guide && (
        <g transform="translate(-60 187)">
          <Target drum={drum} />
        </g>
      )}
    </g>
  );
}
