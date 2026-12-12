import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import {
  portraits,
  valley,
  basket,
  front,
  handle,
  dagny,
  blanket,
} from './art';
import {
  car,
  guests,
  other,
  type Bank,
  type Stage,
  type Stop,
  type Passenger,
} from './journeys';
type P = { x: number; y: number };
type Finger = (e: PointerEvent<SVGSVGElement>) => void;
function place(stage: Stage, id: Passenger, bank: Bank): P {
  const i = guests[stage]?.indexOf(id) ?? 0;
  return {
    x: bank ? 498 - (i % 2) * 77 : 42 + (i % 2) * 77,
    y: 149 + Math.floor(i / 2) * 93,
  };
}
type Props = {
  stage: Stage;
  stop: Stop;
  loaded: readonly Passenger[];
  progress: number;
  drag: { id: Passenger; at: P } | undefined;
  risk: readonly Passenger[] | undefined;
  arrivals: readonly Passenger[];
  finished: boolean;
  done: boolean;
  cue: Passenger | undefined;
  label: string;
  onDown: Finger;
  onMove: Finger;
  onUp: Finger;
  onCancel: Finger;
};
export function Garden({
  stage,
  stop,
  loaded,
  progress,
  drag,
  risk,
  arrivals,
  finished,
  done,
  cue,
  label,
  onDown,
  onMove,
  onUp,
  onCancel,
}: Props) {
  const ref = useRef<SVGSVGElement>(null),
    [grip, setGrip] = useState(25);
  useLayoutEffect(() => {
    const el = ref.current;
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
  const pos = car(stop.bank, progress),
    w = stage ? 112 : 91,
    hang = pos.y - 84,
    opposite = other(stop.bank),
    items = guests[stage] ?? [];
  const seat = (i: number) => ({
    x: pos.x + (stage ? 2 + i * 31 : 14),
    y: pos.y - 25,
  });
  const animal = (id: Passenger, at: P, size: number, canGrab: boolean) => (
    <g
      key={id}
      data-cable-guest={id}
      data-x={at.x}
      data-y={at.y}
      transform={'translate(' + at.x + ' ' + at.y + ')'}
    >
      <image
        data-cable-portrait={id}
        href={portraits[id]}
        x={-size / 2}
        y={-size / 2}
        width={size}
        height={size}
        preserveAspectRatio="xMidYMax meet"
      />
      {cue === id && (
        <path
          data-cable-cue=""
          d="M-8 -4l11 -2 -5 -4m5 4-4 5"
          stroke="#fff09f"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {canGrab && (
        <rect
          data-cable-grip={id}
          x={-Math.max(size / 2, grip)}
          y={-Math.max(size / 2, grip)}
          width={Math.max(size, 2 * grip)}
          height={Math.max(size, 2 * grip)}
          fill="transparent"
        />
      )}
    </g>
  );
  const shore = (
    <>
      {finished && (
        <image
          data-cable-blanket=""
          href={blanket}
          x={365}
          y={212}
          width="175"
          height="104"
          preserveAspectRatio="none"
        />
      )}
      {items
        .filter((id) => !loaded.includes(id) && drag?.id !== id)
        .map((id) => {
          const bank = stop.places[id],
            idx = arrivals.indexOf(id);
          const at =
            finished && idx >= 0
              ? { x: 438 + (idx % 2) * 62, y: 213 + Math.floor(idx / 2) * 49 }
              : place(stage, id, bank);
          return animal(
            id,
            at,
            finished ? 52 : 66,
            !done && !finished && bank === stop.bank,
          );
        })}
    </>
  );
  return (
    <svg
      ref={ref}
      data-cable-scene=""
      viewBox={finished ? '310 103 230 207' : '0 0 540 310'}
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
        href={valley}
        width="540"
        height="310"
        preserveAspectRatio="none"
      />
      <g pointerEvents="none">
        {([0, 1] as const).map((bank) => (
          <g
            key={bank}
            transform={bank ? 'translate(540 0) scale(-1 1)' : undefined}
          >
            <path
              d="M0 173l144-11 13 12-157 16zM0 261l151-12 11 13L0 279z"
              fill="#828549"
              stroke="#566532"
              strokeWidth="3"
            />
            <path
              d="M0 179l157-12v8L0 189zM0 267l161-12v9L0 279z"
              fill="#b38e61"
              stroke="#715434"
              strokeWidth="2"
            />
            <path
              d="M15 176l83-8m-67 96 87-8"
              stroke="#b6c66b"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M149 186l20-4 4 25-26 7z"
              fill="#bfa075"
              stroke="#825f39"
              strokeWidth="2"
            />
          </g>
        ))}
      </g>
      <path
        d="M5 67L171 85Q270 123 369 85L535 67"
        stroke="#483b32"
        fill="none"
        strokeWidth="4"
      />
      <path
        d="M5 66L171 84Q270 122 369 84L535 66"
        stroke="#c6a575"
        fill="none"
        strokeWidth="1.4"
        strokeDasharray="3 4"
      />
      {!finished && shore}
      <g pointerEvents="none">
        <circle
          data-cable-pulley=""
          cx={pos.x}
          cy={hang - 6}
          r="8"
          fill="#b6492d"
          stroke="#60382b"
          strokeWidth="2"
        />
        <path
          d={'M' + (pos.x - 5) + ' ' + (hang - 6) + 'h10m-5-5v10'}
          stroke="#ffc878"
          strokeWidth="2"
          transform={
            'rotate(' +
            progress * (stop.bank ? -1 : 1) * 1440 +
            ' ' +
            pos.x +
            ' ' +
            (hang - 6) +
            ')'
          }
        />
        <path
          d={
            'M' +
            pos.x +
            ' ' +
            hang +
            'L' +
            (pos.x - w * 0.41) +
            ' ' +
            (pos.y - 10) +
            'M' +
            pos.x +
            ' ' +
            hang +
            'L' +
            (pos.x + w * 0.41) +
            ' ' +
            (pos.y - 10)
          }
          stroke="#7f5039"
          strokeWidth="3.5"
          fill="none"
        />
        <image
          data-cable-car-body=""
          data-x={pos.x}
          data-y={pos.y}
          href={basket}
          x={pos.x - w / 2}
          y={pos.y - 18}
          width={w}
          height="48"
          preserveAspectRatio="none"
        />
        <image
          data-cable-driver=""
          href={dagny}
          x={pos.x - w * 0.41}
          y={pos.y - 55}
          width="35"
          height="54"
        />
      </g>
      {loaded.map((id, i) =>
        drag?.id === id ? null : animal(id, seat(i), 37, !done),
      )}
      <image
        href={front}
        x={pos.x - w / 2}
        y={pos.y - 3.6}
        width={w}
        height="33.6"
        preserveAspectRatio="none"
        pointerEvents="none"
      />
      <g transform={'translate(' + pos.x + ' ' + (pos.y + 54) + ')'}>
        <path
          d={'M' + -w * 0.26 + ' -24q2 15 11 21'}
          stroke="#c58b4f"
          strokeWidth="3"
          fill="none"
        />
        <image
          data-cable-handle=""
          href={handle}
          x="-25"
          y="-8"
          width="50"
          height="16"
        />
        {!done && !finished && (
          <circle data-cable-grip="handle" cx="4" r={grip} fill="transparent" />
        )}
      </g>
      {risk && (
        <g
          data-cable-warning=""
          pointerEvents="none"
          transform={'translate(' + (stop.bank ? 459 : 83) + ' 63)'}
        >
          <path
            d="M-46-28h92q10 0 10 10v30q0 11-11 11H6l-12 12 1-12h-42q-10 0-10-10v-31q0-10 11-10z"
            fill="#fff5c9"
            stroke="#a56c36"
            strokeWidth="2"
          />
          {risk.map((id, i) => (
            <image
              key={id}
              data-cable-needs={id}
              href={portraits[id]}
              x={-43 + i * 44}
              y="-20"
              width="39"
              height="37"
            />
          ))}
        </g>
      )}
      {drag && animal(drag.id, drag.at, 66, false)}
      {finished && shore}
      <g data-cable-destination={opposite} pointerEvents="none" />
    </svg>
  );
}
