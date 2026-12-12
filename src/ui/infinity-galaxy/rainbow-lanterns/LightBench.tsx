import type { PointerEventHandler } from 'react';
import { light, triangle, screenX, lensX, lensY, type Bench } from './optics';
import butterfly from './butterfly.webp';
import moth from './moth.webp';
import workshop from './workshop.webp';
export type Tool = 'first' | 'second' | 'goldDial' | 'blueDial' | 'window';
type Handler = PointerEventHandler<SVGGElement>;
interface Props {
  s: Bench;
  closed: boolean;
  done: boolean;
  selected: 'first' | 'second';
  names: Record<Tool, string>;
  label: string;
  zoom: string;
  onDown: (k: Tool) => Handler;
  onMove: Handler;
  onUp: Handler;
  onCancel: Handler;
  onTap: (k: Tool) => void;
}
export function LightBench({
  s,
  closed,
  done,
  selected,
  names,
  label,
  zoom,
  onDown,
  onMove,
  onUp,
  onCancel,
  onTap,
}: Props) {
  const l = light(s),
    first = s.lamp === 'butterfly',
    glassImage = first ? butterfly : moth;
  function events(k: Tool) {
    return {
      role: 'button',
      tabIndex: 0,
      'aria-label': names[k],
      onPointerDown: onDown(k),
      onPointerMove: onMove,
      onPointerUp: onUp,
      onPointerCancel: onCancel,
      onLostPointerCapture: onCancel,
      onKeyDown: (e: { key: string; preventDefault: () => void }) => {
        if ([' ', 'Enter'].includes(e.key)) {
          e.preventDefault();
          onTap(k);
        }
      },
      onClick: (e: { detail: number }) => {
        if (e.detail === 0) onTap(k);
      },
    };
  }
  return (
    <svg
      className="marit-bench"
      data-marit-bench=""
      viewBox="0 0 568 350"
      aria-label={label}
    >
      <defs>
        <linearGradient id="marit-crystal" x2="1" y2=".8">
          <stop stopColor="#f3f5cb" stopOpacity=".6" />
          <stop offset=".35" stopColor="#68c7cc" stopOpacity=".12" />
          <stop offset="1" stopColor="#96b9f4" stopOpacity=".5" />
        </linearGradient>
        <radialGradient id="marit-lamp">
          <stop stopColor="#fffcbd" />
          <stop offset="1" stopColor="#f09a50" />
        </radialGradient>
        <mask
          id="marit-window-mask"
          style={{ maskType: 'alpha' }}
          maskUnits="userSpaceOnUse"
          x="453"
          y={s.window - 45}
          width="106"
          height="90"
        >
          <image
            href={glassImage}
            x="457"
            y={s.window - 42}
            width="94"
            height="84"
          />
        </mask>
      </defs>
      <image
        href={workshop}
        width="568"
        height="350"
        preserveAspectRatio="xMidYMid slice"
      />
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M7 138h31l-4-10H11Zm4-17-3-29 12-10 15 11-2 27Z"
          fill="#ad7849"
          stroke="#67472f"
          strokeWidth="2"
        />
        <path
          d="M12 95l9-8 9 8-2 23H14Z"
          fill={closed ? '#77694a' : 'url(#marit-lamp)'}
          stroke="#edba70"
          strokeWidth="2"
        />
        <path
          d="m21 83 0-5q13-9 13 1"
          fill="none"
          stroke="#e0b576"
          strokeWidth="2.5"
        />
        {!first && (
          <g data-marit-lens="">
            <path
              d={
                'M' +
                lensX +
                ' 109Q' +
                (lensX - 17) +
                ' ' +
                lensY +
                ' ' +
                lensX +
                ' 241q17-66 0-132Z'
              }
              fill="#9fd9e0"
              fillOpacity=".3"
              stroke="#9cd8dc"
              strokeWidth="2.1"
            />
            <path
              d={'M' + lensX + ' 242v44m-18 2h36'}
              stroke="#b48b5e"
              strokeWidth="5"
            />
          </g>
        )}
        {(['first', 'second'] as const)
          .filter((k) => !first || k === 'first')
          .map((k) => {
            const g = s[k],
              points = triangle(g),
              dial = k === 'first' ? 'goldDial' : 'blueDial',
              stone = k === 'first' ? '#ecc06f' : '#88d4df';
            const slip = (g.tilt * Math.PI) / 180,
              knob = {
                x: g.x + 22 * Math.cos(slip),
                y: 294 + 22 * Math.sin(slip),
              };
            return (
              <g
                key={k}
                data-marit-glass={k}
                data-marit-angle={g.tilt}
                data-marit-glass-y={g.y}
              >
                <path
                  d={'M' + g.x + ' ' + (g.y + 16) + 'v' + (271 - g.y)}
                  fill="none"
                  stroke="#937959"
                  strokeWidth="5"
                />
                <path
                  d={'M' + (g.x + 1) + ' ' + (g.y + 16) + 'v' + (271 - g.y)}
                  fill="none"
                  stroke="#d7bb8d"
                  strokeWidth="1.5"
                />
                <polygon
                  data-marit-faces={k}
                  points={points.map((p) => p.x + ',' + p.y).join(' ')}
                  fill="url(#marit-crystal)"
                  stroke={stone}
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <path
                  d={
                    'M' +
                    points
                      .map(
                        (p) =>
                          g.x +
                          (p.x - g.x) * 0.83 +
                          ' ' +
                          (g.y + (p.y - g.y) * 0.83),
                      )
                      .join('L') +
                    'Z'
                  }
                  stroke="#dcf5dc"
                  strokeWidth="1.3"
                  fill="none"
                  opacity=".8"
                />
                <circle
                  cx={g.x}
                  cy={g.y}
                  r="5"
                  fill={stone}
                  stroke="#8b7553"
                  strokeWidth="2"
                />
                <g {...events(k)} data-marit-slide={k}>
                  <circle
                    data-marit-grip={k}
                    cx={g.x}
                    cy={g.y}
                    r="47"
                    fill="transparent"
                  />
                </g>
                <g {...events(dial)} data-marit-dial={k}>
                  <circle
                    cx={g.x}
                    cy="294"
                    r="23"
                    fill="#705f56"
                    stroke={stone}
                    strokeWidth="3"
                  />
                  <circle
                    cx={g.x}
                    cy="294"
                    r="16"
                    stroke="#c89d6b"
                    fill="none"
                    strokeWidth="1.5"
                  />
                  <path
                    d={'M' + g.x + ' 294L' + knob.x + ' ' + knob.y}
                    stroke={stone}
                    strokeWidth="5"
                  />
                  <circle
                    cx={knob.x}
                    cy={knob.y}
                    r="8"
                    fill={stone}
                    stroke="#765c48"
                    strokeWidth="2.1"
                  />
                  <circle
                    data-marit-grip={dial}
                    cx={knob.x}
                    cy={knob.y}
                    r="46"
                    fill="transparent"
                  />
                </g>
                {!done && selected === k && (
                  <path
                    d={'M' + (g.x - 12) + ' 327q12 4 24 0'}
                    fill="none"
                    stroke={stone}
                    strokeWidth="2.2"
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}
        <g
          data-marit-source-rays=""
          pointerEvents="none"
          style={{ isolation: 'isolate' }}
        >
          {!closed &&
            l.rays.map((r) => {
              const ds =
                'M' +
                r.points
                  .map((p) => p.x.toFixed(3) + ' ' + p.y.toFixed(3))
                  .join('L');
              return (
                <g
                  key={r.colour}
                  style={{ mixBlendMode: 'screen' }}
                  data-marit-ray={r.colour}
                  data-faces={r.faces.join(',')}
                  data-land={r.land ?? ''}
                  data-lens={r.lens}
                >
                  <path
                    d={ds}
                    fill="none"
                    stroke={r.colour}
                    strokeWidth="6.5"
                    opacity=".22"
                  />
                  <path
                    d={ds}
                    fill="none"
                    stroke={r.colour}
                    strokeWidth="2.1"
                    opacity=".96"
                  />
                </g>
              );
            })}
        </g>
        <path
          d={'M' + screenX + ' 67v250'}
          fill="none"
          stroke="#c39b6c"
          strokeWidth="3.3"
        />
        <g data-marit-window="" {...events('window')}>
          <image
            data-marit-wing=""
            href={glassImage}
            x="457"
            y={s.window - 42}
            width="94"
            height="84"
          />
          <g
            mask="url(#marit-window-mask)"
            pointerEvents="none"
            style={{ mixBlendMode: 'screen' }}
          >
            {!closed &&
              l.rays.map((r) =>
                r.land !== null && Math.abs(r.land - s.window) <= 19 ? (
                  <path
                    key={r.colour}
                    data-marit-band={r.colour}
                    d={'M457 ' + r.land + 'h94'}
                    stroke={r.colour}
                    strokeWidth="6"
                    opacity=".94"
                  />
                ) : null,
              )}
          </g>
          <circle
            cx={screenX}
            cy={s.window}
            r="4"
            fill={!closed && l.ready ? '#fffbd8' : '#d7c6a9'}
            stroke="#a57f51"
            strokeWidth="1.5"
          />
          <circle
            data-marit-grip="window"
            cx={screenX}
            cy={s.window}
            r="47"
            fill="transparent"
          />
        </g>
        {(!first || done) && (
          <g data-marit-loupe="" aria-label={zoom} pointerEvents="none">
            <circle
              cx="475"
              cy="58"
              r="25"
              fill="#243f43"
              stroke="#b59666"
              strokeWidth="2.5"
            />
            <path d="m493 78 8 8" stroke="#c6a779" strokeWidth="6" />
            <path d="M453 58h44" stroke="#6b8c87" strokeWidth=".8" />
            {!closed &&
              l.rays.map((r) => {
                if (r.land === null || Math.abs(r.land - s.window) > 19)
                  return null;
                const x =
                  475 + Math.max(-20, Math.min(20, (r.land - l.centre) * 9));
                return (
                  <circle
                    key={r.colour}
                    data-marit-spot={r.colour}
                    cx={x}
                    cy="58"
                    r="3.6"
                    fill={r.colour}
                    style={{ mixBlendMode: 'screen' }}
                  />
                );
              })}
          </g>
        )}
        {first && s.first.y < 74 && !closed && (
          <path
            pointerEvents="none"
            d="M118 72q-6 19 5 35m-11-3 12 3 2-12"
            fill="none"
            stroke="#f8d78e"
            strokeWidth="3.2"
          />
        )}
      </g>
    </svg>
  );
}
