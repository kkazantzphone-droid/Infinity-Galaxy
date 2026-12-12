import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Scene, Token } from './FerryScene';
import { cargoY, shelfY, clamp, type Trip } from './rig';
import type { ferryCopy } from './copy';
export function Landing({
  trip,
  ready,
  words,
}: {
  trip: Trip;
  ready: boolean;
  words: ReturnType<typeof ferryCopy>;
}) {
  const [lift, setLift] = useState(0),
    drawing = useRef<SVGSVGElement>(null);
  const hand = useRef<{
    id: number;
    start: number;
    original: number;
    value: number;
    moved: boolean;
  } | null>(null);
  const name = trip.round ? words.pink : words.gold;
  function height(e: PointerEvent<HTMLButtonElement>) {
    const inverse = drawing.current?.getScreenCTM()?.inverse();
    return inverse
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse).y
      : null;
  }
  function down(e: PointerEvent<HTMLButtonElement>) {
    const y = height(e);
    if (!ready || y === null || hand.current || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = {
      id: e.pointerId,
      start: y,
      original: lift,
      value: lift,
      moved: false,
    };
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const g = hand.current,
      y = height(e);
    if (!g || e.pointerId !== g.id || y === null) return;
    const dy = g.start - y;
    if (Math.abs(dy) > 4) g.moved = true;
    if (g.moved) {
      g.value = clamp(g.original + dy / (cargoY - shelfY), 0, 1);
      setLift(g.value);
    }
  }
  function end(e: PointerEvent<HTMLButtonElement>, cancel: boolean) {
    const g = hand.current;
    if (!g || e.pointerId !== g.id) return;
    if (!cancel) move(e);
    hand.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    const inside = e.currentTarget.contains(
      document.elementFromPoint(e.clientX, e.clientY),
    );
    setLift(
      cancel
        ? g.original
        : g.moved
          ? Number(g.value >= 0.5)
          : inside
            ? 1 - g.original
            : g.original,
    );
  }
  return (
    <button
      type="button"
      className={'sigrid-card' + (ready ? '' : ' sigrid-stowed')}
      data-kept={trip.position}
      data-wraps={trip.wraps}
      data-tail={trip.tail}
      data-load={trip.round ? 4 : 2}
      data-round={trip.round}
      data-lift={lift}
      aria-pressed={lift === 1}
      aria-label={(lift === 1 ? words.lower : words.lift) + ' · ' + name}
      disabled={!ready}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onLostPointerCapture={(e) => end(e, true)}
      onClick={(e) => {
        if (ready && e.detail === 0) setLift((v) => 1 - v);
      }}
    >
      {ready ? (
        <svg
          ref={drawing}
          viewBox="0 75 600 309"
          aria-hidden="true"
          data-sigrid-stage={'landing-' + trip.round}
        >
          <Scene display trip={trip} settle={lift} />
        </svg>
      ) : (
        <svg viewBox="0 0 42 38" aria-hidden="true">
          <Token round={trip.round} p={{ x: 22, y: 35 }} size={36} />
        </svg>
      )}
      <span>
        {name}
        {ready && <b aria-hidden="true">{lift === 1 ? ' ↓' : ' ↑'}</b>}
      </span>
    </button>
  );
}
