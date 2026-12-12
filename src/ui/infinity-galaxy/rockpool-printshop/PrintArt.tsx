import { useId, useRef } from 'react';
import type { PointerEvent } from 'react';
import { shades } from './printing';
import type { Impression, Motif, Point, PrintState, Strip } from './printing';
import studio from './bench.webp';
import line from './line.webp';

const centre = { x: 304, y: 231 };
const benchScale = 1.7;
function Carving({ motif }: { motif: Motif }) {
  if (motif === 'fish')
    return (
      <g>
        <path
          fill="white"
          d="M-89-37Q-68-34-53-13Q-32-37-4-37Q8-52 29-52L22-34Q63-29 89 0Q77 24 48 32Q39 35 25 36L31 48Q13 45 4 37Q-31 40-54 15Q-67 31-87 37Q-84 16-72 0Q-85-16-89-37Z"
        />
        <g fill="none" stroke="black" strokeWidth="3" strokeLinecap="round">
          <path d="M48-26Q34-2 48 24M-81-28l23 24m-20 1 17 2m-19 25 20-19M76 8q6 1 9-1M3-40l13-6" />
          {[-39, -17, 5, 26].map((x, i) => (
            <path
              key={x}
              d={
                'M' +
                x +
                ' ' +
                (-16 + (i === 0 ? 5 : 0)) +
                'q12 7 0 15m-4 3q10 6 0 12'
              }
            />
          ))}
        </g>
        <circle cx="60" cy="-10" r="5.6" fill="black" />
        <circle cx="61" cy="-11" r="1.6" fill="white" />
      </g>
    );
  return (
    <g>
      <path
        fill="white"
        d="M-83 20Q-94 8-83-2Q-88-23-73-28Q-69-45-51-42Q-36-57-21-46Q-4-58 12-46Q32-55 43-40Q63-45 71-28Q88-22 84-9Q96 3 82 20Q60 33 23 43L25 50Q11 55-2 47L-14 40Q-55 35-83 20Z"
      />
      <g fill="none" stroke="black" strokeWidth="3.1" strokeLinecap="round">
        <path d="M-76 9q28 10 69 26M-71-14q34 21 65 47M-54-32q28 23 49 62M-31-39Q-14-14-1 33M-9-40q5 30 12 70M14-39q0 26-7 69M37-34Q22-5 10 31M60-23Q31 3 13 32M76-6Q44 14 15 35M76 13 20 38" />
      </g>
    </g>
  );
}
function Inked({
  motif,
  strips,
  wood = false,
}: {
  motif: Motif;
  strips: readonly Strip[];
  wood?: boolean;
}) {
  const mask = useId();
  return (
    <g>
      <defs>
        <mask
          id={mask}
          maskUnits="userSpaceOnUse"
          x="-92"
          y="-62"
          width="184"
          height="124"
        >
          <Carving motif={motif} />
        </mask>
      </defs>
      <g mask={'url(#' + mask + ')'}>
        {wood && (
          <rect x="-91" y="-60" width="182" height="120" fill="#dca56d" />
        )}
        {strips.map((s) => (
          <rect
            data-print-band={s.ink}
            key={s.left}
            x={s.left}
            y="-59"
            width={s.right - s.left}
            height="118"
            fill={shades[s.ink]}
          />
        ))}
      </g>
    </g>
  );
}
function ImpressionArt({ mark }: { mark: Impression }) {
  return (
    <g
      data-print-impression={mark.motif}
      transform={
        'translate(' + mark.center.x + ' ' + mark.center.y + ') scale(-1 1)'
      }
    >
      <Inked motif={mark.motif} strips={mark.strips} />
    </g>
  );
}
function Plywood({ flipped = false }: { flipped?: boolean }) {
  return (
    <g strokeLinejoin="round">
      <rect
        x="-99"
        y="-59"
        width="198"
        height="127"
        rx="8"
        fill="#70462f"
        stroke="#573724"
        strokeWidth="2"
      />
      <rect
        x="-99"
        y="-65"
        width="198"
        height="124"
        rx="8"
        fill={flipped ? '#e1ac70' : '#986645'}
        stroke="#6b422d"
        strokeWidth="2.5"
      />
      <path
        d="M-92-60Q0-61 91-59M-87 62Q2 60 88 61"
        stroke="#f6cb90"
        fill="none"
        strokeWidth="2"
      />
    </g>
  );
}
function Brayer({ state }: { state: PrintState }) {
  const id = useId();
  return (
    <g transform={'translate(' + state.roller + ' 0)'} data-print-roller="">
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#122d42" />
          <stop offset=".46" stopColor={shades[state.colour]} />
          <stop
            offset=".74"
            stopColor={state.colour === 'lagoon' ? '#65b9b7' : '#f08070'}
          />
          <stop offset="1" stopColor={shades[state.colour]} />
        </linearGradient>
      </defs>
      <path
        d="M-2-58q27-5 27 9v96q0 13-27 9m27-54h14"
        fill="none"
        stroke="#533927"
        strokeWidth="6"
      />
      <path
        d="M-3-58q25-4 25 9v98q0 8-23 7"
        fill="none"
        stroke="#d7c8aa"
        strokeWidth="2.5"
      />
      <rect
        x="-10"
        y="-53"
        width="20"
        height="106"
        rx="7"
        stroke="#45352d"
        strokeWidth="2"
        fill={'url(#' + id + ')'}
      />
      <rect
        x="34"
        y="-7"
        width="31"
        height="14"
        rx="6"
        fill="#be773c"
        stroke="#553425"
        strokeWidth="2.5"
      />
      <path d="m40-3 15 1" stroke="#f5c27e" strokeWidth="2" />
    </g>
  );
}
function Cue({ x, y }: { x: number; y: number }) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ')'}
      data-print-cue=""
      fill="#ffe698"
      stroke="#6a442a"
      strokeWidth="3.5"
      strokeLinejoin="round"
    >
      <path d="M-19-4H2V-12L20 0 2 12V5h-21Z" />
    </g>
  );
}
const paper =
  'M41 85 115 83 178 85 260 82 328 84 407 82 483 84 559 83 557 154 560 220 557 289 559 345 491 343 403 345 334 342 239 345 160 343 85 346 41 343 43 277 40 205 43 144Z';
