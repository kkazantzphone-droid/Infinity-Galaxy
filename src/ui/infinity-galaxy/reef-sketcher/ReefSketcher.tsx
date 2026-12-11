import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import { advance, blank, nib, receipts, stepSize, unwind } from './drawing';
import type { Axis } from './drawing';
import { ReefParade, Slate } from './SketchArt';
import { sketchCopy } from './copy';
import './sketch.css';
const signs = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  arrow: 'M4 16h24m-9-8 9 8-9 8',
  undo: 'M3 16 11 7m-8 9 8 7m-8-7h14q9 0 11 9',
  fish: 'M3 10q8-11 19 0l8-5-2 14-7-2q-9 9-16-1l6 1M9 10h.2M5 25q4-3 8 0t9 0',
  replay: 'M4 18a11 11 0 1 1 5 8M3 9v11h10',
  next: 'm6 7 11 9-11 9Zm11 0 11 9-11 9Z',
};
function Icon({
  kind,
  angle = 0,
}: {
  kind: keyof typeof signs;
  angle?: number;
}) {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <path
        transform={'rotate(' + angle + ' 16 16)'}
        d={signs[kind]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
const adjustments = [
  ['left', 'x', -1, 180],
  ['right', 'x', 1, 0],
  ['up', 'y', -1, -90],
  ['down', 'y', 1, 90],
] as const;
export function ReefSketcher({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = sketchCopy(locale),
    motion = useStoryMotion();
  const [sketch, setSketch] = useState(blank),
    [parade, setParade] = useState(false),
    [take, setTake] = useState(0),
    [step, setStep] = useState(0);
  const sequence = useRef(0),
    heading = useRef<HTMLHeadingElement>(null);
  const earned = receipts(sketch),
    point = nib(sketch);
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [parade]);
  function stroke() {
    return ++sequence.current;
  }
  function turn(axis: Axis, delta: number, id: number) {
    setSketch((v) => advance(v, axis, delta, id));
  }
  function run() {
    setParade(true);
    setStep(0);
    setTake((v) => v + 1);
  }
  function reset() {
    setParade(false);
    setSketch(blank);
    setStep(0);
  }
  const hint = parade
    ? c.finish
    : sketch.bumped
      ? c.edge
      : earned.length === 2
        ? c.both
        : earned.length === 1
          ? c.one
          : c.start;
  return (
    <section
      className="reef-sketcher"
      data-reef-sketcher=""
      data-sketch-x={point.x}
      data-sketch-y={point.y}
      data-sketch-earned={earned.join(',')}
      data-sketch-phase={parade ? 'parade' : 'draw'}
      data-sketch-edge={sketch.bumped ?? ''}
      data-sketch-strokes={sketch.strokes.length}
    >
      <header>
        <h2 tabIndex={-1} ref={heading}>
          {parade ? c.ending : c.title}
        </h2>
        <StoryButton
          data-sketch-action="home"
          press={onHome}
          aria-label={c.home}
          title={c.home}
        >
          <Icon kind="home" />
        </StoryButton>
      </header>
      {parade ? (
        <ReefParade key={take} sketch={sketch} step={step} motion={motion} />
      ) : (
        <Slate sketch={sketch} turn={turn} stroke={stroke} />
      )}
      <div className="sketch-hint">
        <p aria-live="polite">{hint}</p>
        {[c.start, c.edge, c.one, c.both, c.finish].map((msg) => (
          <p aria-hidden="true" key={msg}>
            {msg}
          </p>
        ))}
      </div>
      <div className="sketch-tools">
        {parade ? (
          <>
            {!motion && (
              <StoryButton
                data-sketch-action="next"
                aria-label={c.step}
                title={c.step}
                press={() => setStep((v) => Math.min(v + 1, 6))}
                disabled={step === 6}
              >
                <Icon kind="next" />
              </StoryButton>
            )}
            <StoryButton
              data-sketch-action="again"
              aria-label={c.again}
              title={c.again}
              press={run}
            >
              <Icon kind="fish" />
            </StoryButton>
            <StoryButton
              data-sketch-action="replay"
              aria-label={c.replay}
              title={c.replay}
              press={reset}
            >
              <Icon kind="replay" />
            </StoryButton>
          </>
        ) : (
          <>
            {(['x', 'y'] as const).map((axis) => (
              <div
                key={axis}
                role="group"
                aria-label={axis === 'x' ? c.horizontal : c.vertical}
              >
                {adjustments
                  .filter((a) => a[1] === axis)
                  .map(([name, ax, sign, angle]) => (
                    <StoryButton
                      data-sketch-action={name}
                      key={name}
                      aria-label={c[name]}
                      title={c[name]}
                      press={() => turn(ax, sign * stepSize, stroke())}
                    >
                      <Icon kind="arrow" angle={angle} />
                    </StoryButton>
                  ))}
              </div>
            ))}
            <StoryButton
              data-sketch-action="undo"
              aria-label={c.undo}
              title={c.undo}
              disabled={!sketch.strokes.length}
              press={() => setSketch(unwind)}
            >
              <Icon kind="undo" />
            </StoryButton>
            <StoryButton
              data-sketch-action="swim"
              aria-label={c.parade}
              title={c.parade}
              disabled={earned.length !== 2}
              press={run}
            >
              <Icon kind="fish" />
            </StoryButton>
          </>
        )}
      </div>
    </section>
  );
}
