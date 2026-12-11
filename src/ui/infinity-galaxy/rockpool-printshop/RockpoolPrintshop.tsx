import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { PrintTable } from './PrintArt';
import {
  blank,
  keep,
  inkWidth,
  place,
  readyToHang,
  roll,
  shades,
} from './printing';
import type { Ink, Phase } from './printing';
import { printCopy } from './copy';
import './printshop.css';

const marks = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  arrow: 'M4 16h23m-9-9 9 9-9 9',
  roller: 'M7 3h7v19H7zm7 2h5v9h7v5h-7',
  flip: 'm4 10 13-5 12 7-13 6Zm1 10q5 9 16 6m-2-5 5 5-6 4',
  press: 'M5 22h22v6H5zm11-20v14m-5-5 5 5 5-5',
  keep: 'm2 8 10-4 18 2v20l-12-2-16 3zm6 7 5 5L24 9',
  hang: 'M1 7q16 4 30 0M5 10l21-1v16l-21 1Zm4-6v8m13-8v8',
  replay: 'M4 18a11 11 0 1 1 5 8M3 9v11h10',
  move: 'M2 16h28m-5-5 5 5-5 5M7 11l-5 5 5 5M16 3v26m-4-22 4-4 4 4m-8 18 4 4 4-4',
};
function Icon({
  name,
  angle = 0,
}: {
  name: keyof typeof marks;
  angle?: number;
}) {
  return (
    <svg viewBox="0 0 32 32" width="31" height="31" aria-hidden="true">
      <path
        transform={'rotate(' + angle + ' 16 16)'}
        d={marks[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
const arrows = [
  ['west', -32, 0, 180],
  ['east', 32, 0, 0],
  ['north', 0, -28, -90],
  ['south', 0, 28, 90],
] as const;
const inks: Ink[] = ['lagoon', 'coral'];
export function RockpoolPrintshop({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [state, set] = useState(blank);
  const c = printCopy(locale),
    heading = useRef<HTMLHeadingElement>(null);
  const { phase, motif } = state,
    width = inkWidth(state.strips);
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [phase, motif]);
  const switchTo = (next: Phase) => set((s) => ({ ...s, phase: next }));
  const hints = {
    ink: c.ink,
    place: c.place,
    proof: width === 0 ? c.dry : width < 42 ? c.pale : c.proof,
    line: c.line,
  };
  function button(
    name: keyof typeof c,
    icon: keyof typeof marks,
    act: () => void,
    angle = 0,
    disabled = false,
  ) {
    return (
      <StoryButton
        key={name}
        data-print-action={name}
        aria-label={c[name]}
        title={c[name]}
        press={act}
        disabled={disabled}
      >
        <Icon name={icon} angle={angle} />
      </StoryButton>
    );
  }
  return (
    <section
      className="rockpool-printshop"
      data-printshop=""
      data-print-phase={phase}
      data-print-motif={motif}
      data-print-roller-x={state.roller}
      data-print-width={width}
      data-print-x={state.center.x}
      data-print-y={state.center.y}
      data-print-colour={state.colour}
    >
      <header>
        <h2 tabIndex={-1} ref={heading}>
          {phase === 'line' ? c.ending : c.title}
        </h2>
        {button('home', 'home', onHome)}
      </header>
      <PrintTable
        state={state}
        onRoll={(x) => set((s) => roll(s, x))}
        onPlace={(p) => set((s) => place(s, p))}
        alt={phase === 'line' ? c.room : c.artist}
      />
      <div className="print-hint">
        <p aria-live="polite">{hints[phase]}</p>
        {[c.ink, c.place, c.proof, c.pale, c.dry, c.line].map((label) => (
          <p aria-hidden="true" key={label}>
            {label}
          </p>
        ))}
      </div>
      <div className="print-controls">
        {phase === 'ink' && (
          <>
            {inks.map((ink) => (
              <StoryButton
                key={ink}
                data-print-ink={ink}
                title={c[ink]}
                aria-label={c[ink]}
                aria-pressed={ink === state.colour}
                press={() => set((s) => ({ ...s, colour: ink }))}
              >
                <svg
                  viewBox="0 0 32 32"
                  width="32"
                  height="32"
                  aria-hidden="true"
                >
                  <path
                    d="M5 11h22l-2 15q-8 6-18 0Z"
                    fill={shades[ink]}
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <ellipse
                    cx="16"
                    cy="11"
                    rx="11"
                    ry="5"
                    fill={shades[ink]}
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  {ink === 'lagoon' ? (
                    <path
                      d="m9 20 4-2 5 3 5-2"
                      stroke="#fff1d2"
                      strokeWidth="2"
                      fill="none"
                    />
                  ) : (
                    <circle cx="16" cy="21" r="3" fill="#fff1d2" />
                  )}
                </svg>
              </StoryButton>
            ))}
            {button(
              'left',
              'arrow',
              () => set((s) => roll(s, s.roller - 46)),
              180,
            )}
            {button('right', 'arrow', () => set((s) => roll(s, s.roller + 46)))}
            {button('turn', 'flip', () => switchTo('place'))}
          </>
        )}
        {phase === 'place' && (
          <>
            {arrows.map(([name, dx, dy, angle]) =>
              button(
                name,
                'arrow',
                () =>
                  set((s) =>
                    place(s, { x: s.center.x + dx, y: s.center.y + dy }),
                  ),
                angle,
              ),
            )}
            {button('pull', 'press', () => switchTo('proof'))}
          </>
        )}
        {phase === 'proof' && (
          <>
            {button('more', 'roller', () => switchTo('ink'))}
            {button('move', 'move', () => switchTo('place'))}
            {button(
              motif === 'fish' ? 'keep' : 'hang',
              motif === 'fish' ? 'keep' : 'hang',
              () => set(keep),
              0,
              !readyToHang(state),
            )}
          </>
        )}
        {phase === 'line' && button('replay', 'replay', () => set(blank()))}
      </div>
    </section>
  );
}
