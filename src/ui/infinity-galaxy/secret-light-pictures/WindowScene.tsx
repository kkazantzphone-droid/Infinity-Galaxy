import { useId, useRef, type PointerEvent } from 'react';
import {
  channels,
  windowColour,
  wrapAngle,
  type WindowPicture,
} from './filters';
import art from './invitation.webp';
const birds = [
  'M249 112Q209 120 186 88Q213 86 249 103Q252 106 249 112Z',
  'M254 111Q213 88 209 54Q240 64 259 102Q260 107 254 111Z',
  'M258 108Q237 73 249 44Q271 70 266 102Q264 107 258 108Z',
];
const fins = [
  'M234 109Q208 86 184 79Q190 98 180 114Q200 111 215 127Q222 120 234 109Z',
  'M248 101Q248 70 264 57Q265 70 279 67Q277 84 292 86L284 103Z',
  'M259 126Q253 144 232 155Q258 158 277 145Q288 141 289 126Z',
];
const cx = 261,
  cy = 108,
  radius = 87;
type Labels = {
  ring: string;
  scene: string;
  one: string;
  two: string;
  three: string;
};
export function WindowScene({
  p,
  labels,
  fixed,
  apply,
  rotate,
}: {
  p: WindowPicture;
  labels: Labels;
  fixed: boolean;
  apply: (region: number) => void;
  rotate: (angle: number) => void;
}) {
  const uid = useId(),
    hand = useRef<{
      id: number;
      start: number;
      pointer: number;
      inverse: DOMMatrix;
    } | null>(null);
  const angle = (p.angle * Math.PI) / 180;
  const fingers = [labels.one, labels.two, labels.three];
  const paths = p.animal === 'bird' ? birds : fins;
  const body =
    p.animal === 'bird'
      ? 'M226 115Q247 111 266 101Q279 78 295 82Q306 82 309 90L320 95L307 99Q296 122 281 131Q257 146 228 135L200 143L218 125L206 128Z'
      : 'M214 111Q237 83 274 84Q304 83 326 108Q318 131 293 137Q258 149 230 130Z';
  const ink = channels(p)[0] > 0.45 ? '#755934' : '#e6cc91';
  function bearing(e: PointerEvent<SVGGElement>, inverse: DOMMatrix) {
    const pos = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
    if (Math.hypot(pos.x - cx, pos.y - cy) < radius * 0.28) return null;
    return wrapAngle(90 + (Math.atan2(pos.y - cy, pos.x - cx) * 180) / Math.PI);
  }
  function begin(e: PointerEvent<SVGGElement>) {
    if (!e.isPrimary || e.button !== 0 || hand.current) return;
    const matrix = e.currentTarget.ownerSVGElement?.getScreenCTM();
    if (!matrix) return;
    const inverse = matrix.inverse(),
      pointer = bearing(e, inverse);
    if (pointer === null) return;
    const knob = (e.target as Element).closest('[data-light-grip]');
    hand.current = {
      id: e.pointerId,
      start: p.angle,
      pointer: knob ? pointer : p.angle,
      inverse,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!knob) rotate(pointer);
  }
  function update(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    const next = bearing(e, h.inverse);
    if (next !== null) rotate(wrapAngle(h.start + next - h.pointer));
  }
  function cancel(id: number) {
    const h = hand.current;
    if (h?.id === id) {
      hand.current = null;
      rotate(h.start);
    }
  }
  return (
    <svg
      className="anouk-window"
      viewBox="0 0 400 245"
      aria-label={labels.scene}
      data-light-window=""
    >
      <defs>
        <clipPath id={uid + 'lens'}>
          <circle cx={cx} cy={cy} r={radius} />
        </clipPath>
        <pattern
          id={uid + 'fold'}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(32)"
        >
          <path d="M.6 0v6" stroke="#fffbea" strokeWidth=".7" opacity=".55" />
        </pattern>
        <radialGradient id={uid + 'metal'} cx=".35" cy=".2" r=".85">
          <stop stopColor="#fff4b1" />
          <stop offset=".46" stopColor="#f4be56" />
          <stop offset="1" stopColor="#b76820" />
        </radialGradient>
      </defs>
      <image
        href={art}
        width="400"
        height="266.667"
        preserveAspectRatio="none"
      />
      <g clipPath={'url(#' + uid + 'lens)'}>
        <circle
          data-light-bare=""
          cx={cx}
          cy={cy}
          r={radius}
          fill={windowColour(p)}
        />
        <path
          d="M172 167Q210 139 241 174T334 166L348 202H166Z"
          fill={ink}
          opacity=".13"
        />
        <path
          d={body}
          fill={windowColour(p)}
          stroke={ink}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {p.animal === 'bird' ? (
          <g fill="none" stroke={ink} strokeWidth="1.5">
            <path d="m295 91 2-.4m12 .3 9 4-11 1M251 139l-3 10m12-11 3 10m-19 1 11-2m4 2 10-1" />
          </g>
        ) : (
          <g fill="none" stroke={ink} strokeWidth="1.5">
            <path d="M301 94q-12 15 0 34m14-18 7-1" />
            <circle cx="307" cy="103" r="2" fill={ink} />
          </g>
        )}
        {paths.map((path, i) => (
          <g
            key={path}
            className={fixed ? '' : 'anouk-film'}
            data-light-patch={i}
            onClick={fixed ? undefined : () => apply(i)}
          >
            <title>{fingers[i]}</title>
            <path
              data-light-colour={i}
              d={path}
              stroke={ink}
              strokeWidth={p.layers[i] ? 1.4 : 2.1}
              strokeDasharray={p.layers[i] ? undefined : '3 2'}
              strokeLinejoin="round"
              fill={windowColour(p, i)}
            />
            <path
              d={path}
              fill={'url(#' + uid + 'fold)'}
              opacity={p.layers[i] ? 0.16 + (p.layers[i] ?? 0) * 0.2 : 0}
              pointerEvents="none"
            />
          </g>
        ))}
      </g>
      <g
        data-light-ring=""
        role="slider"
        aria-label={labels.ring}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(p.angle)}
        tabIndex={0}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 30 : 10;
          const dest =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? 90
                : e.key === 'ArrowRight' || e.key === 'ArrowUp'
                  ? p.angle + step
                  : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
                    ? p.angle - step
                    : null;
          if (dest !== null) {
            e.preventDefault();
            rotate(wrapAngle(dest));
          }
        }}
        onPointerDown={begin}
        onPointerMove={update}
        onPointerUp={(e) => {
          if (hand.current?.id === e.pointerId) {
            update(e);
            hand.current = null;
          }
        }}
        onLostPointerCapture={(e) => cancel(e.pointerId)}
        onPointerCancel={(e) => cancel(e.pointerId)}
      >
        <circle
          cx={cx}
          cy={cy}
          r={radius + 2}
          fill="none"
          stroke="#68401c"
          strokeWidth="5"
        />
        <circle
          cx={cx}
          cy={cy}
          r={radius + 2}
          fill="none"
          stroke="#ecb75f"
          strokeWidth="2"
        />
        <circle
          cx={cx}
          cy={cy}
          r={radius + 3}
          fill="none"
          stroke="transparent"
          strokeWidth="15"
        />
        <g
          data-light-grip=""
          transform={
            'translate(' +
            (cx + Math.sin(angle) * (radius + 2)) +
            ' ' +
            (cy - Math.cos(angle) * (radius + 2)) +
            ')'
          }
        >
          <circle
            r="13"
            fill={'url(#' + uid + 'metal)'}
            stroke="#57361f"
            strokeWidth="2"
          />
          <path
            d="m-5-3-3 3 3 3m10-6 3 3-3 3"
            fill="none"
            stroke="#503c2f"
            strokeWidth="1.7"
          />
          <circle r="19" fill="transparent" />
        </g>
      </g>
    </svg>
  );
}
