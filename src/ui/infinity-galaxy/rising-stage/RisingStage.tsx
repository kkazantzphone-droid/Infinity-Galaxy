import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  fit,
  height,
  push,
  resting,
  windows,
  type StageLift,
  type Barrel,
} from './hydraulics';
import { stageCopy } from './copy';
import { StoryButton } from '../StoryButton';
import { Theatre } from './Theatre';
import './stage.css';

export function RisingStage({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = stageCopy(locale),
    [lift, set] = useState(() => resting()),
    [saved, save] = useState<StageLift[]>([]),
    [bows, pose] = useState([true, true]),
    [hint, say] = useState<'start' | 'miss' | 'stuck' | 'lower'>('start');
  const root = useRef<HTMLElement>(null),
    drag = useRef<{
      id: number;
      screenY: number;
      unitsPerPixel: number;
      moved: boolean;
      base: StageLift;
    } | null>(null);
  const round = saved.length,
    done = round === 2,
    load = round ? 5 : 2,
    [low, high] = windows[round === 0 ? 0 : 1],
    ready = height(lift) >= low && height(lift) <= high;
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-tilda-replay]' : '[data-push]',
      )
      ?.focus({ preventScroll: true });
  }, [done, round]);
  function apply(base: StageLift, delta: number) {
    set(push(base, delta, 2, load));
    say(delta > 0 && 2 * base.area < load ? 'stuck' : 'start');
  }
  function swap(area: Barrel) {
    set(fit(lift, area));
    say(lift.stroke ? 'lower' : 'start');
  }
  function show() {
    if (!ready) {
      say('miss');
      return;
    }
    save([...saved, lift]);
    set(resting());
    say('start');
  }
  function slide(e: PointerEvent<SVGGElement>) {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    const travel = (e.clientY - d.screenY) * d.unitsPerPixel;
    if (Math.abs(travel) >= 0.55) d.moved = true;
    if (d.moved) apply(d.base, Math.round(travel * 2) / 4);
  }
  return (
    <section
      ref={root}
      className="tilda"
      lang={locale}
      data-rising-stage=""
      data-stage={round}
    >
      <header>
        <h2>{c.title}</h2>
        <StoryButton data-tilda-home="" aria-label={c.home} press={onHome}>
          🗺️
        </StoryButton>
      </header>
      {done ? (
        <div className="tilda-bows">
          {saved.map((v, i) => (
            <StoryButton
              key={i}
              className="tilda-bow"
              data-tilda-bow={i}
              aria-label={i === 0 ? c.bird : c.whale}
              aria-pressed={bows[i]}
              press={() =>
                pose(bows.map((bow, index) => (index === i ? !bow : bow)))
              }
            >
              <Theatre lift={v} round={i} bow={bows[i]} />
            </StoryButton>
          ))}
        </div>
      ) : (
        <>
          <Theatre
            lift={lift}
            round={round}
            cue={lift.stroke === 0 && hint !== 'stuck'}
            handle={{
              start: (e) => {
                if (!e.isPrimary || e.button !== 0) return;
                const matrix = e.currentTarget.ownerSVGElement?.getScreenCTM();
                if (!matrix) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = {
                  id: e.pointerId,
                  screenY: e.clientY,
                  unitsPerPixel: matrix.inverse().d,
                  moved: false,
                  base: lift,
                };
              },
              move: slide,
              end: (e) => {
                if (drag.current?.id === e.pointerId) {
                  slide(e);
                  if (!drag.current.moved) apply(drag.current.base, 0.5);
                  drag.current = null;
                }
              },
              cancel: (e) => {
                if (drag.current?.id === e.pointerId) {
                  set(drag.current.base);
                  say('start');
                  drag.current = null;
                }
              },
            }}
          />
          <div className="tilda-controls">
            {([1, 2, 3] as const).map((a) => (
              <StoryButton
                key={a}
                data-fit={a}
                data-tilda-cue={hint === 'stuck' && a === 3}
                aria-label={c.width + ' ' + a}
                aria-pressed={a === lift.area}
                press={() => swap(a)}
              >
                <span
                  className="tilda-barrel"
                  style={{ width: 9 * Math.sqrt(a) }}
                />
              </StoryButton>
            ))}
            <StoryButton
              data-push=""
              aria-label={c.down}
              press={() => apply(lift, 0.5)}
            >
              ✋↓
            </StoryButton>
            <StoryButton
              data-pull=""
              aria-label={c.up}
              press={() => apply(lift, -0.5)}
            >
              ✋↑
            </StoryButton>
            <StoryButton
              data-tilda-cue={ready}
              data-show=""
              aria-label={c.show}
              press={show}
            >
              🎭{ready ? ' ✓' : ''}
            </StoryButton>
          </div>
        </>
      )}
      <div className="tilda-hint">
        {!done &&
          [c.start, c.miss, c.stuck, c.lower, c.ready].map((text) => (
            <p key={text} aria-hidden="true">
              {text}
            </p>
          ))}
        <p role="status">
          {done ? c.end : ready && hint === 'start' ? c.ready : c[hint]}
        </p>
      </div>
      {done && (
        <StoryButton
          data-tilda-replay=""
          aria-label={c.again}
          press={() => {
            save([]);
            pose([true, true]);
            set(resting());
            say('start');
          }}
        >
          ↻
        </StoryButton>
      )}
    </section>
  );
}
