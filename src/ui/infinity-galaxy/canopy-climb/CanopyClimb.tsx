import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { CanopyArt } from './CanopyArt';
import { beginning, grasp } from './climbing';
import type { GripState, Hand, Result } from './climbing';
import { canopyCopy } from './copy';
import './canopy.css';
const glyphs = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  undo: 'M3 13h16q13 0 8 12M11 5l-8 8 8 8',
  replay: 'M4 17a11 11 0 1 1 6 10M4 8v11h10',
  step: 'm4 10 8 6-8 6Zm12-4 12 10-12 10Z',
};
export function CanopyClimb({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = canopyCopy(locale);
  const [history, setHistory] = useState<GripState[]>(() => [beginning()]);
  const [result, setResult] = useState<Result>('reach'),
    [step, setStep] = useState(0);
  const state = history.at(-1) ?? beginning(),
    stops = [0, ...history.map((s) => s.stop)];
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, [state.resting]);
  function take(id: number, hand?: Hand) {
    const turn = grasp(state, id, hand);
    setResult(turn.result);
    if (turn.next !== state) {
      setHistory((p) => [...p, turn.next]);
      if (turn.next.resting) setStep(0);
    }
  }
  function action(key: keyof typeof glyphs, act: () => void, disabled = false) {
    return (
      <StoryButton
        className="canopy-action"
        data-canopy-action={key}
        title={c[key]}
        aria-label={c[key]}
        press={act}
        disabled={disabled}
      >
        <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
          <path
            d={glyphs[key]}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </StoryButton>
    );
  }
  return (
    <section
      className="canopy-climb"
      data-canopy-climb=""
      data-canopy-phase={state.resting ? 'nest' : 'climb'}
      data-canopy-hands={state.holds.left + ',' + state.holds.right}
      data-canopy-result={result}
      data-canopy-orchid={state.orchid ?? 'none'}
      data-canopy-step={step}
    >
      <header>
        <h2 ref={title} tabIndex={-1}>
          {state.resting ? c.ending : c.title}
        </h2>
        {action('home', onHome)}
      </header>
      <CanopyArt
        {...{ state, stops, step, result, c, take }}
        miss={() => setResult('hold')}
      />
      <div className="canopy-controls">
        <p aria-live="polite">
          {result === 'home' ? c.homeMessage : c[result]}
        </p>
        <div>
          {state.resting ? (
            <>
              {action('step', () => setStep((i) => (i + 1) % stops.length))}
              {action('replay', () => {
                setHistory([beginning()]);
                setStep(0);
                setResult('reach');
              })}
            </>
          ) : (
            action(
              'undo',
              () => {
                setHistory((h) => h.slice(0, -1));
                setResult('reach');
              },
              history.length === 1,
            )
          )}
        </div>
      </div>
    </section>
  );
}
