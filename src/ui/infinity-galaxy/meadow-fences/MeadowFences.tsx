import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import { FenceArt, LambPortrait } from './FenceArt';
import type { Pens } from './FenceArt';
import { addPeg, check, fence, flock } from './pasture';
import type { Lamb, Verdict } from './pasture';
import { fenceCopy } from './copy';
import './fences.css';

const icon = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  replay: 'M4 17a11 11 0 1 1 6 10M4 8v11h10',
  undo: 'M3 13h16q13 0 8 12M11 5l-8 8 8 8',
  check: 'm3 17 8 8L29 6',
  graze:
    'M5 22q10-2 12-9m-4-4q-9-5-8 3 2 6 9 2m4 0q1-12 8-7 6 7-5 10m-3 0q9 3 5 9-8 4-9-6',
};
export function MeadowFences({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = fenceCopy(locale),
    motion = useStoryMotion();
  const [lamb, setLamb] = useState<Lamb>('cream'),
    [pins, setPins] = useState<number[]>(() => [...flock.cream.anchors]);
  const [result, setResult] = useState<Verdict>('stretch'),
    [kept, setKept] = useState<Pens>({});
  const [progress, setProgress] = useState(0);
  const dusk = !!kept.charcoal;
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [lamb, dusk]);
  useEffect(() => {
    if (!dusk || !motion) return;
    let frame = 0,
      previous: number | undefined,
      done = false;
    const move = (now: number) => {
      const elapsed = previous === undefined ? 0 : Math.min(80, now - previous);
      previous = now;
      setProgress((p) => Math.min(1, p + elapsed / 5500));
      if (!done) frame = requestAnimationFrame(move);
    };
    frame = requestAnimationFrame(move);
    const finish = window.setTimeout(() => {
      done = true;
      cancelAnimationFrame(frame);
      setProgress(1);
    }, 6500);
    return () => {
      done = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(finish);
    };
  }, [dusk, motion]);
  function add(id: number) {
    const next = addPeg(pins, id);
    setPins(next.pins);
    setResult(next.result);
  }
  function keep() {
    const verdict = check(lamb, pins, kept.cream);
    if (verdict !== 'ready') {
      setResult(verdict);
      return;
    }
    setKept({ ...kept, [lamb]: fence(pins) });
    if (lamb === 'cream') {
      setLamb('charcoal');
      setPins([...flock.charcoal.anchors]);
      setResult('stretch');
    } else {
      setResult('ready');
      setProgress(0);
    }
  }
  function replay() {
    setLamb('cream');
    setPins([...flock.cream.anchors]);
    setKept({});
    setResult('stretch');
    setProgress(0);
  }
  function action(name: keyof typeof icon, go: () => void, disabled = false) {
    return (
      <StoryButton
        className="fence-action"
        data-fence-action={name}
        title={c[name]}
        aria-label={c[name]}
        press={go}
        disabled={disabled}
      >
        <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
          <path
            d={icon[name]}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </StoryButton>
    );
  }
  return (
    <section
      className="meadow-fences"
      data-meadow-fences=""
      data-fence-phase={dusk ? 'dusk' : 'build'}
      data-fence-lamb={lamb}
      data-fence-pins={pins.join(',')}
      data-fence-result={result}
    >
      <header>
        <h2 ref={heading} tabIndex={-1}>
          {dusk ? c.ending : c.title}
        </h2>
        {action('home', onHome)}
      </header>
      <FenceArt {...{ lamb, pins, kept, dusk, progress, add, c, result }} />
      <div className="fence-tools">
        <LambPortrait lamb={lamb} label={c[lamb]} />
        <p aria-live="polite">{dusk ? c.supper : c[result]}</p>
        <div>
          {dusk ? (
            <>
              {action('graze', () =>
                setProgress((p) => (p >= 1 ? 0 : Math.min(1, p + 0.5))),
              )}
              {action('replay', replay)}
            </>
          ) : (
            <>
              {action(
                'undo',
                () => {
                  setPins((p) => p.slice(0, -1));
                  setResult('stretch');
                },
                pins.length <= 2,
              )}
              {action('check', keep)}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
