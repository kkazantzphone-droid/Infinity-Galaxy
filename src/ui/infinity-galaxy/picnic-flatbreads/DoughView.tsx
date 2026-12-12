import { memo, useId } from 'react';
import { width, type Shape, type Sheet, type Cutter } from './dough';
import { outlinePath } from './cutters';
import { surfacePath } from './surface';
import flour from './flour.webp';
export const DoughView = memo(function DoughView({
  sheet,
  only,
  shape,
  cut,
}: {
  sheet: Sheet;
  only?: number[];
  shape: Shape;
  cut?: Cutter;
}) {
  const crop = only ? new Set(only) : undefined,
    id = useId(),
    base = cut ? outlinePath(shape, cut) : surfacePath(sheet, 0.12);
  const tones =
    shape === 'leaf'
      ? ['#e5ad68', '#eec586', '#f7da99', '#fbe4af']
      : ['#dea878', '#efc894', '#f5d6a5', '#f8e1ae'];
  const transform = cut
    ? 'translate(' +
      (cut.x + 0.5) +
      ' ' +
      (cut.y + 0.5) +
      ') rotate(' +
      cut.quarter * 90 +
      ')'
    : undefined;
  return (
    <g>
      <defs>
        <clipPath id={id + 'edge'}>
          <path d={base} />
        </clipPath>
        <pattern
          id={id + 'crumb'}
          width="3.3"
          height="3.3"
          patternUnits="userSpaceOnUse"
        >
          <image href={flour} width="3.3" height="3.3" />
        </pattern>
      </defs>
      <path
        d={base}
        fill={tones[0]}
        data-bread-depth="0.12"
        stroke="#996131"
        strokeWidth=".15"
        strokeLinejoin="round"
      />
      <g clipPath={'url(#' + id + 'edge)'}>
        {[0.7, 1.52, 2.4].map((h, i) => (
          <path
            key={h}
            d={surfacePath(sheet, h)}
            data-bread-depth={h}
            fill={tones[i + 1]}
          />
        ))}
        <path
          d={base}
          fill={'url(#' + id + 'crumb)'}
          opacity=".34"
          style={{ mixBlendMode: 'soft-light' }}
        />
        {sheet.berry.map((mass, i) => {
          const v = sheet.dough[i] ?? 0;
          if ((crop && !crop.has(i)) || v < 0.23 || mass / v < 0.075)
            return null;
          const x = (i % width) + 0.32 + 0.1 * (i % 4),
            y = Math.floor(i / width) + 0.35 + 0.08 * (i % 5);
          return (
            <g
              key={i}
              data-bread-fleck={i}
              transform={
                'translate(' +
                x +
                ' ' +
                y +
                ') rotate(' +
                ((i * 49) % 180) +
                ')'
              }
            >
              <ellipse
                rx={0.12 + (0.22 * mass) / v}
                ry={0.1 + (0.15 * mass) / v}
                fill={shape === 'leaf' ? '#774b60' : '#a44b51'}
                opacity=".35"
              />
              <path
                d="M-.14-.03q.04-.16.16-.11.13-.03.15.07-.02.13-.14.15-.15-.02-.17-.11Z"
                fill={shape === 'leaf' ? '#745064' : '#984852'}
              />
              <path d="m-.082-.04.09-.03" stroke="#efcb9e" strokeWidth=".043" />
            </g>
          );
        })}
        {cut && (
          <g
            transform={transform}
            data-bread-imprint={shape}
            stroke="#ad712f"
            fill="none"
            strokeWidth=".09"
            strokeLinecap="round"
          >
            {shape === 'leaf' ? (
              <path d="M-2.46 2Q-.7.1 2.3-1.42M-1.47 1l-.25-1.55M-.56.28-.7-1.1M.46-.4l.35-1.02M-1.47 1l1.18.35M-.29.17l1.36.46M.99-.7l.86.13" />
            ) : (
              <>
                <path d="M-.92-.05Q.10-.48 1.38-.71Q.49.72-.78.7Q-1.2.52-.92-.05Zm.15.34Q.14.20.73-.2M-2.42-.67l.43.1" />
                <circle
                  cx="-1.7"
                  cy="-.99"
                  r=".13"
                  fill="#604632"
                  stroke="none"
                />
              </>
            )}
          </g>
        )}
      </g>
      <path
        d={base}
        stroke="#d39854"
        fill="none"
        strokeWidth=".08"
        pointerEvents="none"
      />
    </g>
  );
});
