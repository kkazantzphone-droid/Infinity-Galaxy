import { StoryButton } from '../StoryButton';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { planetariumCopy } from './copy';
import {
  earth,
  illuminated,
  opening,
  positionAngle,
  presentMoon,
  turn,
  wishes,
} from './moon';
import { Orrery, PhaseMoon } from './Sky';
import studio from './studio.webp';
import rooftop from './rooftop.webp';
import './planetarium.css';

const icons = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  back: 'M25 25a10 10 0 1 0-17-9m-4-4 4 6 6-4',
  forward: 'M7 25a10 10 0 1 1 17-9m4-4-4 6-6-4',
  give: 'M3 19h6l6-5q3-1 4 2l-4 4h6l6-3q3-1 3 2l-8 7H9l-6-2ZM20 3l2 4 5 1-4 3 1 4-4-3-4 3 1-4-4-3 5-1Z',
  sky: 'M2 27q7-8 14 0 7-8 14 0M19 3a9 9 0 1 0 8 11A9 9 0 0 1 19 3Z',
  replay: 'M5 18a11 11 0 1 1 4 8M4 10v10h10',
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <path
        d={icons[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PocketPlanetarium({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const copy = planetariumCopy(locale);
  const [show, setShow] = useState(opening);
  const heading = useRef<HTMLHeadingElement>(null);
  const viewId = useId();
  const pointer = useRef<number | null>(null);
  const wishesMet = show.keepsakes.length;
  const wish = wishes[wishesMet];
  const phaseName = (angle: number) => copy.phases[Math.round(angle / 45) % 8];
  const hint = show.finished
    ? copy.final
    : show.missed
      ? copy.miss
      : wishesMet === 2
        ? copy.choose
        : wishesMet === 1
          ? copy.second
          : copy.start;
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [show.finished]);
  function moveAt(event: PointerEvent<SVGSVGElement>, starting: boolean) {
    const svg = event.currentTarget,
      matrix = svg.getScreenCTM();
    if (!matrix || show.finished) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      matrix.inverse(),
    );
    const radius = Math.hypot(point.x - earth.x, point.y - earth.y);
    if (starting) {
      if (
        event.button !== 0 ||
        !event.isPrimary ||
        pointer.current !== null ||
        radius < 47 ||
        radius > 151 ||
        point.x > 347
      )
        return;
      svg.setPointerCapture(event.pointerId);
      pointer.current = event.pointerId;
    }
    if (pointer.current === event.pointerId && radius > 18) {
      const angle = positionAngle(point.x, point.y);
      setShow((s) => turn(s, angle));
    }
  }
  function release(event: PointerEvent<SVGSVGElement>) {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function step(direction: number) {
    setShow((s) => turn(s, s.angle + 15 * direction));
  }
  return (
    <section
      className="pocket-planetarium"
      data-pocket-planetarium=""
      data-orbit-angle={show.angle}
      data-orbit-kept={show.keepsakes.join(',')}
      data-orbit-finished={show.finished}
      data-orbit-missed={show.missed}
    >
      <header>
        <h2 tabIndex={-1} ref={heading}>
          {show.finished ? copy.ending : copy.title}
        </h2>
        <StoryButton
          type="button"
          aria-label={copy.home}
          title={copy.home}
          data-orbit-action="home"
          press={onHome}
        >
          <Icon name="home" />
        </StoryButton>
      </header>
      <div
        className="planetarium-scene"
        data-illuminated={illuminated(show.angle)}
      >
        <img src={show.finished ? rooftop : studio} alt="" draggable={false} />
        <svg
          viewBox="0 0 600 400"
          data-orbit-scene=""
          aria-hidden="true"
          onPointerDown={(event) => moveAt(event, true)}
          onPointerMove={(event) => moveAt(event, false)}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
        >
          {show.finished ? (
            <PhaseMoon
              x={473}
              y={72}
              radius={47}
              angle={show.angle}
              kind="rooftop"
            />
          ) : (
            <Orrery show={show} />
          )}
        </svg>
      </div>
      <output id={viewId} className="planetarium-description" aria-live="off">
        {copy.seen}. {phaseName(show.angle)}.{' '}
        {wish !== undefined && copy.want + '. ' + phaseName(wish) + '.'}
      </output>
      <div className="planetarium-hint">
        <p aria-live="polite">{hint}</p>
        {[copy.start, copy.miss, copy.second, copy.choose, copy.final].map(
          (message) => (
            <p key={message} aria-hidden="true">
              {message}
            </p>
          ),
        )}
      </div>
      <div className="planetarium-tools">
        {show.finished ? (
          <StoryButton
            type="button"
            press={() => setShow(opening)}
            data-orbit-action="replay"
            aria-label={copy.again}
          >
            <Icon name="replay" />
            {copy.again}
          </StoryButton>
        ) : (
          <>
            <div
              className="planetarium-crank"
              role="group"
              aria-label={copy.turn}
              aria-describedby={viewId}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                  e.preventDefault();
                  step(e.key === 'ArrowLeft' ? -1 : 1);
                }
              }}
            >
              <StoryButton
                type="button"
                aria-label={copy.back}
                title={copy.back}
                data-orbit-action="back"
                press={() => step(-1)}
              >
                <Icon name="back" />
              </StoryButton>
              <StoryButton
                type="button"
                aria-label={copy.forward}
                title={copy.forward}
                data-orbit-action="forward"
                press={() => step(1)}
              >
                <Icon name="forward" />
              </StoryButton>
            </div>
            <StoryButton
              type="button"
              data-orbit-action="present"
              aria-label={
                wishesMet === wishes.length ? copy.raise : copy.compare
              }
              title={wishesMet === wishes.length ? copy.raise : copy.compare}
              press={() => setShow(presentMoon)}
            >
              <Icon name={wishesMet === 2 ? 'sky' : 'give'} />
            </StoryButton>
          </>
        )}
      </div>
    </section>
  );
}
