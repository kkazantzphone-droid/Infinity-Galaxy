import { useId } from 'react';
import {
  contact,
  frameAt,
  gates,
  gauge,
  palette,
  reached,
  roll,
  sides,
  type Frame,
  type Garden,
  type Ink,
  type Print,
} from './axle';
import sunflower from './sun.webp';
import bluebells from './bell.webp';
import grain from './wood.webp';
export function Motif({ ink }: { ink: Ink }) {
  if (ink === 'leaf')
    return (
      <path
        d="M-5 0Q-1-6 5-1Q2 4-5 0Z M-3 .2 3-.8"
        strokeWidth=".7"
        strokeLinejoin="round"
      />
    );
  if (ink === 'dots')
    return (
      <g>
        <circle cx="-2.7" cy="-.5" r="2" />
        <circle cx="2.3" cy="1" r="1.7" />
        <circle cx="1" cy="-2" r="1.1" />
      </g>
    );
  if (ink === 'flower')
    return <path d="M0-1Q-5-7-3-.5Q-8 3-2 2Q-1 7 1 2Q7 6 4 0Q5-5 0-1Z" />;
  return <path d="M-4-3Q4-1 1 4Q8 2 4-3Q1-6-4-3Z" />;
}
export function Flower({ garden }: { garden: Garden }) {
  return garden === 'sun' ? (
    <g>
      {Array.from({ length: 10 }, (_, i) => (
        <ellipse
          key={i}
          cx="0"
          cy="-10"
          rx="4"
          ry="7.5"
          transform={'rotate(' + i * 36 + ')'}
          fill={i % 2 ? '#faca4d' : '#edaa26'}
          stroke="#a66429"
          strokeWidth="1"
        />
      ))}
      <circle r="7" fill="#79502e" />
      <circle cx="-1" cy="-1" r="3" fill="#ac7636" />
    </g>
  ) : (
    <g>
      <path
        d="M-7 11Q-8-11 0-14Q7-16 11-7"
        fill="none"
        stroke="#43744f"
        strokeWidth="3.3"
      />
      <path
        d="M-9-5Q-14-2-12 5l-3 3q4 2 7-1q2 2 5 0l-2-3q1-8-4-9Z"
        fill="#8791cb"
        stroke="#535984"
        strokeWidth="1.4"
      />
      <path
        d="M8-9Q2-5 4 2l-3 4q4 2 7-1q4 3 8 0l-3-4q2-9-5-10Z"
        fill="#b9a2d8"
        stroke="#66618f"
        strokeWidth="1.4"
      />
    </g>
  );
}
function Machine({ pose, active }: { pose: Frame; active: boolean }) {
  const uid = useId(),
    pat = 'roller-wood' + uid;
  const { x, y, h, phase, rig } = pose,
    W = gauge(rig),
    tilt = Math.atan2(rig.right.radius - rig.left.radius, 52);
  const hubs = {
    left: -W / 2 - rig.left.radius * Math.sin(tilt),
    right: W / 2 - rig.right.radius * Math.sin(tilt),
  };
  const r1 = rig.left.radius - 3,
    r2 = rig.right.radius - 3,
    yl = hubs.left,
    yr = hubs.right;
  const profile =
    'M' +
    -r1 +
    ' ' +
    yl +
    'L' +
    -r2 +
    ' ' +
    yr +
    'H' +
    r2 +
    'L' +
    r1 +
    ' ' +
    yl +
    'Z';
  return (
    <g
      data-roller-machine=""
      data-x={x}
      data-y={y}
      data-heading={h}
      data-phase={phase}
      transform={
        'translate(' + x + ' ' + y + ') rotate(' + (h * 180) / Math.PI + ')'
      }
    >
      <defs>
        <pattern id={pat} patternUnits="userSpaceOnUse" width="56" height="56">
          <image href={grain} width="56" height="56" />
        </pattern>
      </defs>
      <ellipse
        cx="3"
        cy="3"
        rx={Math.max(r1, r2) + 3}
        ry={W / 2 + 8}
        fill="#55432e"
        opacity=".22"
      />
      <path
        d={'M0 ' + (yl - 12) + 'V' + (yr + 12)}
        stroke="#4f3d37"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        d={'M-.9 ' + (yl - 12) + 'V' + (yr + 12)}
        stroke="#b48b54"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d={profile}
        fill={'url(#' + pat + ')'}
        stroke="#75502f"
        strokeWidth="2"
      />
      {Array.from({ length: 14 }, (_, i) => {
        const a = phase + (i * Math.PI * 2) / 14;
        if (Math.cos(a) <= 0) return null;
        return (
          <path
            key={i}
            data-roller-ridge={i}
            d={
              'M' +
              r1 * Math.sin(a) +
              ' ' +
              yl +
              'L' +
              r2 * Math.sin(a) +
              ' ' +
              yr
            }
            stroke={i % 2 ? '#815332' : '#ffe3a2'}
            strokeWidth={i % 2 ? 1.8 : 1.6}
            opacity={0.5 + 0.45 * Math.cos(a)}
          />
        );
      })}
      {sides.map((side) => {
        const rim = rig[side],
          cy = side === 'left' ? -W / 2 : W / 2,
          hub = hubs[side];
        return (
          <g
            key={side}
            data-roller-rim={side}
            data-radius={rim.radius}
            data-ink={rim.ink}
          >
            <rect
              x={-rim.radius}
              y={hub - 4.1}
              width={rim.radius * 2}
              height="8.2"
              rx="3.6"
              fill={palette[rim.ink]}
              stroke="#5a4538"
              strokeWidth="1.7"
            />
            <path
              d={
                'M' +
                (-rim.radius + 3) +
                ' ' +
                (hub - 2) +
                'H' +
                (rim.radius - 3)
              }
              stroke="#fae6b6"
              opacity=".8"
              strokeWidth="1.2"
            />
            <g transform={'translate(0 ' + hub + ') scale(.85)'} fill="#fff3cd">
              <Motif ink={rim.ink} />
            </g>
            <circle
              data-roller-contact={side}
              cx="0"
              cy={cy}
              r="1.3"
              fill="#f3d09a"
            />
          </g>
        );
      })}
      {active && (
        <rect
          data-roller-grip="body"
          x="-46"
          y="-49"
          width="92"
          height="98"
          rx="23"
          fill="transparent"
        />
      )}
    </g>
  );
}
function InkPaths({ p, index }: { p: Print; index: number }) {
  return (
    <g>
      {sides.map((side) => {
        const chunks: { ink: Ink; d: string }[] = [];
        let current: { ink: Ink; d: string } | null = null;
        for (let i = 0; i <= index; i++) {
          const f = frameAt(p, i),
            pt = contact(f, side),
            coord = pt.x.toFixed(3) + ' ' + pt.y.toFixed(3);
          if (!current || f.fitted) {
            current = { ink: f.rig[side].ink, d: 'M' + coord };
            chunks.push(current);
          } else current.d += 'L' + coord;
        }
        return (
          <g key={side}>
            {chunks.map((chunk, i) => (
              <path
                key={i}
                data-roller-track={side}
                data-ink={chunk.ink}
                d={chunk.d}
                stroke={palette[chunk.ink]}
                fill="none"
                strokeWidth="2.25"
                opacity=".82"
                strokeLinecap="round"
              />
            ))}
          </g>
        );
      })}
      {p.frames.slice(0, index + 1).flatMap((f, i) =>
        f.marks.map((m) => (
          <g
            key={i + '-' + m.side + '-' + m.tooth}
            data-roller-stamp={m.side}
            data-ink={m.ink}
            data-tooth={m.tooth}
            data-x={m.x}
            data-y={m.y}
            transform={
              'translate(' +
              m.x +
              ' ' +
              m.y +
              ') rotate(' +
              (m.h * 180) / Math.PI +
              ')'
            }
            fill={palette[m.ink]}
            stroke={palette[m.ink]}
            strokeWidth=".35"
          >
            <Motif ink={m.ink} />
          </g>
        )),
      )}
    </g>
  );
}
export function RollerArt({
  garden,
  print,
  index,
  active = false,
  cue = false,
}: {
  garden: Garden;
  print: Print;
  index: number;
  active?: boolean;
  cue?: boolean;
}) {
  const pose = frameAt(print, index),
    hit = reached(garden, pose),
    direction = print.edge ? -1 : 1;
  const arrow = Array.from({ length: 15 }, (_, i) =>
    roll(pose, i * 6 * direction),
  );
  const tip = roll(pose, 84 * direction);
  const line = arrow
    .map((q, i) => (i ? 'L' : 'M') + q.x.toFixed(2) + ' ' + q.y.toFixed(2))
    .join(' ');

  return (
    <g data-roller-board={garden} data-index={index}>
      <image
        href={garden === 'sun' ? sunflower : bluebells}
        x="0"
        y="0"
        width="600"
        height="400"
        data-roller-art={garden}
        pointerEvents="none"
      />
      {gates[garden].map((pt, i) => (
        <g
          key={i}
          data-roller-goal={i}
          transform={'translate(' + pt.x + ' ' + pt.y + ')'}
        >
          <ellipse
            rx="29"
            ry="29"
            fill={hit === i ? '#eed69b' : '#f4e3b8'}
            fillOpacity=".52"
            stroke={garden === 'sun' ? '#af8033' : '#7b729b'}
            strokeDasharray="3 5"
            strokeWidth="2.4"
          />
          <g transform="translate(0 -10) scale(1.05)">
            <Flower garden={garden} />
          </g>
          <path
            d="M0 5q-1 10-10 15q1-11 10-15m0 0q1 7 12 8q-5-8-12-8"
            fill="#70935c"
          />
        </g>
      ))}
      <InkPaths p={print} index={index} />
      <Machine pose={pose} active={active} />
      {cue && (
        <g
          data-roller-cue=""
          pointerEvents="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          <path d={line} stroke="#79552d" strokeWidth="8" />
          <path
            d={line}
            stroke="#fff1a7"
            strokeWidth="4.3"
            strokeDasharray="2 7"
          />
          <g
            transform={
              'translate(' +
              tip.x +
              ' ' +
              tip.y +
              ') rotate(' +
              ((tip.h * 180) / Math.PI + (direction < 0 ? 180 : 0)) +
              ')'
            }
          >
            <path d="M-12-9 0 0-12 9" stroke="#79552d" strokeWidth="8" />
            <path d="M-12-9 0 0-12 9" stroke="#fff1a7" strokeWidth="4.3" />
          </g>
        </g>
      )}
    </g>
  );
}
export function Swatches({ p }: { p: Print }) {
  const f =
    p.frames.findLast((frame) => frame.marks.length > 0) ?? frameAt(p, 0);
  return (
    <g>
      {sides.map((s, i) => (
        <g key={s} transform={'translate(' + (i === 0 ? -14 : 14) + ' 0)'}>
          <circle r="13" fill="#ffeecc" stroke="#ac8951" strokeWidth="2" />
          <g
            data-roller-swatch={s}
            transform={'scale(1.75) rotate(' + (f.flipped ? 180 : 0) + ')'}
            fill={palette[f.rig[s].ink]}
          >
            <Motif ink={f.rig[s].ink} />
          </g>
        </g>
      ))}
    </g>
  );
}
