import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { faces, baskets, orchard, handle, vigga } from './art';
import {
  geometry,
  reels,
  trackY,
  torque,
  type Stage,
  type Reel,
  type Frame,
  type P,
} from './mechanics';
type Finger = (e: PointerEvent<SVGSVGElement>) => void;
export function Track({
  stage,
  reel,
  angle,
  frame,
  length,
  tracks,
  tied,
  done,
  label,
  onDown,
  onMove,
  onUp,
  onCancel,
}: {
  stage: Stage;
  reel: Reel;
  angle: number;
  frame: Frame | undefined;
  length: number;
  tracks: readonly Reel[][];
  tied: boolean;
  done: boolean;
  label: string;
  onDown: Finger;
  onMove: Finger;
  onUp: Finger;
  onCancel: Finger;
}) {
  const ref = useRef<SVGSVGElement>(null),
    [grip, setGrip] = useState(26);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const size = () => {
      const m = el.getScreenCTM();
      if (m) setGrip(Math.max(23, 24 / m.a));
    };
    size();
    const watch = new ResizeObserver(size);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const spec = reels[stage],
    body = frame?.reel ?? reel,
    phi = frame?.angle ?? angle,
    {
      centre,
      pin,
      hand: uHand,
    } = geometry(stage, body, phi, frame?.length ?? length),
    end = frame?.hand ?? uHand,
    arm = torque(stage, phi, 1),
    rad = spec.radius,
    color = stage ? '#3d98ae' : '#ef7595',
    dark = stage ? '#206378' : '#a73b5e';
  const handAngle = -phi,
    deg = (body.spin * 180) / Math.PI;
  const rope = (a: P, b: P) => 'M' + a.x + ' ' + a.y + 'L' + b.x + ' ' + b.y;
  const knot = { x: spec.goal + 42, y: trackY - 59 };
  const chalkX = pin.x - (trackY - pin.y) / Math.tan((phi * Math.PI) / 180);
  return (
    <svg
      ref={ref}
      data-reel-scene=""
      viewBox="0 0 540 290"
      role="group"
      aria-label={label}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      onLostPointerCapture={onCancel}
    >
      <title>{label}</title>
      <image
        href={orchard}
        x="0"
        y="0"
        width="540"
        height="290"
        preserveAspectRatio="none"
      />
      <image
        href={vigga}
        x="9"
        y="148"
        width="77"
        height="67"
        transform="translate(95 0) scale(-1 1)"
      />
      <g pointerEvents="none">
        <path d={'M0 ' + trackY + 'h540'} stroke="#825228" strokeWidth="2" />
        {!done && (
          <g aria-hidden="true">
            <path
              data-reel-line-of-pull=""
              d={rope(pin, { x: chalkX, y: trackY })}
              stroke="#654537"
              strokeDasharray="3 4"
              strokeWidth="2.5"
            />
            <path
              d={`M${chalkX - 4} ${trackY + 3}l4-4 4 4`}
              fill="#fff1ba"
              stroke="#67472f"
              strokeWidth="1.7"
            />
            {Math.abs(arm) < 1 && (
              <circle
                data-reel-foot=""
                cx={body.x}
                cy={trackY}
                r="5"
                fill="#ffdb7b"
                stroke="#754c2a"
                strokeWidth="2"
              />
            )}
          </g>
        )}
        <path
          d={'M' + (spec.goal - 17) + ' ' + (trackY + 3) + 'h34'}
          stroke={dark}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <image
          data-reel-basket=""
          href={baskets[stage]}
          x={spec.goal + 17}
          y={trackY - 64}
          width="51"
          height="44"
        />
        <path
          d={'M' + spec.goal + ' ' + (trackY - 44) + 'v39'}
          stroke="#895c3a"
          strokeWidth="2"
          strokeDasharray="3 4"
        />
      </g>
      {tracks.map((row, i) => (
        <path
          key={i}
          data-reel-trail={i}
          d={row
            .map(
              (v, j) =>
                (j ? 'L' : 'M') + v.x + ' ' + (trackY + 6 + (i % 4) * 4),
            )
            .join(' ')}
          fill="none"
          stroke={i % 2 ? dark : color}
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
      <g
        data-reel-wheel=""
        data-x={body.x}
        data-spin={body.spin}
        transform={
          'translate(' + centre.x + ' ' + centre.y + ') rotate(' + deg + ')'
        }
      >
        <image
          data-reel-face=""
          href={faces[stage]}
          x={-rad}
          y={-rad}
          width={2 * rad}
          height={2 * rad}
          preserveAspectRatio="none"
        />
        <circle r={spec.hub} fill={dark} stroke="#b48141" strokeWidth="2" />
        <circle r={spec.hub - 2} fill="none" stroke={color} strokeWidth="4" />
        <circle
          r={spec.hub * 0.57}
          fill="none"
          stroke={color}
          strokeDasharray="3 2"
          strokeWidth="2"
        />
        <path
          d={'M0 0L' + (spec.hub - 3) + ' 0'}
          stroke="#ffedac"
          strokeWidth="2"
        />
        <circle r="3" fill="#c59b4f" />
      </g>
      {tied && (
        <g data-reel-knot="">
          <path
            d={
              'M' +
              pin.x +
              ' ' +
              pin.y +
              'Q' +
              (spec.goal + 45) +
              ' ' +
              (trackY - 28) +
              ' ' +
              knot.x +
              ' ' +
              knot.y
            }
            stroke={color}
            strokeWidth="5"
            fill="none"
          />
          <path
            d={
              'M' + knot.x + ' ' + knot.y + 'q-17-12-15-2t15 2q17-12 15-2t-15 2'
            }
            stroke={dark}
            strokeWidth="3"
            fill={color}
          />
        </g>
      )}
      {(!done || !tied) && (
        <>
          <path
            d={rope(pin, end)}
            data-reel-ribbon=""
            data-angle={phi}
            data-arm={arm}
            fill="none"
            stroke={dark}
            strokeWidth="6"
          />
          <path
            d={rope(pin, end)}
            stroke={color}
            strokeWidth="3.5"
            strokeDasharray="6 3"
          />
          <g
            transform={
              'translate(' + end.x + ' ' + end.y + ') rotate(' + handAngle + ')'
            }
            data-reel-handle=""
            data-x={end.x}
            data-y={end.y}
          >
            <image
              href={handle}
              x="-5.4"
              y="-14.6"
              width="55"
              height="29.2"
              preserveAspectRatio="none"
            />
            {!done && (
              <>
                <path
                  d="M10 0H43l-10-6m10 6-10 6"
                  stroke="#6b3b22"
                  strokeWidth="6.4"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  data-reel-cue=""
                  d="M10 0H43l-10-6m10 6-10 6"
                  stroke="#fff3ac"
                  strokeWidth="3.6"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  data-reel-grip="handle"
                  cx="21"
                  cy="0"
                  r={grip}
                  fill="transparent"
                />
              </>
            )}
          </g>
        </>
      )}
    </svg>
  );
}
