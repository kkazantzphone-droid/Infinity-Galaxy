import { useId } from 'react';
import {
  carts,
  frame,
  left,
  length,
  section,
  top,
  water,
  type Board,
  type Folds,
  type P,
  type Rib,
  type Scene,
} from './paper';
import berries from './berries.webp';
import flowers from './flowers.webp';
import peony from './peony.webp';
import swallow from './swallow.webp';
import creek from './creek.webp';
import gardens from './gardens.webp';
const papers = [peony, swallow] as const;
const loads = [berries, flowers] as const;
const points = (list: P[]) =>
  list.map((p) => p.x.toFixed(2) + ' ' + p.y.toFixed(2)).join(' L');
const fractions = Array.from({ length: 41 }, (_, i) => i / 40);
const ribColors = ['#be4739', '#146c80', '#8a582c'] as const;
export function Rail({
  scene,
  folds,
  pattern,
  progress,
  wet = false,
  grip = false,
}: {
  scene: Scene;
  folds: Folds;
  pattern: Scene;
  progress: number;
  wet?: boolean;
  grip?: boolean;
}) {
  const stamp = 'jia' + useId().replace(/[^a-zA-Z0-9]/g, ''),
    f = frame(scene, folds, progress),
    l = length(scene),
    x0 = left(scene),
    zFront = f.edge.at(-1)?.x ?? 0;
  const project = (t: number, p: P, at = f.at(t)): P => ({
    x: x0 + l * t + (p.x - zFront) * 0.43,
    y: top + at + p.y + (p.x - zFront) * 0.28,
  });
  const spec = carts[scene];
  const deepest = f.edge.reduce((a, b) => (a.y > b.y ? a : b)),
    ripple = project(f.which, deepest, water(scene) - top - deepest.y);
  return (
    <g
      data-jia-rail={scene}
      data-jia-print={pattern}
      data-jia-rigid={f.rigid}
      data-jia-clear={f.clearance}
      data-jia-folds={folds.join(',')}
      data-jia-position={progress}
    >
      <defs>
        <pattern
          id={stamp}
          patternUnits="userSpaceOnUse"
          width="166"
          height="52"
        >
          <image
            href={papers[pattern]}
            width="166"
            height="52"
            preserveAspectRatio="none"
          />
        </pattern>
      </defs>
      <g
        fill="#975b32"
        stroke="#67432a"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <path d={'M0 ' + (top - 6) + 'h' + (x0 + 2) + 'v9H0Z'} />
        <path
          d={
            'M' +
            (x0 + l - 2) +
            ' ' +
            (top - 6) +
            'H450v9h-' +
            (450 - x0 - l + 2) +
            'Z'
          }
        />
      </g>
      {f.edge.slice(0, -1).map((a, i) => {
        const b = f.edge[i + 1] ?? a,
          path =
            'M' +
            points([
              ...fractions.map((x) => project(x, a)),
              ...fractions.toReversed().map((x) => project(x, b)),
            ]) +
            'Z';
        return (
          <g key={i} data-jia-panel={i}>
            <path
              d={path}
              fill={'url(#' + stamp + ')'}
              stroke={pattern === 0 ? '#266a64' : '#9a743c'}
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d={path}
              fill={i % 2 === 0 ? '#3e2d3e' : '#ffeba1'}
              opacity={i % 2 === 0 ? '.21' : '.12'}
            />
            <path
              d={'M' + points(fractions.map((x) => project(x, a)))}
              fill="none"
              stroke="#fff1b0"
              strokeWidth="1.5"
            />
          </g>
        );
      })}
      <path
        data-jia-near-edge=""
        d={'M' + points(fractions.map((x) => project(x, { x: zFront, y: 0 })))}
        fill="none"
        stroke="#af7942"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {wet && (
        <g
          transform={'translate(' + ripple.x + ' ' + ripple.y + ')'}
          data-jia-splash=""
          fill="none"
          stroke="#effcfc"
          strokeWidth="2.7"
        >
          <ellipse rx="20" ry="3.8" />
          <path d="M-12 -4q-5-13-8-10m15 7-1-12m9 13q6-13 9-11" />
        </g>
      )}
      <g
        transform={
          'translate(' +
          f.back.x +
          ' ' +
          f.back.y +
          ') rotate(' +
          f.pitch +
          ') scale(' +
          spec.scale +
          ') translate(' +
          -spec.back +
          ' ' +
          -spec.bottom +
          ')'
        }
        data-jia-cart=""
        data-back={f.back.x + ',' + f.back.y}
        data-front={f.front.x + ',' + f.front.y}
      >
        <image href={loads[scene]} width={spec.width} height={spec.height} />
        {grip && (
          <rect
            data-jia-cart-grip=""
            x="2"
            y="0"
            width={spec.width - 4}
            height={spec.height + 6}
            fill="transparent"
          />
        )}
      </g>
    </g>
  );
}
export function Edge({
  folds,
  active,
  live,
  pattern,
}: {
  folds: Folds;
  active: Rib;
  live: boolean;
  pattern: Scene;
}) {
  const pts = section(folds).map((p) => ({
    x: 225 + p.x * 4.05,
    y: 247 + p.y * 4.05,
  }));
  return (
    <g data-jia-section="" data-jia-section-folds={folds.join(',')}>
      <rect x="14" y="217" width="422" height="91" rx="14" fill="#6d5038" />
      <rect
        x="17"
        y="220"
        width="416"
        height="85"
        rx="12"
        fill="#fff1d2"
        stroke="#aa8656"
        strokeWidth="2"
      />
      <g strokeLinejoin="round" fill="none" strokeLinecap="round">
        <path d={'M' + points(pts)} stroke="#7b5736" strokeWidth="9" />
        <path
          d={'M' + points(pts)}
          stroke={pattern === 0 ? '#49ad9c' : '#f2bd50'}
          strokeWidth="5.8"
        />
      </g>
      {([0, 1, 2] as const).map((i) => {
        const p = pts[2 * i + 1];
        if (!p) return null;
        return (
          <g
            key={i}
            data-jia-grip={live ? i : undefined}
            transform={'translate(' + p.x + ' ' + p.y + ')'}
          >
            {live && active === i && (
              <path
                d="M-8 -15h16l-8 9Z"
                fill="#f3a12f"
                stroke="#784e2b"
                strokeWidth="1.6"
              />
            )}
            <circle
              r={active === i ? 9 : 7}
              fill={ribColors[i]}
              stroke="#fff0b0"
              strokeWidth="2"
            />
            <path
              d={'M-' + (3 + i) + ' 0h' + (6 + 2 * i)}
              stroke="#fff3ba"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {live && <circle r="26" fill="transparent" />}
          </g>
        );
      })}
    </g>
  );
}
export function BridgeArt({ s, zoom }: { s: Board; zoom: boolean }) {
  const final = s.phase === 'garden';
  return (
    <>
      <image
        href={final && !zoom ? gardens : creek}
        width="450"
        height={final && !zoom ? 316 : 217}
        preserveAspectRatio="none"
      />
      {final ? (
        s.kept.map((bridge, i) => {
          if (zoom && i !== s.selected) return null;
          const tr = zoom
            ? 'translate(0 0)'
            : i === 0
              ? 'translate(43 -17) scale(.8)'
              : 'translate(43 118) scale(.8)';
          return (
            <g key={i} data-jia-kept={i} transform={tr}>
              <Rail
                {...bridge}
                progress={
                  i === s.selected ? (bridge.marks[Math.round(s.at)] ?? 0) : 1
                }
              />
              <rect
                data-jia-select={i}
                x="2"
                y="7"
                width="446"
                height="175"
                fill="transparent"
              />
            </g>
          );
        })
      ) : (
        <Rail
          scene={s.scene}
          folds={s.folds}
          pattern={s.pattern}
          progress={s.progress}
          wet={s.phase === 'wet'}
          grip={s.phase === 'shape' || s.phase === 'rolling'}
        />
      )}
      {!final && (
        <Edge
          folds={s.folds}
          active={s.active}
          live={s.phase === 'shape'}
          pattern={s.pattern}
        />
      )}
      {final && zoom && s.kept[s.selected] && (
        <Edge
          folds={s.kept[s.selected]?.folds ?? s.folds}
          active={s.active}
          live={false}
          pattern={s.kept[s.selected]?.pattern ?? s.pattern}
        />
      )}
    </>
  );
}
