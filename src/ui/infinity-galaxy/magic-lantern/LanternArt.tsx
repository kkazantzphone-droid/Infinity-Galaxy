import { useId } from 'react';
import {
  axis,
  marks,
  objectX,
  projection,
  rays,
  screen,
  type Setup,
  type Slide,
  type State,
} from './optics';
import turtle from './turtle.webp';
import seahorse from './seahorse.webp';
import glass from './lens.webp';
import lamp from './lamp.webp';
const speciesArt = { turtle, seahorse };
export function Animal({ slide }: { slide: Slide }) {
  return <img src={speciesArt[slide]} alt="" draggable={false} />;
}
function Picture({
  slide,
  setup,
  x,
  y,
  id,
}: {
  slide: Slide;
  setup: Setup;
  x: number;
  y: number;
  id: string;
}) {
  const p = projection(slide, setup),
    size = 76 * p.scale;
  return (
    <g
      data-lens-projection={slide}
      data-scale={p.scale}
      data-spread={p.spread}
      data-angle={p.angle}
      transform={'translate(' + x + ' ' + y + ')'}
    >
      <defs>
        <filter
          id={id}
          x="-100%"
          y="-100%"
          width="300%"
          height="300%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation={p.spread * 0.78} />
        </filter>
      </defs>
      <image
        href={speciesArt[slide]}
        x={-size / 2}
        y={-size / 2}
        width={size}
        height={size}
        transform={'rotate(' + p.angle + ')'}
        filter={'url(#' + id + ')'}
      />
    </g>
  );
}
export function LanternArt({
  s,
  favourite,
}: {
  s: State;
  favourite: Slide | null;
}) {
  const id = useId(),
    setup = s.setups[s.slide],
    editing = s.phase === 'bench';
  if (s.phase === 'nursery')
    return (
      <>
        {(['turtle', 'seahorse'] as const).map((slide, i) => {
          const kept = s.earned[slide];
          if (!kept) return null;
          const x = i === 0 ? 245 : 443,
            bright = !favourite || favourite === slide;
          return (
            <g
              key={slide}
              data-lens-keepsake={slide}
              data-u={kept.u}
              data-scale={projection(slide, kept).scale}
              data-angle={projection(slide, kept).angle}
              data-illuminated={bright}
              opacity={bright ? 1 : 0.27}
            >
              <ellipse
                cx={x}
                cy="175"
                rx="98"
                ry="92"
                fill={i === 0 ? '#d0f0ca' : '#ffe6c0'}
                opacity=".46"
              />
              <Picture
                slide={slide}
                setup={kept}
                x={x}
                y={173}
                id={id + slide}
              />
            </g>
          );
        })}
      </>
    );
  const x = objectX[s.slide],
    lx = x + setup.u,
    [upper, lower] = rays(s.slide, setup);
  return (
    <>
      <defs>
        <clipPath id={id + 'cloth'}>
          <rect x="417" y="93" width="184" height="198" rx="4" />
        </clipPath>
      </defs>
      <path
        d="M56 291q170-3 351 0l-4 12H56Z"
        fill="#9d7052"
        stroke="#674a3a"
        strokeWidth="2"
      />
      <path
        d="M62 294h336"
        stroke="#f6ce83"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {marks(s.slide).map((u, i) => (
        <g key={i} transform={'translate(' + (x + u) + ' 293)'}>
          <circle r="4.3" fill="#253e50" stroke="#f6d794" strokeWidth="1.7" />
          {s.result === 'blur' && (
            <path
              d="m-4 10 4-5 4 5"
              fill="none"
              stroke="#ffedb3"
              strokeWidth="2.5"
            />
          )}
        </g>
      ))}
      <rect
        x="409"
        y="85"
        width="199"
        height="215"
        rx="7"
        fill="#b78045"
        stroke="#64462f"
        strokeWidth="3"
      />
      <rect x="416" y="93" width="185" height="198" rx="4" fill="#ede5be" />
      <path
        d="M404 84h209m-209 217h209"
        stroke="#dcab6b"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <g clipPath={'url(#' + id + 'cloth)'}>
        <Picture
          slide={s.slide}
          setup={setup}
          x={508}
          y={192}
          id={id + 'focus'}
        />
      </g>
      <image href={lamp} x="15" y={axis - 63} width="67" height="81" />
      <path
        d={
          'M70 ' +
          (axis - 5) +
          'L' +
          x +
          ' ' +
          (axis - 21) +
          'v42L70 ' +
          (axis + 5) +
          'Z'
        }
        fill="#ffdf8d"
        opacity=".4"
      />
      <g
        data-lens-slide-frame=""
        transform={'translate(' + x + ' ' + axis + ')'}
      >
        <path
          d="M0 16v47m-14 3h28"
          fill="none"
          stroke="#ba9157"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <rect
          x="-20"
          y="-25"
          width="40"
          height="50"
          rx="4"
          fill="#f3e7be"
          stroke="#bd8655"
          strokeWidth="4"
        />
        <image
          href={speciesArt[s.slide]}
          x="-17"
          y="-20"
          width="34"
          height="40"
          transform={setup.turned ? 'rotate(180)' : undefined}
        />
        {editing && (
          <g transform="translate(-1 -44)">
            <circle r="12" fill="#1c424b" stroke="#f3d996" strokeWidth="2" />
            <path
              d="M-6 2a6 6 0 1 1 5 4M-7-3v6h6"
              fill="none"
              stroke="#ffe0a2"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </g>
      <path
        d={
          'M' +
          x +
          ' ' +
          (upper[0]?.y ?? axis) +
          'L' +
          lx +
          ' ' +
          (axis - 32) +
          'L' +
          screen +
          ' ' +
          (upper[2]?.y ?? axis) +
          'L' +
          screen +
          ' ' +
          (lower[2]?.y ?? axis) +
          'L' +
          lx +
          ' ' +
          (axis + 32) +
          'Z'
        }
        fill="#ffdb8d"
        opacity=".18"
      />
      {[upper, lower].map((points, i) => (
        <polyline
          key={i}
          data-lens-ray={i === 0 ? 'upper' : 'lower'}
          points={points.map((q) => q.x + ',' + q.y).join(' ')}
          fill="none"
          stroke={i === 0 ? '#a1f2de' : '#ffd893'}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      ))}
      <g
        data-lens-glass=""
        data-u={setup.u}
        transform={'translate(' + lx + ' ' + axis + ')'}
      >
        <image
          href={glass}
          x="-22"
          y="-44"
          width="44"
          height="108"
          preserveAspectRatio="none"
        />
        {editing && (
          <g data-lens-grip="" transform="translate(0 74)">
            <rect
              x="-28"
              y="-13"
              width="56"
              height="26"
              rx="13"
              fill="#294957"
              stroke="#ffe5ab"
              strokeWidth="2.5"
            />
            <path
              d="M-17 0h34m-25-6-9 6 9 6m16-12 9 6-9 6"
              fill="none"
              stroke="#ffdf94"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </g>
      <g aria-hidden="true">
        <path
          d={'M' + screen + ' ' + (axis - 78) + 'v130'}
          stroke="#485d5d"
          strokeWidth="2"
        />
        {[upper, lower].map((pts, i) => (
          <circle
            key={i}
            cx={screen}
            cy={pts[2]?.y}
            r="3.1"
            fill={i === 0 ? '#47b29b' : '#e49c45'}
          />
        ))}
      </g>
    </>
  );
}
