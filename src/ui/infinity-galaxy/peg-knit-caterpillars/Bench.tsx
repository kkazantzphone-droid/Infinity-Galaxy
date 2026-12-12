import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import {
  table,
  spool,
  peg as pegArt,
  hook,
  ball,
  siv,
  leaf,
  toys,
} from './art';
import {
  dye,
  pegs,
  pillars,
  hookShape,
  rowGoal,
  type Peg,
  type Knit,
  type Yarn,
} from './stitches';
import { Fabric } from './Fabric';
type Finger = (e: PointerEvent<SVGSVGElement>) => void;
type Props = {
  work: Knit;
  yarn: Yarn;
  winding: number;
  carry: { x: number; y: number } | undefined;
  nextWindPeg: number | undefined;
  held: { peg: Peg; amount: number } | undefined;
  dress: number;
  done: boolean;
  turn: number;
  label: string;
  onDown: Finger;
  onMove: Finger;
  onUp: Finger;
  onCancel: Finger;
};
const polygon = (s: number) => {
  const pts = pillars.map((p) => ({ x: p.x, y: p.y - 34 })),
    closed = [...pts, pts[0] ?? { x: 0, y: 0 }],
    steps = Math.max(0, Math.min(4, 4 * s)),
    n = Math.floor(steps),
    p = closed[n],
    q = closed[n + 1],
    f = steps - n;
  return (
    closed
      .slice(0, n + 1)
      .map((v, i) => (i ? 'L' : 'M') + v.x + ' ' + v.y)
      .join(' ') +
    (p && q
      ? 'L' + (p.x + (q.x - p.x) * f) + ' ' + (p.y + (q.y - p.y) * f)
      : '')
  );
};
export function Bench({
  work,
  yarn,
  winding,
  carry,
  nextWindPeg,
  held,
  dress,
  done,
  turn,
  label,
  onDown,
  onMove,
  onUp,
  onCancel,
}: Props) {
  const field = useRef<SVGSVGElement>(null),
    [grip, setGrip] = useState(25);
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    const change = () => {
      const m = el.getScreenCTM();
      if (m) setGrip(Math.max(24, 22.7 / m.a));
    };
    change();
    const obs = new ResizeObserver(change);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const dressing = work.bound,
    stage = work.stage,
    palette = dye[work.working?.yarn ?? yarn],
    lead = work.working ? 1 : winding,
    ballPos = carry ?? { x: 408, y: 138 },
    lastPeg = pillars[Math.floor(lead * 4) % 4] ?? pillars[0],
    at = { x: 29 + 183 * dress, y: 197 },
    width = stage ? 158 : 150,
    stretched = turn ? 1.12 : 1;
  return (
    <svg
      ref={field}
      data-knit-scene=""
      viewBox="0 0 540 310"
      role="group"
      aria-label={label}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      onLostPointerCapture={onCancel}
    >
      <title>{label}</title>
      <image href={table} width="540" height="310" preserveAspectRatio="none" />
      {dressing ? (
        <>
          <image
            href={leaf}
            x="181"
            y="185"
            width="300"
            height="85"
            preserveAspectRatio="none"
          />
          <image
            data-knit-toy=""
            href={toys[stage]}
            x="208"
            y="107"
            width="246"
            height="140"
            preserveAspectRatio="none"
          />
          <image href={siv} x="5" y="74" width="87" height="111" />
          <Fabric
            work={work}
            x={at.x - ((stretched - 1) * width) / 2}
            y={at.y}
            width={width * stretched}
            height={stage ? 65 : 60}
            turn={turn}
          />
          <g transform={'translate(' + at.x + ' ' + at.y + ')'}>
            {!done && (
              <>
                <path
                  d="M37 0h48l-10-7m10 7-10 7"
                  fill="none"
                  stroke="#fff1b1"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <rect
                  data-knit-grip="coat"
                  x="-4"
                  y={-Math.max(31, grip)}
                  width={width + 8}
                  height={Math.max(62, grip * 2)}
                  fill="transparent"
                />
              </>
            )}
          </g>
        </>
      ) : (
        <>
          <image href={siv} x="7" y="105" width="90" height="140" />
          <image
            href={spool}
            x="102"
            y="95"
            width="270"
            height="159"
            preserveAspectRatio="none"
          />
          <g pointerEvents="none">
            <path
              d="M173 143Q230 116 296 140Q238 165 173 143Z"
              fill="#795031"
              opacity=".58"
            />
            {work.rows.length > 0 && (
              <g transform="translate(238 245) rotate(90)">
                <Fabric
                  work={work}
                  x={-3}
                  y={0}
                  width={17 + work.rows.length * 12}
                  height={44}
                />
              </g>
            )}
          </g>
          {lead > 0 && (
            <g pointerEvents="none">
              <path
                data-knit-windpath=""
                d={polygon(lead)}
                fill="none"
                stroke="#523d3a"
                strokeWidth="6"
              />
              <path
                d={polygon(lead)}
                fill="none"
                stroke={palette}
                strokeWidth="4"
              />
              <path
                d={polygon(lead)}
                fill="none"
                stroke="#ffe9c2"
                strokeWidth="1"
                strokeDasharray="2 4"
              />
            </g>
          )}
          {[...pegs]
            .sort((a, b) => pillars[a].y - pillars[b].y)
            .map((k) => {
              const p = pillars[k],
                pinned = work.live[k],
                just = work.working?.order.includes(k),
                upper = !!work.working && !just,
                active = held?.peg === k,
                amt = active ? held.amount : 0,
                r = hookShape(k, amt),
                y = p.y - 18;
              return (
                <g
                  key={k}
                  data-knit-peg={k}
                  data-live={pinned?.id}
                  data-yarn={pinned?.yarn}
                >
                  <image
                    href={pegArt}
                    x={p.x - 13}
                    y={p.y - 84}
                    width="26"
                    height="84"
                    preserveAspectRatio="none"
                  />
                  {upper && (
                    <g data-knit-upper={k}>
                      <ellipse
                        cx={p.x}
                        cy={p.y - 34}
                        rx="13"
                        ry="5"
                        fill="none"
                        stroke="#66483f"
                        strokeWidth="6"
                      />
                      <ellipse
                        cx={p.x}
                        cy={p.y - 34}
                        rx="13"
                        ry="5"
                        fill="none"
                        stroke={palette}
                        strokeWidth="4.3"
                      />
                    </g>
                  )}
                  <path
                    data-knit-lower={k}
                    d={r.loop}
                    fill="none"
                    stroke="#493b35"
                    strokeWidth="6.8"
                  />
                  <path
                    d={r.loop}
                    fill="none"
                    stroke={dye[pinned?.yarn ?? 'pool']}
                    strokeWidth="4.8"
                  />
                  <path
                    d={r.loop}
                    fill="none"
                    stroke="#ffe9c2"
                    strokeWidth="1.25"
                    strokeDasharray="2 3"
                  />
                  {active && (
                    <image
                      data-knit-hook=""
                      href={hook}
                      x={r.tip.x - 71}
                      y={r.tip.y - 3}
                      width="73"
                      height="27"
                      preserveAspectRatio="none"
                    />
                  )}
                  <circle
                    data-knit-grip={'peg-' + k}
                    cx={p.x}
                    cy={y}
                    r={grip}
                    fill="transparent"
                  />
                </g>
              );
            })}
          <path
            data-knit-feed=""
            d={
              'M' +
              ballPos.x +
              ' ' +
              ballPos.y +
              'Q' +
              (ballPos.x + lastPeg.x) / 2 +
              ' ' +
              (Math.max(ballPos.y, lastPeg.y - 34) + 12) +
              ' ' +
              lastPeg.x +
              ' ' +
              (lastPeg.y - 34)
            }
            stroke={palette}
            strokeWidth="2.6"
            fill="none"
            pointerEvents="none"
          />
          {nextWindPeg !== undefined && pillars[nextWindPeg] && (
            <g data-knit-wind-guide={nextWindPeg} pointerEvents="none">
              <path
                d={`M${ballPos.x} ${ballPos.y}L${pillars[nextWindPeg].x} ${pillars[nextWindPeg].y - 34}`}
                fill="none"
                stroke="#fff1ba"
                strokeWidth="4"
                strokeDasharray="5 6"
              />
              <circle
                cx={pillars[nextWindPeg].x}
                cy={pillars[nextWindPeg].y - 34}
                r="18"
                fill="none"
                stroke="#5d4031"
                strokeWidth="6"
              />
              <circle
                cx={pillars[nextWindPeg].x}
                cy={pillars[nextWindPeg].y - 34}
                r="18"
                fill="none"
                stroke="#ffe59e"
                strokeWidth="3"
              />
            </g>
          )}
          <g transform={'translate(' + ballPos.x + ' ' + ballPos.y + ')'}>
            <image
              href={ball}
              x="-31"
              y="-29"
              width="62"
              height="58"
              style={{
                filter:
                  yarn === 'berry'
                    ? 'hue-rotate(145deg)'
                    : yarn === 'honey'
                      ? 'hue-rotate(212deg)'
                      : yarn === 'leaf'
                        ? 'hue-rotate(296deg)'
                        : undefined,
              }}
            />
            {!work.working && !carry && work.rows.length < rowGoal(stage) && (
              <g pointerEvents="none">
                <circle
                  data-knit-cue=""
                  cx="-6"
                  cy="-6"
                  r="13"
                  stroke="#513738"
                  strokeWidth="6"
                  fill="none"
                />
                <circle
                  cx="-6"
                  cy="-6"
                  r="13"
                  stroke="#ffe9ad"
                  strokeWidth="3"
                  fill="none"
                />
                <path
                  d="M3 23l-13-21q-4-7 0-9t7 2l6 9 1-3q3-3 6 0 3-2 6 1 4-1 6 3l3 9-5 10z"
                  fill="#ffe1a6"
                  stroke="#573c35"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
              </g>
            )}
            <circle
              data-knit-grip="wool"
              r={Math.max(31, grip)}
              fill="transparent"
            />
          </g>
          {work.rows.length === rowGoal(stage) && (
            <path
              data-knit-tail=""
              d="M310 140q65 2 61 46t-32 19"
              fill="none"
              stroke={palette}
              strokeWidth="4"
              strokeDasharray="6 3"
            />
          )}
        </>
      )}
    </svg>
  );
}
