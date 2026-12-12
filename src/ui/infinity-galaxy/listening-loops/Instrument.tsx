import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import {
  bellows,
  feather,
  friends,
  handle,
  hedda,
  horn,
  ring,
  table,
} from './art';
import {
  amplitude,
  combined,
  fixed,
  join,
  length,
  pipe,
  pressure,
  radius,
  route,
  split,
  type Stage,
  type Branch,
  type Note,
} from './waves';
type Finger = (e: PointerEvent<SVGSVGElement>) => void;
type Props = {
  stage: Stage;
  slide: number;
  time: number | null;
  held: number;
  from: number;
  note: Note | undefined;
  done: boolean;
  label: string;
  onDown: Finger;
  onMove: Finger;
  onUp: Finger;
  onCancel: Finger;
};
const ports: Branch[] = ['fixed', 'slide'];
export function Instrument({
  stage,
  slide,
  time,
  held,
  from,
  note,
  done,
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
      if (m) setGrip(Math.max(24, 22.5 / m.a));
    };
    change();
    const obs = new ResizeObserver(change);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const stem = { x: 390, y: 271 },
    height = time === null ? (note?.volume ?? 0) : amplitude(stage, slide),
    tip = time === null ? height * 0.62 : combined(stage, slide, time),
    squeeze =
      time !== null
        ? from > 0
          ? from * Math.max(0, 1 - time / 0.8)
          : Math.min(1, time * 5, Math.max(0, 1 - time) * 3)
        : held,
    hand = { x: slide + radius, y: (split.y + join.y) / 2 };
  return (
    <svg
      ref={field}
      data-loop-instrument=""
      role="group"
      aria-label={label}
      viewBox="0 0 540 310"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      onLostPointerCapture={onCancel}
    >
      <title>{label}</title>
      <image href={table} width="540" height="310" preserveAspectRatio="none" />
      <image href={hedda} x="22" y="185" width="70" height="98" />
      <image
        data-loop-friend=""
        href={friends[stage]}
        x="447"
        y="198"
        width="71"
        height="83"
        preserveAspectRatio="xMidYMax meet"
      />
      <g pointerEvents="none">
        <path
          d={'M245 42V95M245 195v34q0 15 16 15h49'}
          fill="none"
          stroke="#80512c"
          strokeWidth="13"
        />
        <path
          d={'M245 42V95M245 195v34q0 15 16 15h49'}
          fill="none"
          stroke="#d7a354"
          strokeWidth="8"
        />
        <image
          href={horn}
          x="304"
          y="218"
          width="75"
          height="53"
          preserveAspectRatio="none"
        />
        {ports.map((side) => {
          const c = side === 'fixed' ? fixed : slide,
            l = length(c),
            d = pipe(side, slide),
            hue = side === 'fixed' ? '#477e99' : '#976045';
          return (
            <g key={side} data-loop-path={side} data-length={l}>
              <path
                d={d}
                fill="none"
                stroke="#714b39"
                strokeWidth="18"
                strokeLinejoin="round"
              />
              <path
                d={d}
                fill="none"
                stroke={side === 'fixed' ? '#cedfe1' : '#edc9a0'}
                strokeWidth="15"
              />
              <path
                d={d}
                fill="none"
                stroke={hue}
                strokeOpacity=".38"
                strokeWidth="8"
              />
              <path
                d={d}
                transform="translate(0 -3)"
                fill="none"
                stroke="#fff9db"
                strokeOpacity=".72"
                strokeWidth="2.4"
              />
              {Array.from({ length: 27 }, (_, i) => {
                const s = ((i + 1) * l) / 28,
                  at = route(side, slide, s),
                  v =
                    time === null
                      ? note
                        ? pressure(stage, s, 2.13)
                        : 0
                      : pressure(stage, s, time);
                return (
                  <ellipse
                    key={i}
                    data-loop-bead={side + '-' + i}
                    cx={at.x + at.tx * v * 4}
                    cy={at.y + at.ty * v * 4}
                    rx="2.5"
                    ry="3"
                    fill={i % 3 ? hue : '#ffedac'}
                  />
                );
              })}
            </g>
          );
        })}
        {[split, join].map((p, i) => (
          <image
            key={i}
            href={ring}
            x={p.x - 18}
            y={p.y - 17}
            width="36"
            height="25"
            preserveAspectRatio="none"
            transform={i ? 'rotate(180 ' + p.x + ' ' + p.y + ')' : undefined}
          />
        ))}
        {[split.y, join.y].map((y) => (
          <g key={y}>
            <path
              d={'M297 ' + (y - 8) + 'v16m10-16v16'}
              stroke="#86562c"
              strokeWidth="4"
            />
            <path
              d={'M299 ' + (y - 7) + 'v14m6-14v14'}
              stroke="#efd595"
              strokeWidth="2"
            />
          </g>
        ))}
        <ellipse cx={stem.x} cy={stem.y + 4} rx="13" ry="5" fill="#9c6f3a" />
        {note && (
          <g data-loop-range="" data-volume={note.volume} opacity=".32">
            {[-1, 1].map((s) => (
              <path
                key={s}
                d={'M' + stem.x + ' ' + stem.y + 'v-46'}
                transform={
                  'rotate(' +
                  s * note.volume * 35 +
                  ' ' +
                  stem.x +
                  ' ' +
                  stem.y +
                  ')'
                }
                stroke="#6f5239"
                strokeWidth="2"
                strokeDasharray="3 4"
              />
            ))}
          </g>
        )}
        <g
          data-loop-plume=""
          data-tip={tip}
          transform={'rotate(' + tip * 35 + ' ' + stem.x + ' ' + stem.y + ')'}
        >
          <image
            href={feather}
            x={stem.x - 13}
            y={stem.y - 51}
            width="27"
            height="51"
            preserveAspectRatio="none"
          />
        </g>
      </g>
      <g
        data-loop-pump=""
        transform={'translate(245 82) scale(1 ' + (1 - squeeze * 0.26) + ')'}
      >
        <image
          href={bellows}
          x="-22"
          y="-62"
          width="44"
          height="62"
          preserveAspectRatio="none"
        />
        <circle data-loop-grip="pump" cy="-35" r={grip} fill="transparent" />
      </g>
      <g
        data-loop-handle=""
        transform={'translate(' + hand.x + ' ' + hand.y + ')'}
      >
        <image
          href={handle}
          x="-30"
          y="-9"
          width="60"
          height="18"
          preserveAspectRatio="none"
        />
        {!done && (
          <>
            <path
              d="M-20 0h38l-8-5m8 5-8 5"
              fill="none"
              stroke="#784622"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              data-loop-cue=""
              d="M-20 0h38l-8-5m8 5-8 5"
              fill="none"
              stroke="#fff3ac"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle
              data-loop-grip="slide"
              r={Math.max(grip, 30)}
              fill="transparent"
            />
          </>
        )}
      </g>
    </svg>
  );
}