type Gesture = { id: number; start: Point; roller: number; offset: Point };
export function PrintTable({
  state,
  onRoll,
  onPlace,
  alt,
}: {
  state: PrintState;
  onRoll: (x: number) => void;
  onPlace: (point: Point) => void;
  alt: string;
}) {
  const gesture = useRef<Gesture | null>(null);
  const local = (e: PointerEvent<SVGSVGElement>): Point => {
    const transform = e.currentTarget.getScreenCTM();
    const p = new DOMPoint(e.clientX, e.clientY);
    return transform ? p.matrixTransform(transform.inverse()) : p;
  };
  function down(e: PointerEvent<SVGSVGElement>) {
    if (gesture.current || (e.pointerType === 'mouse' && e.button !== 0))
      return;
    const p = local(e);
    let offset = { x: 0, y: 0 };
    if (state.phase === 'ink') {
      const x = (p.x - centre.x) / benchScale - state.roller;
      if (x < -27 || x > 73 || Math.abs(p.y - centre.y) > 107) return;
    } else if (state.phase === 'place') {
      if (p.x < 40 || p.x > 560 || p.y < 82 || p.y > 346) return;
      if (
        Math.abs(p.x - state.center.x) <= 100 &&
        Math.abs(p.y - state.center.y) <= 65
      )
        offset = { x: state.center.x - p.x, y: state.center.y - p.y };
      else onPlace(p);
    } else return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = {
      id: e.pointerId,
      start: p,
      roller: state.roller,
      offset,
    };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    if (g?.id !== e.pointerId) return;
    const p = local(e);
    if (state.phase === 'ink')
      onRoll(g.roller + (p.x - g.start.x) / benchScale);
    if (state.phase === 'place')
      onPlace({ x: p.x + g.offset.x, y: p.y + g.offset.y });
  }
  function release(e: PointerEvent<SVGSVGElement>) {
    if (gesture.current?.id !== e.pointerId) return;
    if (e.type === 'pointerup') move(e);
    gesture.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  const done = state.phase === 'line';
  return (
    <div className="print-picture">
      <img src={done ? line : studio} alt={alt} draggable={false} />
      <svg
        viewBox="0 0 600 400"
        aria-hidden="true"
        data-print-table=""
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        {state.phase === 'ink' ? (
          <g
            transform={
              'translate(' +
              centre.x +
              ' ' +
              centre.y +
              ') scale(' +
              benchScale +
              ')'
            }
          >
            <Plywood />
            <Inked motif={state.motif} strips={state.strips} wood />
            <Brayer state={state} />
            {!state.strips.length && <Cue x={state.roller + 35} y={-30} />}
          </g>
        ) : (
          <g transform={done ? 'translate(64 20) scale(.725)' : undefined}>
            {!done && (
              <>
                <path
                  d={paper}
                  transform="translate(2 5)"
                  fill="#805d43"
                  opacity=".55"
                />
                <path
                  d={paper}
                  fill="#fff1d2"
                  stroke="#dfc6a0"
                  strokeWidth="2"
                />
              </>
            )}
            {state.kept.map((mark) => (
              <ImpressionArt key={mark.motif} mark={mark} />
            ))}
            {state.phase === 'proof' && <ImpressionArt mark={state} />}
            {state.phase === 'place' && (
              <g
                data-print-block=""
                transform={
                  'translate(' + state.center.x + ' ' + state.center.y + ')'
                }
              >
                <Plywood flipped />
                <g opacity=".40" transform="scale(-.59 .59)">
                  <Inked
                    motif={state.motif}
                    strips={[{ left: -90, right: 90, ink: 'lagoon' }]}
                  />
                </g>
                <path
                  d="M-61 32q19 1 34 3m46-68q37 1 56 5"
                  fill="none"
                  stroke="#b37c48"
                  strokeWidth="2"
                />
                <Cue x={73} y={38} />
              </g>
            )}
          </g>
        )}
        {done && (
          <g fill="#c38b4e" stroke="#755033" strokeWidth="2">
            <path d="m133 63 9 2-5 27-9-1Z" />
            <path d="m432 65 8-2 6 26-9 2Z" />
          </g>
        )}
      </svg>
    </div>
  );
}
