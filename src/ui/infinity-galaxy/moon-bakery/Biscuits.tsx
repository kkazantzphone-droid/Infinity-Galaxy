import { useId } from 'react';
import { colour, outline } from './bake';
import type { Biscuit, Point, Shape } from './bake';
export function BiscuitArt({
  b,
  p,
  rotation = 0,
  scale = 1,
  depth = 1,
  selected = false,
}: {
  b: Biscuit;
  p: Point;
  rotation?: number;
  scale?: number;
  depth?: number;
  selected?: boolean;
}) {
  const clip = useId();
  return (
    <g
      data-bake-biscuit={b.shape}
      data-bake-status={b.status}
      data-bake-slot={b.slot ?? undefined}
      data-bake-plate={b.plate ?? undefined}
      transform={`translate(${p.x} ${p.y}) scale(${scale} ${scale * depth}) rotate(${rotation})`}
    >
      <defs>
        <clipPath id={clip}>
          <path d={outline[b.shape]} />
        </clipPath>
      </defs>
      {selected && (
        <circle
          r="33"
          stroke="#ffe597"
          strokeWidth="2"
          fill="none"
          strokeDasharray="4.3 5"
        />
      )}
      <path
        d={outline[b.shape]}
        transform="translate(0 3)"
        fill="#765233"
        stroke="#654b35"
        strokeWidth="2.1"
      />
      <g clipPath={`url(#${clip})`}>
        {(['left', 'right'] as const).map((half, i) => (
          <g key={half}>
            <path
              data-bake-half={half}
              data-bake-heat={b[half]}
              d={i ? 'M0 -36H36V36H0Z' : 'M-36 -36H0V36H-36Z'}
              fill={colour(b[half])}
            />
            <circle
              data-bake-sample={half}
              cx={i ? 14 : -14}
              cy="0"
              r=".65"
              fill="#b08661"
            />
            {b[half] >= 2 && (
              <path
                d={
                  i
                    ? 'M5 -17l2 -1m6 15 1 1m5 -9 1 1m-13 22 2 0'
                    : 'M-20 1l2 -1m5 -12 1 0m-8 22 1 1m10 3 2 -1'
                }
                stroke="#9e6843"
                strokeWidth="1.8"
                strokeLinecap="round"
                fill="none"
              />
            )}
            {b[half] >= 4.3 && (
              <path
                d={
                  i
                    ? 'M9 -11l1 1m7 -6 1 0m-12 20 1 -1m12 -8 1 1'
                    : 'M-18 6l1 1m5 7 1 -1m2 -15 2 -1m-14 -1 1 -1'
                }
                stroke="#885338"
                strokeWidth="2.1"
                strokeLinecap="round"
                fill="none"
              />
            )}
            {b[half] >= 8.4 && (
              <path
                d={
                  i
                    ? 'M4 -16l5 8 -3 4 9 5m-9 -5 -5 1'
                    : 'M-21 -12l10 8 -4 6 8 8m-8 -8 -6 2'
                }
                stroke="#4d342d"
                strokeWidth="2.4"
                fill="none"
              />
            )}
          </g>
        ))}
        <path
          d={outline[b.shape]}
          transform="scale(.88)"
          stroke="#d7a268"
          strokeOpacity=".6"
          strokeWidth="1"
          fill="none"
        />
      </g>
      <path
        data-bake-outline=""
        d={outline[b.shape]}
        fill="none"
        stroke="#805733"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
    </g>
  );
}
export function Crumbs({
  crumbs,
  window,
}: {
  crumbs: readonly Shape[];
  window: boolean;
}) {
  return (
    <g>
      {crumbs.map((shape, i) => {
        const x = window ? 193 + ((i * 49) % 318) : 151 + ((i * 9) % 33),
          y = window ? 298 + (i % 2) * 5 : 353 - (i % 3) * 3;
        return (
          <g
            key={i}
            data-bake-crumb={i}
            data-bake-origin={shape}
            transform={`translate(${x} ${y})`}
          >
            {[
              [0, 0, 0.24],
              [8, -4, 0.14],
              [-7, -1, 0.13],
            ].map(([dx, dy, k], j) => (
              <path
                key={j}
                d={outline.star}
                transform={`translate(${dx} ${dy}) scale(${k})`}
                fill="#e1ae65"
                stroke="#92623e"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            ))}
          </g>
        );
      })}
    </g>
  );
}
