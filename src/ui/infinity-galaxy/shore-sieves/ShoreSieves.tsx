import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { SieveBench } from './SieveBench';
import { refill, scoop, shake, sorted, toggle, travel } from './sifting';
import type { Basket, Beach } from './sifting';
import { sieveCopy } from './copy';
import './sieves.css';
const glyphs = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  left: 'M28 16H5m8-9-9 9 9 9',
  right: 'M4 16h23m-8-9 9 9-9 9',
  swap: 'M4 9h19l-4-5m9 19H9l4 5M4 14v10m-3-3 3 3 3-3m21-4V8m-3 3 3-3 3 3',
  keep: 'M3 28V12h5v5h5v-5h6v5h5v-5h5v16Zm9 0v-5q4-6 8 0v5M9 10V2l11 3L9 8',
  undo: 'M3 13h16q13 0 8 12M11 5l-8 8 8 8',
  replay: 'M4 17a11 11 0 1 1 6 10M4 8v11h10',
};
export function ShoreSieves({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = sieveCopy(locale),
    heading = useRef<HTMLHeadingElement>(null);
  const [basket, setBasket] = useState<Basket | null>(null),
    [kept, setKept] = useState<Basket[]>([]),
    [warn, setWarn] = useState(false);
  const phase = kept.length === 2 ? 'castle' : basket ? 'sift' : 'choose';
  const result =
    phase === 'castle'
      ? 'castle'
      : !basket
        ? 'choose'
        : sorted(basket)
          ? 'ready'
          : warn && basket.top === 'fine'
            ? 'mixed'
            : 'shake';
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [phase]);
  const choose = (beach: Beach) => {
    setBasket(scoop(beach));
    setWarn(false);
  };
  const shift = (x: number) => setBasket((b) => (b ? shake(b, x) : null));
  const swap = () => {
    setBasket((b) => (b ? toggle(b) : null));
    setWarn(false);
  };
  function storeCatch() {
    if (!basket) return;
    if (!sorted(basket)) {
      setWarn(true);
      return;
    }
    setKept((prev) => [...prev, basket]);
    setBasket(null);
    setWarn(false);
  }
  function undo() {
    if (basket) setBasket(refill(basket));
    else {
      const last = kept.at(-1);
      if (last) {
        setKept((p) => p.slice(0, -1));
        setBasket(last);
      }
    }
    setWarn(false);
  }
  function act(
    key: keyof typeof glyphs,
    press: () => void,
    label: string = c[key],
    disabled = false,
  ) {
    return (
      <StoryButton
        className="sieve-action"
        data-sieve-action={key}
        title={label}
        aria-label={label}
        disabled={disabled}
        press={press}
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
      className="shore-sieves"
      data-shore-sieves=""
      data-sieve-phase={phase}
      data-sieve-result={result}
      data-sieve-top={basket?.top ?? 'coarse'}
      data-sieve-source={basket?.beach ?? ''}
      data-sieve-offset={basket?.offset ?? 0}
      data-sieve-count={kept.length}
    >
      <header>
        <h2 ref={heading} tabIndex={-1}>
          {phase === 'castle' ? c.ending : c.title}
        </h2>
        {act('home', onHome)}
      </header>
      <SieveBench
        {...{ basket, kept, c, choose, shift, swap, mixed: result === 'mixed' }}
        restore={setBasket}
      />
      <div className="sieve-message">
        <p aria-live="polite">
          {!basket && phase === 'choose' && kept.length ? c.again : c[result]}
        </p>
        {[c.again, c.choose, c.shake, c.mixed, c.ready, c.castle].map(
          (text) => (
            <p key={text} aria-hidden="true">
              {text}
            </p>
          ),
        )}
      </div>
      <div className="sieve-controls">
        {phase === 'sift' && (
          <>
            {act('left', () => shift(-travel))}
            {act('right', () => shift(travel))}
            {act('swap', swap)}
            {act('undo', undo)}
            {act('keep', storeCatch)}
          </>
        )}
        {phase === 'choose' &&
          kept.length === 1 &&
          act('undo', undo, c.undoKept)}
        {phase === 'castle' &&
          act('replay', () => {
            setKept([]);
            setBasket(null);
            setWarn(false);
          })}
      </div>
    </section>
  );
}
