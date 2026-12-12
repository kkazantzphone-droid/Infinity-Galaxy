import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { ticketCopy } from './copy';
import { leverStop, toothPitch, type PressPosition } from './ratchet';
import art from './workshop.webp';
const stamps = [
  { ink: '#bc8431', d: 'm0-14 4 9 10 1-8 7 3 10-9-5-9 5 2-10-7-7 10-1Z' },
  {
    ink: '#55528f',
    d: 'M6-14C-8-10-7 4 4 8Q9 11 15 7Q10 19-4 14Q-19 9-14-4Q-9-17 6-14Z',
  },
  {
    ink: '#a64c63',
    d: 'M0-5q-8-15-13-6-4 5 4 10-13 0-9 7 4 6 13 1-7 11 0 14 7 1 7-11 7 11 12 4 4-6-6-10 13-1 8-8-5-5-12 0 3-13-4-11-6 2-4 10Z',
  },
  {
    ink: '#d58a26',
    d: 'M0-9a9 9 0 1 1 0 18 9 9 0 1 1 0-18ZM-1-16v4m1 24v4M-16 0h4m24 0h4M-11-11l3 3m16 16 3 3M11-11 8-8M-8 8l-3 3',
  },
];
function Motif({ tooth }: { tooth: number }) {
  if (tooth < 1) return null;
  const mark = stamps[(tooth - 1) % 4];
  if (!mark) return null;
  return (
    <g data-gwen-motif={(tooth - 1) % 4}>
      <path
        d={mark.d}
        fill={mark.ink}
        fillRule="evenodd"
        stroke={mark.ink}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {(tooth - 1) % 4 === 2 && <circle r="3.3" fill="#edc26b" />}
    </g>
  );
}
export function TicketArt({ tooth, back }: { tooth: number; back: boolean }) {
  return (
    <svg
      className="gwen-paper"
      viewBox="0 0 112 66"
      aria-hidden="true"
      data-gwen-face={back ? 'back' : 'front'}
    >
      <path
        d="M7 3h98q0 7 5 8v8q-8 2-8 9t8 9v17q-7 0-7 8H8q0-8-6-8V37q8-2 8-9t-8-9v-9q5-1 5-7Z"
        fill={back ? '#e1ba76' : '#ffdf9f'}
        stroke="#855832"
        strokeWidth="2"
      />
      <rect
        x="17"
        y="9"
        width="79"
        height="46"
        rx="9"
        fill="none"
        stroke="#ae7444"
        strokeDasharray="3 3"
      />
      {back && (
        <g transform="translate(56 32)">
          <path
            d="m-14 9-4 19 9-4 4 5 3-17m12-3 7 18-9-3-4 5-4-17"
            fill="#9c5250"
          />
          <circle r="19" fill="#ecd49c" stroke="#a46741" strokeWidth="3" />
        </g>
      )}
      <g transform={'translate(56 31) scale(' + (back ? 0.69 : 1.18) + ')'}>
        <Motif tooth={tooth} />
      </g>
      <path d="m13 16 3-3m80 32 3-3" stroke="#fef0c5" strokeWidth="2" />
    </svg>
  );
}
function rack(tooth: number) {
  const d = tooth * 43;
  return {
    x: d < 0 ? 289 + d * 0.14 : 289 - 0.38 * d - 0.0014 * d * d,
    y: d < 0 ? 217 + d * 0.81 : 217 + d * 0.68,
    angle: d <= 0 ? 6 : 8 + Math.min(31, d * 0.17),
  };
}
const leverAngle = (p: { x: number; y: number }) =>
  (Math.atan2(p.y - 183, p.x - 291) * 180) / Math.PI;
const woodPivot = { x: 291, y: 183 },
  knob = { x: 209, y: 144 },
  rest = leverAngle(knob);
