import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { gliderCopy } from './copy';
import {
  fly,
  gateHeight,
  gateRadius,
  gateX,
  heightAt,
  openingTrim,
} from './flight';
import type { Flight, Gate, Trim } from './flight';
import { Airfield, Mark, Workbench } from './GliderArt';
import './glider.css';

const signs = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  clip: 'M9 10v12c0 11 15 11 15 0V7c0-7-10-7-10 0v14',
  flap: 'M2 22 17 10l13 6-14 3-5 7Z',
  launch: 'M2 17 29 4 20 29l-5-10-13-2Zm13 2L29 4',
  back: 'M3 16 13 6v6h6q10 0 11 13-6-7-16-5v6Z',
  show: 'm6 22 4-12 6 6 6-11 5 17ZM4 26h25',
  replay: 'M5 18a11 11 0 1 1 4 8M4 10v10h10',
};
function Icon({
  kind,
  step,
}: {
  kind: keyof typeof signs;
  step?: 'left' | 'right' | 'up' | 'down';
}) {
  return (
    <svg viewBox="0 0 36 34" height="32" width="36" aria-hidden="true">
      <path
        d={signs[kind]}
        transform={step ? 'translate(-1 0) scale(.8)' : ''}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {step && (
        <path
          d="M22 17h10m-4-4 4 4-4 4"
          transform={`rotate(${{ left: 180, right: 0, up: -90, down: 90 }[step]} 27 17)`}
          fill="none"
          stroke="#ffe8aa"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
export function GliderFair({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = gliderCopy(locale);
  const [trim, setTrim] = useState<Trim>(openingTrim),
    [attempt, setAttempt] = useState<Flight | null>(null);
  const [kept, setKept] = useState<readonly (Flight & { gate: Gate })[]>([]),
    [show, setShow] = useState(false),
    [selected, setSelected] = useState(0),
    [take, setTake] = useState(0);
  const [repeat, setRepeat] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const phase = show ? 'show' : attempt ? 'flight' : 'bench';
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [phase]);
  function launch() {
    const f = fly(trim);
    setAttempt(f);
    setTake((v) => v + 1);
    const known = kept.some((old) => old.gate === f.gate);
    setRepeat(known);
    if (f.gate && !known) setKept([...kept, { ...f, gate: f.gate }]);
  }
  function reset() {
    setTrim(openingTrim);
    setAttempt(null);
    setKept([]);
    setShow(false);
    setSelected(0);
    setRepeat(false);
    setTake(0);
  }
  function adjust(k: keyof Trim, d: number) {
    const limit = k === 'clip' ? 2 : 1;
    setTrim((v) => ({
      ...v,
      [k]: Math.max(-limit, Math.min(limit, v[k] + d)),
    }));
  }
  const replayFlight = show ? (kept[selected] ?? null) : attempt;
  const low =
    attempt &&
    (heightAt(attempt.path, gateX) ?? 0) < gateHeight.flower - gateRadius;
  const hint = show
    ? c.done
    : !attempt
      ? c.start
      : kept.length === 2
        ? c.both
        : attempt.gate
          ? repeat
            ? c.repeat
            : c.first
          : attempt.stalled
            ? c.stall
            : low
              ? c.dive
              : c.between;
  return (
    <section
      className="glider-fair"
      data-glider-fair=""
      data-glider-clip-setting={trim.clip}
      data-glider-tail-setting={trim.tail}
      data-glider-phase={phase}
      data-glider-earned={kept.map((f) => f.gate).join(',')}
      data-glider-hit={attempt?.gate ?? ''}
      data-glider-stalled={attempt?.stalled ?? false}
    >
      <header>
        <h2 tabIndex={-1} ref={heading}>
          {show ? c.ending : c.title}
        </h2>
        <StoryButton
          data-glider-action="home"
          aria-label={c.home}
          title={c.home}
          press={onHome}
        >
          <Icon kind="home" />
        </StoryButton>
      </header>
      {replayFlight ? (
        <Airfield
          key={take}
          flight={replayFlight}
          kept={kept}
          showBoth={show}
        />
      ) : (
        <Workbench
          kept={kept}
          trim={trim}
          setTrim={setTrim}
          first={
            kept.length === 0 &&
            trim.clip === openingTrim.clip &&
            trim.tail === openingTrim.tail
          }
        />
      )}
      <div className="glider-hint">
        <p aria-live="polite">{hint}</p>
        {[
          c.start,
          c.dive,
          c.stall,
          c.between,
          c.first,
          c.repeat,
          c.both,
          c.done,
        ].map((msg) => (
          <p aria-hidden="true" key={msg}>
            {msg}
          </p>
        ))}
      </div>
      <div className="glider-tools">
        {show ? (
          <>
            {kept.map((f, i) => (
              <StoryButton
                key={f.gate}
                aria-label={f.gate === 'flower' ? c.flower : c.star}
                aria-pressed={selected === i}
                data-glider-film={f.gate}
                press={() => {
                  setSelected(i);
                  setTake((v) => v + 1);
                }}
              >
                <svg viewBox="-20 -20 40 40">
                  <Mark kind={f.gate} />
                </svg>
              </StoryButton>
            ))}
            <StoryButton
              aria-label={c.replay}
              data-glider-action="replay"
              press={reset}
            >
              <Icon kind="replay" />
            </StoryButton>
          </>
        ) : attempt ? (
          <>
            <StoryButton
              aria-label={c.again}
              title={c.again}
              data-glider-action="again"
              press={() => setTake((v) => v + 1)}
            >
              <Icon kind="replay" />
            </StoryButton>
            {kept.length === 2 ? (
              <StoryButton
                aria-label={c.parade}
                title={c.parade}
                data-glider-action="show"
                press={() => {
                  setShow(true);
                  setTake((v) => v + 1);
                }}
              >
                <Icon kind="show" />
              </StoryButton>
            ) : (
              <StoryButton
                aria-label={c.retry}
                title={c.retry}
                data-glider-action="bench"
                press={() => setAttempt(null)}
              >
                <Icon kind="back" />
              </StoryButton>
            )}
          </>
        ) : (
          <>
            <div role="group" aria-label={c.clip}>
              <StoryButton
                data-glider-action="aft"
                aria-label={c.aft}
                title={c.aft}
                disabled={trim.clip >= 2}
                press={() => adjust('clip', 1)}
              >
                <Icon kind="clip" step="left" />
              </StoryButton>
              <StoryButton
                data-glider-action="nose"
                aria-label={c.nose}
                title={c.nose}
                disabled={trim.clip <= -2}
                press={() => adjust('clip', -1)}
              >
                <Icon kind="clip" step="right" />
              </StoryButton>
            </div>
            <div role="group" aria-label={c.tail}>
              <StoryButton
                data-glider-action="down"
                aria-label={c.down}
                title={c.down}
                disabled={trim.tail <= -1}
                press={() => adjust('tail', -1)}
              >
                <Icon kind="flap" step="down" />
              </StoryButton>
              <StoryButton
                data-glider-action="up"
                aria-label={c.up}
                title={c.up}
                disabled={trim.tail >= 1}
                press={() => adjust('tail', 1)}
              >
                <Icon kind="flap" step="up" />
              </StoryButton>
            </div>
            <StoryButton
              data-glider-action="launch"
              aria-label={c.launch}
              title={c.launch}
              press={launch}
            >
              <Icon kind="launch" />
            </StoryButton>
          </>
        )}
      </div>
    </section>
  );
}
