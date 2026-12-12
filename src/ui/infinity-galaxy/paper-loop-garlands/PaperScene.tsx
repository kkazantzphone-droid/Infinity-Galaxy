import type { PointerEventHandler } from 'react';
import {
  centre,
  paperPoint,
  ready,
  rings,
  type Paper,
  type Side,
  type Motif,
} from './loops';
import { mesh, pieces } from './mesh';
import workshop from './workshop.webp';
import rose from './rose.webp';
import blue from './blue.webp';
type Control = 'tip' | 'wheel' | 'tug' | 'seal';
const arch = 'M56 263C54 0 490 0 491 263';
function archHeight(x: number) {
  let low = 0,
    high = 1;
  for (let i = 0; i < 24; i++) {
    const t = (low + high) / 2,
      u = 1 - t;
    const along =
      56 * u ** 3 + 162 * u * u * t + 1470 * u * t * t + 491 * t ** 3;
    if (along < x) low = t;
    else high = t;
  }
  const t = (low + high) / 2;
  return 263 * (1 - 3 * t * (1 - t));
}
interface Props {
  s: Paper;
  label: string;
  names: Record<Control, string>;
  preview: boolean;
  rolling: boolean;
  second: boolean;
  onStep: (c: Control) => void;
  onDown: (c: Control) => PointerEventHandler<SVGGElement>;
  onMove: PointerEventHandler<SVGGElement>;
  onUp: PointerEventHandler<SVGGElement>;
  onCancel: PointerEventHandler<SVGGElement>;
  onStamp: (u: number, side: Side) => void;
}
function MotifArt({ motif }: { motif: Motif }) {
  return motif === 'star' ? (
    <path
      d="m0-7 2.2 4.5 5.2.7-3.8 3.8.8 5-4.4-2.4-4.4 2.4.8-5-3.8-3.8 5.2-.7Z"
      fill="#ffe480"
      stroke="#975d37"
      strokeWidth="1.1"
    />
  ) : (
    <g>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse
          key={a}
          cx="0"
          cy="-4"
          rx="2.7"
          ry="3.8"
          fill="#ffe5bf"
          stroke="#a95757"
          strokeWidth=".8"
          transform={'rotate(' + a + ')'}
        />
      ))}
      <circle r="2.2" fill="#d6922c" />
    </g>
  );
}
export function PaperScene({
  s,
  label,
  names,
  second,
  preview,
  rolling,
  onStep,
  onDown,
  onMove,
  onUp,
  onCancel,
  onStamp,
}: Props) {
  const faces = mesh(s),
    shapes = rings(s),
    wheel = centre(s, s.cut),
    tip = centre(s, 0),
    far = centre(s, 1);
  const tug = paperPoint(s, 0.02, -0.58, -1);
  const hanging = ready(s, second);
  const anchors = hanging
    ? ([-1, 1] as const).map((side) => {
        const points = Array.from({ length: 80 }, (_, i) =>
          paperPoint(s, i / 80, side * 0.5, side),
        );
        const highest = second
          ? paperPoint(s, side < 0 ? 5 / 6 : 1 / 6, side * 0.5, side)
          : points.reduce((a, b) => (a.y < b.y ? a : b));
        const lowest = points.reduce((a, b) => (a.y > b.y ? a : b));
        return { side, highest, lowest };
      })
    : [];
  function events(k: Control) {
    return {
      role: 'button',
      tabIndex: 0,
      'aria-label': names[k],
      onPointerDown: onDown(k),
      onPointerMove: onMove,
      onPointerUp: onUp,
      onPointerCancel: onCancel,
      onLostPointerCapture: onCancel,
      onClick: (e: { detail: number }) => {
        if (e.detail === 0) onStep(k);
      },
      onKeyDown: (e: { key: string; preventDefault: () => void }) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onStep(k);
        }
      },
    };
  }
  return (
    <svg
      className="jutta-scene"
      data-loop-scene=""
      viewBox="0 24 548 277"
      aria-label={label}
    >
      <defs>
        <image
          id="jutta-rose"
          width="1"
          height="1"
          href={rose}
          preserveAspectRatio="none"
        />
        <image
          id="jutta-blue"
          width="1"
          height="1"
          href={blue}
          preserveAspectRatio="none"
        />
        {faces.flatMap((f) =>
          f.triangles.map((t, i) => (
            <pattern
              id={'jutta-tex-' + f.index + '-' + f.side + '-' + i}
              key={f.index + ':' + f.side + ':' + i}
              patternUnits="userSpaceOnUse"
              patternContentUnits="userSpaceOnUse"
              width="1"
              height="1"
              patternTransform={t.texture}
            >
              <use href={s.blue === t.front ? '#jutta-rose' : '#jutta-blue'} />
            </pattern>
          )),
        )}
      </defs>
      <image
        href={workshop}
        width="548"
        height="340"
        preserveAspectRatio="xMidYMid slice"
      />
      <g
        pointerEvents="none"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {second ? (
          <>
            <path data-loop-arch="" d={arch} stroke="#88603f" strokeWidth="9" />
            <path
              d={arch}
              stroke="#b1925a"
              strokeWidth="4"
              strokeDasharray="9 3"
            />
            {[82, 113, 158, 393, 438, 469].map((x, i) => (
              <path
                key={x}
                d={
                  'M' +
                  x +
                  ' ' +
                  (155 - Math.sin(i * 0.65) * 37) +
                  'q-12-19-17-10 3 12 17 10'
                }
                fill="#729158"
                stroke="#678451"
              />
            ))}
          </>
        ) : (
          !hanging &&
          [91, 442].map((x) => (
            <g key={x}>
              <path
                d={'M' + x + ' 51v55q0 12 8 10t4-12'}
                stroke="#846b4d"
                strokeWidth="3.4"
              />
              <path
                d={'M' + (x + 10) + ' 120l14 9-5 24h-16l-5-24Z'}
                fill="#f3ce73"
                stroke="#bc8243"
                strokeWidth="2"
              />
              <path
                d={'M' + (x - 1) + ' 130h25m-13-10v31'}
                stroke="#fff0b3"
                strokeWidth="2"
              />
            </g>
          ))
        )}
      </g>
      {faces.map((f) => (
        <g
          key={f.index + ':' + f.side}
          data-loop-face={f.side}
          data-loop-cell={f.index}
          onClick={() => {
            if (!s.joined && !preview) onStamp(f.u + 0.5 / pieces, f.side);
          }}
        >
          {f.triangles.map((tri, i) => (
            <path
              key={i}
              d={tri.path}
              fill={'url(#jutta-tex-' + f.index + '-' + f.side + '-' + i + ')'}
              stroke={
                'url(#jutta-tex-' + f.index + '-' + f.side + '-' + i + ')'
              }
              strokeWidth=".78"
              strokeLinejoin="round"
            />
          ))}
          <path
            d={f.edge}
            fill="none"
            stroke="#fff0be"
            strokeWidth="1.8"
            pointerEvents="none"
          />
          <path
            d={f.middle}
            fill="none"
            stroke={s.joined && s.cut > f.u ? '#e7d2a2' : '#754e44'}
            strokeWidth={s.cut > f.u ? '1.3' : '1.8'}
            strokeDasharray={s.cut > f.u ? undefined : '3 4'}
            pointerEvents="none"
          />
          {s.marks
            .filter(
              (m) => Math.floor(m.u * pieces) === f.index && m.side === f.side,
            )
            .map((m, n) => {
              const a = paperPoint(s, m.u, m.side * 0.6, m.side),
                b = paperPoint(s, m.u + 0.004, m.side * 0.6, m.side);
              return (
                <g
                  key={n}
                  data-loop-mark={m.motif}
                  transform={
                    'translate(' +
                    a.x +
                    ' ' +
                    a.y +
                    ') rotate(' +
                    (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI +
                    ')'
                  }
                  pointerEvents="none"
                >
                  <MotifArt motif={m.motif} />
                </g>
              );
            })}
        </g>
      ))}
      {anchors.map(({ side, highest, lowest }) => (
        <g
          key={side}
          pointerEvents="none"
          data-loop-hanger={side}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            data-loop-tie=""
            d={
              second
                ? 'M' +
                  highest.x +
                  ' ' +
                  archHeight(highest.x) +
                  'V' +
                  (highest.y - 5) +
                  'q0 7 5 5t2-7'
                : 'M' +
                  highest.x +
                  ' 29q-3 15 0 30v' +
                  (highest.y - 64) +
                  'q0 7 5 5t2-7'
            }
            stroke="#a57f4b"
            strokeWidth="2.1"
          />
          <circle
            cx={highest.x + 3}
            cy={highest.y - 1}
            r="3"
            fill="#ecc77e"
            stroke="#99643c"
          />
          {!second && (
            <g transform={'translate(' + lowest.x + ' ' + lowest.y + ')'}>
              <path
                d="M-1 0q1 7 4 9l-7 6m7-6 7 6"
                stroke="#8c613c"
                strokeWidth="2.3"
              />
              <path
                d="M-9 14h23l-4 18H-6Z"
                fill={side < 0 ? '#ecc673' : '#edaa78'}
                stroke="#99693f"
                strokeWidth="2"
              />
              <path d="M-7 17h19m-10-2v15" stroke="#fff1b7" strokeWidth="2.3" />
            </g>
          )}
          {second && (
            <path
              d={
                'm' +
                (highest.x + 2) +
                ' ' +
                (highest.y - 3) +
                'q-15-13-17-5 0 8 17 5 14-13 16-6-2 8-16 6m0 0-5 10'
              }
              stroke="#b86966"
              strokeWidth="2.4"
            />
          )}
        </g>
      ))}
      {!s.joined && !preview && (
        <>
          <g data-loop-tip="" {...events('tip')}>
            <path
              d={'M' + tip.x + ' ' + tip.y + 'l22-8 9 10-28 10Z'}
              fill="#dfa755"
              stroke="#92623e"
              strokeWidth="2"
            />
            <circle cx={tip.x + 21} cy={tip.y - 3} r="5" fill="#e87856" />
            <path
              d={
                'M' +
                (tip.x + 22) +
                ' ' +
                (tip.y - 23) +
                'q14 6 6 16m-3-7 2 9 9-4'
              }
              fill="none"
              stroke="#714b38"
              strokeWidth="2.4"
            />
            <circle
              data-loop-grip="tip"
              cx={tip.x + 18}
              cy={tip.y - 2}
              r="45"
              fill="transparent"
            />
          </g>
          <g data-loop-seam="" {...events('seal')}>
            <path
              d={
                'M' +
                (far.x + 82) +
                ' ' +
                (far.y - 8) +
                'q-24-9-53-1m7-7-9 7 11 4'
              }
              fill="none"
              stroke="#9e7956"
              strokeWidth="2"
              strokeDasharray="3 3"
            />
            <path
              d={
                'm' +
                (far.x + 85) +
                ' ' +
                (far.y - 12) +
                ' 16-6 10 5-1 10-19 6-7-7z'
              }
              fill="#e3c484"
              stroke="#946c42"
              strokeWidth="2"
            />
            <circle cx={far.x + 97} cy={far.y - 6} r="46" fill="transparent" />
          </g>
        </>
      )}
      {s.joined && (s.cut < 1 || rolling) && !preview && (
        <g data-loop-wheel="" {...events('wheel')}>
          <ellipse
            cx={wheel.x}
            cy={wheel.y + 4}
            rx="13"
            ry="7"
            fill="#70625b"
          />
          <g transform={'translate(' + wheel.x + ' ' + (wheel.y - 4) + ')'}>
            <path
              d="M-12 2q-1-15 12-15 12 1 12 14Z"
              fill="#c65342"
              stroke="#763c32"
              strokeWidth="2"
            />
            <path d="M0-12v13" stroke="#804239" strokeWidth="1.6" />
            <circle cx="10" cy="-1" r="4.3" fill="#3f5149" />
            <circle cx="-6" cy="-5" r="2" fill="#403f33" />
            <circle cx="4" cy="-7" r="1.7" fill="#403f33" />
          </g>
          <circle
            data-loop-grip="wheel"
            cx={wheel.x}
            cy={wheel.y}
            r="46"
            fill="transparent"
          />
        </g>
      )}
      {s.cut === 1 && !rolling && (
        <g data-loop-tug="" {...events('tug')}>
          <path
            d={'M' + tug.x + ' ' + tug.y + 'q16-10 25-2l-8 9-15-2Z'}
            fill="#ce594e"
            stroke="#8c483e"
            strokeWidth="2"
          />
          <circle
            data-loop-grip="tug"
            cx={tug.x + 10}
            cy={tug.y}
            r="46"
            fill="transparent"
          />
        </g>
      )}
      {shapes.length > 0 && (
        <g
          data-loop-components={shapes.map((g) => g.join(',')).join('|')}
          aria-hidden="true"
        />
      )}
    </svg>
  );
}