export function GwenBooth({
  pos,
  move,
  restore,
  stamp,
  finished,
  words,
}: {
  pos: PressPosition;
  move: (n: number) => void;
  restore: (p: PressPosition) => void;
  stamp: () => void;
  finished: boolean;
  words: ReturnType<typeof ticketCopy>;
}) {
  const id = useId(),
    scene = useRef<SVGSVGElement>(null),
    stampFinger = useRef<number | null>(null),
    [hitSize, setHitSize] = useState(90),
    hand = useRef<{
      id: number;
      start: PressPosition;
      angle: number;
      inverse: DOMMatrix;
      travel: number;
    } | null>(null);
  useLayoutEffect(() => {
    const svg = scene.current;
    if (!svg) return;
    const measure = () => {
      const scale = svg.getScreenCTM()?.a;
      if (scale) setHitSize(46 / scale);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);
  const tooth = pos.wheel / toothPitch,
    whole = Math.floor(tooth),
    frac = tooth - whole;
  const gear =
    Array.from({ length: 12 }, (_, i) => [
      [i * 30 - 12, 32],
      [i * 30 + 4, 43],
      [i * 30 + 9, 43],
      [i * 30 + 12, 32],
    ])
      .flat()
      .map(([deg = 0, r = 0], i) => {
        const a = (deg * Math.PI) / 180;
        return (
          (i ? 'L' : 'M') +
          (r * Math.cos(a)).toFixed(2) +
          ' ' +
          (r * Math.sin(a)).toFixed(2)
        );
      })
      .join('') + 'Z';
  function start(e: PointerEvent<SVGGElement>) {
    if (finished || !e.isPrimary || e.button !== 0 || hand.current) return;
    const m = e.currentTarget.ownerSVGElement?.getScreenCTM();
    if (!m) return;
    const inverse = m.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
    hand.current = {
      id: e.pointerId,
      start: pos,
      angle: leverAngle(p),
      inverse,
      travel: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function drag(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.inverse);
    if (Math.hypot(p.x - woodPivot.x, p.y - woodPivot.y) < 20) return;
    const a = ((leverAngle(p) - h.angle + 540) % 360) - 180;
    h.travel = Math.max(h.travel, Math.abs(a));
    move(Math.min(leverStop, Math.max(0, h.start.lever + a / 7.5)));
  }
  function cancel(pointer: number) {
    const h = hand.current;
    if (h?.id === pointer) {
      hand.current = null;
      restore(h.start);
    }
  }
  const strip = Array.from({ length: 8 }, (_, i) => {
    const k = whole + i - 3,
      offset = tooth - k;
    return { k, ...rack(offset) };
  });
  return (
    <svg
      ref={scene}
      className="gwen-booth"
      viewBox="0 17 550 326"
      role="group"
      aria-label={words.title}
      data-gwen-booth=""
      data-gwen-rest-angle={rest}
    >
      <defs>
        <clipPath id={id + 'stock'}>
          <path d="M264 144Q280 144 309 145L322 226Q315 270 295 305L245 358H105Q208 285 249 221Z" />
        </clipPath>
        <linearGradient id={id + 'brass'} x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#fff0a0" />
          <stop offset=".4" stopColor="#d39a43" />
          <stop offset=".75" stopColor="#bd782a" />
          <stop offset="1" stopColor="#ffe7a0" />
        </linearGradient>
        <radialGradient id={id + 'knob'} cx=".33" cy=".24" r=".82">
          <stop stopColor="#ebaf76" />
          <stop offset=".24" stopColor="#ba7040" />
          <stop offset=".67" stopColor="#94512c" />
          <stop offset="1" stopColor="#62381f" />
        </radialGradient>
      </defs>
      <image href={art} width="550" height="366.667" />
      <g clipPath={'url(#' + id + 'stock)'}>
        {strip.map(({ k, x, y, angle }) => (
          <g
            key={k}
            data-gwen-stock={k}
            transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ')'}
          >
            <rect
              x="-32"
              y="-25"
              width="64"
              height="51"
              fill={k % 2 ? '#f7d388' : '#ffe6b4'}
            />
            <path d="M-25 16h50" stroke="#bc8056" strokeDasharray="2 4" />
            <g transform="scale(.83)">
              <Motif tooth={k} />
            </g>
          </g>
        ))}
      </g>
      <g
        data-gwen-wheel={pos.wheel}
        transform={
          'translate(384 183) scale(.8 1) rotate(' + pos.wheel * 7.5 + ')'
        }
      >
        <path
          d={gear}
          fill={'url(#' + id + 'brass)'}
          stroke="#6b442b"
          strokeWidth="2.5"
        />
        <circle r="24" fill="#ac733b" stroke="#81502d" />
        {[0, 90, 180, 270].map((a) => (
          <path
            key={a}
            transform={'rotate(' + a + ')'}
            d="M-4-20q4-3 8 0L1-7Z"
            fill="#65412d"
          />
        ))}
        <circle r="7" fill="#e3b959" stroke="#71432a" />
      </g>
      <g
        transform={
          'translate(384 183) scale(.8 1) rotate(' + pos.lever * 7.5 + ' 0 0)'
        }
        data-gwen-drive={pos.lever}
      >
        <path
          d="M1 2-38-21-46-27"
          fill="none"
          stroke="#745236"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <g
          transform={
            'rotate(' +
            ((((pos.wheel - pos.lever) % toothPitch) + toothPitch) %
              toothPitch) *
              3 +
            ' -43 -25)'
          }
        >
          <path
            d="m-46-28 4 1 11-2 8-7-2 10-13 6-7-2Z"
            fill="#ecc574"
            stroke="#69432b"
            strokeWidth="1.8"
          />
          <circle cx="-43" cy="-25" r="2.3" fill="#68462f" />
        </g>
      </g>
      <g data-gwen-pawl={frac} transform={'rotate(' + -11 * frac + ' 416 222)'}>
        <path
          d="M420 226l-10-2-9-15-1-9 12 8 8 11Z"
          fill="#88a995"
          stroke="#553e30"
          strokeWidth="2.5"
        />
        <circle cx="416" cy="222" r="3" fill="#ffe1a0" />
      </g>
      <rect
        data-gwen-window=""
        x="268"
        y="198"
        width="43"
        height="39"
        rx="7"
        fill="none"
        stroke={pos.lever === 0 && whole > 0 ? '#ffe899' : '#bb8041'}
        strokeWidth="3.5"
      />
      <g
        data-gwen-stamper=""
        role="button"
        aria-label={words.stamp}
        aria-disabled={finished}
        tabIndex={finished ? -1 : 0}
        onPointerDown={(e) => {
          if (
            finished ||
            !e.isPrimary ||
            e.button !== 0 ||
            stampFinger.current !== null
          )
            return;
          stampFinger.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.preventDefault();
        }}
        onPointerUp={(e) => {
          if (stampFinger.current !== e.pointerId) return;
          stampFinger.current = null;
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            e.currentTarget.releasePointerCapture(e.pointerId);
          if (
            !finished &&
            e.currentTarget.contains(
              document.elementFromPoint(e.clientX, e.clientY),
            )
          )
            stamp();
          e.preventDefault();
        }}
        onPointerCancel={(e) => {
          if (stampFinger.current === e.pointerId) stampFinger.current = null;
        }}
        onLostPointerCapture={(e) => {
          if (stampFinger.current === e.pointerId) stampFinger.current = null;
        }}
        onClick={(e) => {
          if (!finished && e.detail === 0) stamp();
        }}
        onKeyDown={(e) => {
          if (!finished && (e.key === ' ' || e.key === 'Enter')) {
            e.preventDefault();
            if (!e.repeat) stamp();
          }
        }}
      >
        <path
          d="M273 194h34l5 8-3 5h-40l-2-5Z"
          fill={'url(#' + id + 'brass)'}
          stroke="#72452b"
          strokeWidth="2"
        />
        <rect
          data-gwen-stamp-hit=""
          x={289 - Math.max(58, hitSize) / 2}
          y={201 - Math.max(48, hitSize) / 2}
          width={Math.max(58, hitSize)}
          height={Math.max(37, hitSize / 2) + Math.max(24, hitSize / 2)}
          rx="7"
          fill="transparent"
        />
      </g>
      <g
        data-gwen-lever=""
        pointerEvents="none"
        role="slider"
        aria-label={words.lever}
        aria-valuemin={0}
        aria-valuemax={leverStop}
        aria-valuenow={pos.lever}
        aria-disabled={finished}
        tabIndex={finished ? -1 : 0}
        onKeyDown={(e) => {
          if (finished) return;
          let next;
          switch (e.key) {
            case 'ArrowUp':
            case 'ArrowRight':
              next = pos.lever + 1;
              break;
            case 'ArrowDown':
            case 'ArrowLeft':
              next = pos.lever - 1;
              break;
            case 'End':
              next = leverStop;
              break;
            case 'Home':
              next = 0;
              break;
            case 'PageUp':
              next = pos.lever + toothPitch;
              break;
            case 'PageDown':
              next = pos.lever - toothPitch;
              break;
            case ' ':
            case 'Enter':
              next = pos.lever === 0 ? toothPitch : 0;
              break;
            default:
              return;
          }
          e.preventDefault();
          move(next);
        }}
        transform={'rotate(' + pos.lever * 7.5 + ' 291 183)'}
        onPointerDown={start}
        onPointerMove={drag}
        onPointerUp={(e) => {
          const h = hand.current;
          if (h?.id !== e.pointerId) return;
          drag(e);
          hand.current = null;
          if (h.travel < 2.5) move(h.start.lever === 0 ? toothPitch : 0);
        }}
        onPointerCancel={(e) => cancel(e.pointerId)}
        onLostPointerCapture={(e) => cancel(e.pointerId)}
      >
        <path
          d="M296 185Q294 189 288 187L208 151l3-12 80 36Z"
          fill={'url(#' + id + 'brass)'}
          stroke="#79502b"
          strokeWidth="2"
        />
        <circle
          cx="291"
          cy="183"
          r="8"
          fill="#b7813e"
          stroke="#70482d"
          strokeWidth="2"
        />
        <g data-gwen-handle="" pointerEvents="all">
          <ellipse
            cx="209"
            cy="144"
            rx="19"
            ry="17"
            fill={'url(#' + id + 'knob)'}
            stroke="#603820"
            strokeWidth="2.4"
          />
          <path
            d="M198 140q4-7 10-6"
            fill="none"
            stroke="#efb47d"
            strokeWidth="2.5"
            opacity=".8"
          />
          <circle
            cx="209"
            cy="144"
            r={Math.max(45, hitSize / 2)}
            fill="transparent"
            data-gwen-grip=""
          />
        </g>
      </g>
      {!finished && pos.wheel === 0 && pos.lever === 0 && (
        <g
          data-gwen-cue=""
          fill="none"
          pointerEvents="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M214 135 Q223 120 239 108 M227 109 L239 108 L235 120"
            stroke="#573923"
            strokeWidth="7"
          />
          <path
            d="M214 135 Q223 120 239 108 M227 109 L239 108 L235 120"
            stroke="#fff2a1"
            strokeWidth="3.2"
          />
        </g>
      )}
    </svg>
  );
}
