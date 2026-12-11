import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { PointerEvent } from 'react';
import { gateHeight, gateRadius, gateX, scenePoint, tracePath } from './flight';
import type { Flight, Gate, Trim } from './flight';
import hangar from './hangar.webp';
import meadow from './meadow.webp';

export function Mark({ kind }: { kind: Gate }) {
  return kind === 'star' ? (
    <path
      d="m0-14 4 9 10 1-8 7 3 10-9-5-9 5 3-10-8-7 10-1Z"
      fill="#ffe58c"
      stroke="#573c3a"
      strokeWidth="2"
    />
  ) : (
    <g fill="#ffb5a4" stroke="#773d4b" strokeWidth="1.5">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse
          key={a}
          cx="0"
          cy="-7"
          rx="5.7"
          ry="8"
          transform={'rotate(' + a + ')'}
        />
      ))}
      <circle r="5" fill="#f3c054" />
    </g>
  );
}
function Plane({ clip, tail }: { clip: number; tail: number }) {
  const clipX = 236 - clip * 42,
    tailY = 198 - tail * 28;
  return (
    <g>
      <path
        d="M66 142 402 201 107 235 151 206Z"
        fill="#e1dac6"
        stroke="#56484e"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M66 142 402 201 154 198Z"
        fill="#fff5d5"
        stroke="#84776e"
        strokeWidth="2"
      />
      <path d="M120 159 362 197 164 180Z" fill="#d37367" />
      <path
        d="M107 235 402 201 154 218Z"
        fill="#f3e5c4"
        stroke="#766452"
        strokeWidth="2"
      />
      <path d="M151 206 402 201 155 219Z" fill="#bba681" />
      <path
        d={`M132 202 63 ${tailY} 86 ${tailY + 14} 146 218Z`}
        fill="#81bdbc"
        stroke="#34575b"
        strokeWidth="3"
        data-glider-flap=""
      />
      <path
        d="M133 199 145 218"
        stroke="#347575"
        strokeWidth="3"
        strokeDasharray="3 3"
      />
      <g
        data-glider-clip=""
        transform={`translate(${clipX} 214) rotate(-8)`}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M-9-9v17c0 12 17 12 17 0v-24c0-7-10-7-10 0V6"
          stroke="#4d5966"
          strokeWidth="8"
        />
        <path
          d="M-9-9v17c0 12 17 12 17 0v-24c0-7-10-7-10 0V6"
          stroke="#f8eed2"
          strokeWidth="4"
        />
      </g>
    </g>
  );
}
const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));
export function Workbench({
  trim,
  setTrim,
  first,
  kept,
}: {
  trim: Trim;
  setTrim: (next: Trim) => void;
  first: boolean;
  kept: readonly Flight[];
}) {
  const grip = useRef<{ id: number; part: 'clip' | 'tail' } | null>(null);
  function drag(e: PointerEvent<SVGSVGElement>, starting: boolean) {
    const svg = e.currentTarget,
      matrix = svg.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      matrix.inverse(),
    );
    if (starting) {
      if (
        !e.isPrimary ||
        e.button !== 0 ||
        grip.current ||
        p.y < 133 ||
        p.y > 283 ||
        p.x < 31 ||
        p.x > 382
      )
        return;
      grip.current = { id: e.pointerId, part: p.x < 129 ? 'tail' : 'clip' };
      svg.setPointerCapture(e.pointerId);
    }
    if (grip.current?.id !== e.pointerId) return;
    if (grip.current.part === 'clip')
      setTrim({ ...trim, clip: clamp(Math.round((236 - p.x) / 42), -2, 2) });
    else setTrim({ ...trim, tail: clamp(Math.round((198 - p.y) / 28), -1, 1) });
  }
  function clear(e: PointerEvent<SVGSVGElement>) {
    if (grip.current?.id === e.pointerId) grip.current = null;
  }
  return (
    <div className="glider-panel">
      <img alt="" src={hangar} draggable={false} />
      <svg
        viewBox="0 0 600 400"
        aria-hidden="true"
        data-glider-bench=""
        onPointerDown={(e) => drag(e, true)}
        onPointerMove={(e) => drag(e, false)}
        onPointerUp={clear}
        onPointerCancel={clear}
        onLostPointerCapture={clear}
      >
        <path
          d="M126 249 344 249"
          stroke="#bfa773"
          strokeWidth="2"
          strokeDasharray="2 6"
          fill="none"
        />
        {[-2, -1, 0, 1, 2].map((n) => (
          <circle
            key={n}
            cx={236 - n * 42}
            cy="249"
            r={n === trim.clip ? 5 : 3}
            fill={n === trim.clip ? '#ffe9a8' : '#8fa19b'}
          />
        ))}
        {(['flower', 'star'] as const).map((id, i) => (
          <g
            key={id}
            transform={`translate(${270 + i * 49} 112)`}
            data-glider-workshop-gift={id}
          >
            <circle r="18" fill="#243f47" stroke="#dac69c" strokeWidth="2" />
            <Mark kind={id} />
            {kept.some((f) => f.gate === id) && (
              <path
                d="M10 10l5 8 13-16"
                fill="none"
                stroke="#fbebae"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>
        ))}
        <Plane {...trim} />
        {first && (
          <path
            d="M312 273q-24 8-53 1m11-7-13 6 11 8"
            stroke="#fff5b4"
            strokeWidth="5"
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
            data-glider-cue="slide"
          />
        )}
      </svg>
    </div>
  );
}

function Ring({ kind, earned }: { kind: Gate; earned: boolean }) {
  const { x, y } = scenePoint({ x: gateX, height: gateHeight[kind], pitch: 0 });
  const col = kind === 'flower' ? '#ff9b83' : '#ffe19a';
  return (
    <g
      transform={`translate(${x} ${y})`}
      data-glider-ring={kind}
      data-earned={earned}
    >
      <path
        d={`M13 ${-gateRadius * 192}q14 -4 23 -16v54`}
        stroke="#795534"
        strokeWidth="3"
        fill="none"
      />
      <ellipse
        rx="12"
        ry={gateRadius * 192}
        fill="none"
        stroke="#684034"
        strokeWidth="6"
      />
      <ellipse
        rx="12"
        ry={gateRadius * 192}
        fill="none"
        stroke={col}
        strokeWidth="4"
        strokeDasharray={kind === 'star' ? '8 3' : '3 2'}
      />
      <g transform="translate(39 -21)">
        <Mark kind={kind} />
      </g>
      {earned && (
        <path
          d="M11 -27q10 2 22 -6l6 9 -10 -2q-7 9-16 5Z"
          fill={col}
          stroke="#695442"
          strokeWidth="1.7"
        />
      )}
    </g>
  );
}
const motionAllowed = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !document.querySelector('.infinity-galaxy[data-motion="off"]');
function observeMotion(fn: () => void) {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)'),
    host = document.querySelector('.infinity-galaxy[data-motion]'),
    observer = new MutationObserver(fn);
  query.addEventListener('change', fn);
  if (host)
    observer.observe(host, {
      attributes: true,
      attributeFilter: ['data-motion'],
    });
  return () => {
    query.removeEventListener('change', fn);
    observer.disconnect();
  };
}
export function Airfield({
  flight,
  kept,
  showBoth,
}: {
  flight: Flight;
  kept: readonly Flight[];
  showBoth: boolean;
}) {
  const motion = useSyncExternalStore(observeMotion, motionAllowed);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!motion) return;
    let frame = 0;
    const beginning = performance.now();
    function tick(now: number) {
      const t = Math.min(1, (now - beginning) / 1650);
      setElapsed(t);
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [motion]);
  const i = Math.round((motion ? elapsed : 1) * (flight.path.length - 1)),
    current = flight.path[i] ?? flight.path[0];
  const p = scenePoint(current);
  return (
    <div className="glider-panel">
      <img alt="" src={meadow} draggable={false} />
      <svg viewBox="0 0 600 400" aria-hidden="true" data-glider-field="">
        {(showBoth ? kept : [flight]).map((f, n) => (
          <path
            key={n}
            data-glider-trace={f.gate ?? 'miss'}
            d={tracePath(f)}
            fill="none"
            stroke={f.gate === 'flower' ? '#ffb8a4' : '#fff0aa'}
            strokeWidth={f === flight ? 4.5 : 3}
            strokeLinecap="round"
            strokeDasharray={f.gate === 'star' ? '2 7' : '9 6'}
          />
        ))}
        <Ring kind="star" earned={kept.some((f) => f.gate === 'star')} />
        <Ring kind="flower" earned={kept.some((f) => f.gate === 'flower')} />
        <g
          data-glider-flying=""
          data-at={i}
          transform={`translate(${p.x} ${p.y}) rotate(${(-current.pitch * 180) / Math.PI}) scale(.18) translate(-268 -205)`}
        >
          <Plane {...flight.trim} />
        </g>
      </svg>
    </div>
  );
}
