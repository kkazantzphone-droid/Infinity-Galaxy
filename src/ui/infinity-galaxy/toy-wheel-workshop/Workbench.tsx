import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { bench, bolt, nut, washer, wheels, toys, rakel } from './art';
import { wheelShape, rotorShape, nutShape } from './outlines';
import {
  hub,
  nutHub,
  thread,
  tray,
  spacer,
  position,
  seat,
  type Stock,
} from './axle';
type Point = { x: number; y: number };
type Finger = (e: PointerEvent<SVGSVGElement>) => void;
type Props = {
  work: Stock;
  wheelAngle: number;
  travel: number;
  dropped: number;
  hand: Point | undefined;
  done: boolean;
  label: string;
  onDown: Finger;
  onMove: Finger;
  onUp: Finger;
  onCancel: Finger;
};
export const ellipseX = 0.54;
function FingerMark({ x, y }: { x: number; y: number }) {
  return (
    <g pointerEvents="none" transform={`translate(${x} ${y})`}>
      <circle
        data-rakel-cue=""
        r="12"
        fill="none"
        stroke="#573a2d"
        strokeWidth="5.4"
      />
      <circle r="12" fill="none" stroke="#ffe8aa" strokeWidth="3" />
      <path
        d="M7 25L-5 4q-5-7 0-10t7 2l6 9q2-6 7-2 2-3 5 0 4 0 5 5l1 10-6 8z"
        fill="#ffe2ae"
        stroke="#573b2c"
        strokeWidth="2.6"
      />
    </g>
  );
}
export function Workbench({
  work: w,
  wheelAngle,
  travel,
  dropped,
  hand,
  done,
  label,
  onDown,
  onMove,
  onUp,
  onCancel,
}: Props) {
  const field = useRef<SVGSVGElement>(null),
    [grip, size] = useState(25);
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    const adjust = () => {
      const m = el.getScreenCTM();
      if (m) size(Math.max(24, 22.3 / m.a));
    };
    adjust();
    const ob = new ResizeObserver(adjust);
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  const st = w.stage,
    t = thread(st),
    h = hub(w),
    n = nutHub(w),
    wc = w.mounted
      ? { x: h.x + travel * 2.65, y: h.y + dropped }
      : (hand ?? tray),
    r = w.mounted ? 81 : 65,
    ax = 157,
    tip = ax + t.length * 2.65,
    rz = w.mounted ? ellipseX : 1,
    angle = t.sign * w.turns * 360,
    theta = (angle * Math.PI) / 180,
    nutSize = 47,
    wing = {
      x: n.x + ellipseX * (Math.cos(theta) * nutSize + Math.sin(theta) * 16),
      y: n.y + Math.sin(theta) * nutSize - Math.cos(theta) * 16,
    },
    wheelTouch = { x: wc.x, y: wc.y + r * 0.82 },
    bar = spacer(w.washer);
  const threadSamples = Array.from(
    { length: Math.ceil((t.length / t.pitch) * 52) + 1 },
    (_, i) => {
      const a = (i / 52) * Math.PI * 2,
        f = Math.min(t.length, (i / 52) * t.pitch);
      return {
        axial: f,
        view: `${(ax + f * 2.65 + 3 * Math.cos(a)).toFixed(2)} ${(h.y + 7 * Math.sin(t.sign * a)).toFixed(2)}`,
      };
    },
  );
  const from = (start: number) =>
    threadSamples
      .filter((p) => p.axial >= start)
      .map((p, i) => (i ? 'L' : 'M') + p.view)
      .join(' ');
  const helix = from(0);
  return (
    <svg
      ref={field}
      data-rakel-scene=""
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
      <image href={bench} width="540" height="310" preserveAspectRatio="none" />
      <image
        data-rakel-chassis=""
        href={toys[st]}
        x={st ? 103 : 0}
        y={st ? 127 : 113}
        width={st ? 112 : 238}
        height={st ? 173 : 104}
        preserveAspectRatio="none"
      />
      <image href={rakel} x="412" y="12" width="93" height="104" />
      <g pointerEvents="none">
        <image
          href={bolt}
          x={ax - 23}
          y={h.y - 17}
          width={tip - ax + 30}
          height="35"
          preserveAspectRatio="none"
        />
        <path
          data-rakel-thread=""
          d={helix}
          fill="none"
          stroke="#775638"
          strokeWidth="1.7"
        />
        <path
          d={helix}
          transform="translate(0 -1.2)"
          fill="none"
          stroke="#ead195"
          strokeWidth=".8"
        />
      </g>
      <g data-rakel-washer={w.washer} pointerEvents="none">
        {Array.from({ length: bar }, (_, i) => (
          <image
            key={i}
            href={washer}
            x={ax - 9 + i * 2.65}
            y={h.y - 23}
            width="21"
            height="46"
            preserveAspectRatio="none"
          />
        ))}
      </g>
      {!w.mounted && (
        <g pointerEvents="none">
          <path
            d={`M${wc.x - 20} ${wc.y}Q${tip + 40} ${h.y - 10} ${tip} ${h.y}`}
            fill="none"
            stroke="#ffdf91"
            strokeWidth="3.5"
            strokeDasharray="6 6"
          />
          <ellipse
            cx={tip}
            cy={h.y}
            rx="13"
            ry="17"
            stroke="#ffedb9"
            strokeWidth="3"
            fill="none"
          />
        </g>
      )}
      <g
        data-rakel-wheel=""
        data-x={wc.x}
        data-y={wc.y}
        data-angle={wheelAngle}
        transform={`translate(${wc.x} ${wc.y}) scale(${rz} 1) rotate(${wheelAngle})`}
        pointerEvents="none"
      >
        <image
          href={wheels[st]}
          x={-2 * r * (st ? 0.49 : 0.5)}
          y={-2 * r * (st ? 0.54 : 0.48)}
          width={2 * r}
          height={2 * r}
          preserveAspectRatio="none"
        />
        <path
          data-rakel-paint="wheel"
          d={st ? rotorShape : wheelShape}
          transform={`translate(${-2 * r * (st ? 0.49 : 0.5)} ${-2 * r * (st ? 0.54 : 0.48)}) scale(${r / 50})`}
          fill="transparent"
          fillRule="evenodd"
        />
      </g>
      {w.mounted && (
        <>
          <g pointerEvents="none">
            <path
              d={`M${ax + seat(w) * 2.65} ${h.y}H${tip}`}
              stroke="#b37c41"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              data-rakel-visible-thread=""
              d={from(seat(w))}
              stroke="#795535"
              strokeWidth="2.1"
              fill="none"
            />
            <path
              d={from(seat(w))}
              transform="translate(0 -1.1)"
              stroke="#efd39a"
              strokeWidth=".8"
              fill="none"
            />
          </g>
          <g
            data-rakel-nut=""
            data-x={n.x}
            data-turns={w.turns}
            transform={`translate(${n.x} ${n.y}) scale(${ellipseX} 1) rotate(${angle})`}
            pointerEvents="none"
          >
            <image
              href={nut}
              x="-60"
              y="-39"
              width="120"
              height="65"
              preserveAspectRatio="none"
            />
            <path
              data-rakel-paint="nut"
              d={nutShape}
              transform="translate(-60 -39) scale(1.2 .65)"
              fill="transparent"
              fillRule="evenodd"
            />
            <circle
              data-rakel-wing-mark=""
              cx={nutSize}
              cy="-16"
              r="6"
              stroke="#745437"
              strokeWidth="2"
              fill="#ffe7a4"
            />
          </g>
          <g pointerEvents="none" transform="translate(343 205)">
            <rect
              x="-7"
              y="-10"
              width="160"
              height="82"
              rx="14"
              fill="#f3e7c7"
              stroke="#726146"
              strokeWidth="3"
            />
            <path d="M10 28H137" stroke="#b68e59" strokeWidth="11" />
            <path
              d={`M30 7v44h${spacer(w.washer) + thread(w.stage).wheel}V7Z`}
              fill={st ? '#18748a' : '#aa493d'}
              stroke="#604c35"
              strokeWidth="2"
            />
            <g data-rakel-clearance="" data-gap={position(w) - seat(w)}>
              <path
                d={`M${30 + position(w)} 14v31h8V14Z`}
                fill="#c39250"
                stroke="#725536"
                strokeWidth="2"
              />
              <path
                d={`M${30 + seat(w)} 61h${Math.max(0, position(w) - seat(w))}`}
                stroke="#428c89"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </g>
          </g>
        </>
      )}
      {(!w.mounted || done) && !hand && (
        <FingerMark
          x={w.mounted ? wheelTouch.x : wc.x + 18}
          y={w.mounted ? wheelTouch.y : wc.y + 20}
        />
      )}
      {!w.mounted ? (
        <circle
          data-rakel-grip="wheel"
          cx={wc.x}
          cy={wc.y}
          r={Math.max(r, grip)}
          fill="transparent"
        />
      ) : (
        <>
          <ellipse
            data-rakel-grip="spin"
            cx={wc.x}
            cy={wc.y}
            rx={Math.max(grip, r * ellipseX)}
            ry={r}
            fill="transparent"
          />
          {!done && (
            <ellipse
              data-rakel-grip="nut"
              data-centre-x={n.x}
              data-centre-y={n.y}
              cx={wing.x}
              cy={wing.y}
              rx={grip}
              ry={grip}
              fill="transparent"
            />
          )}
        </>
      )}
    </svg>
  );
}
