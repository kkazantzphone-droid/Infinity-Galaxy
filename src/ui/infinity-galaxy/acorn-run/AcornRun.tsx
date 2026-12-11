import { useLayoutEffect, useRef, useState } from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { acornCopy } from './copy';
import { RollBoard, AtHome } from './RunArt';
import { useRollingTray } from './useRollingTray';
import type { Delivery } from './rolling';
import './acorn.css';

const signs = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  roll: 'M3 19h25m-8-7 8 7-8 7M3 15l4-7 11 1',
  gift: 'M4 13h24v13H4zm12 0v13M3 8h26v5H3zm12 1C4 8 9-3 15 5l1 3c7-13 13-1 1 1',
  replay: 'M4 18a11 11 0 1 1 5 8M3 9v11h10',
};
function Icon({
  kind,
  angle = 0,
}: {
  kind: keyof typeof signs;
  angle?: number;
}) {
  return (
    <svg viewBox="0 0 32 32" width="31" height="31" aria-hidden="true">
      <path
        transform={'rotate(' + angle + ' 16 16)'}
        d={signs[kind]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
const arrows = [
  ['left', -1, 0, 180],
  ['right', 1, 0, 0],
  ['up', 0, -1, -90],
  ['down', 0, 1, 90],
] as const;
export function AcornRun({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = acornCopy(locale),
    motion = useStoryMotion();
  const [sent, setSent] = useState<Delivery[]>([]);
  const controls = useRollingTray(motion, sent[0]?.friend ?? null);
  const { ball } = controls,
    kind = sent.length === 0 ? 'gold' : 'rose';
  const phase = sent.length === 2 ? 'ending' : ball.goal ? 'delivered' : 'roll';
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [phase, kind]);
  const message =
    phase === 'ending'
      ? c.line
      : ball.goal
        ? c[ball.goal]
        : ball.event === 'wall' ||
            ball.event === 'moss' ||
            ball.event === 'visited'
          ? c[ball.event]
          : ball.trace.length === 1
            ? kind === 'gold'
              ? c.start
              : c.second
            : c.rolling;
  function collect() {
    if (!ball.goal || sent.length > 1) return;
    const delivery: Delivery = { kind, friend: ball.goal, trail: ball.trace };
    setSent([...sent, delivery]);
    controls.reset();
  }
  function replay() {
    setSent([]);
    controls.reset();
  }
  const go = sent.length === 0 ? c.next : c.finish;
  return (
    <section
      className="acorn-run"
      data-acorn-run=""
      data-acorn-phase={phase}
      data-acorn-kind={kind}
      data-acorn-x={ball.x}
      data-acorn-y={ball.y}
      data-acorn-vx={ball.vx}
      data-acorn-vy={ball.vy}
      data-acorn-event={ball.event}
      data-acorn-goal={ball.goal ?? ''}
      data-acorn-animating={controls.running}
      data-acorn-motion={motion}
    >
      <header>
        <h2 ref={heading} tabIndex={-1}>
          {phase === 'ending' ? c.end : c.title}
        </h2>
        <StoryButton
          data-acorn-action="home"
          aria-label={c.home}
          title={c.home}
          press={onHome}
        >
          <Icon kind="home" />
        </StoryButton>
      </header>
      {phase === 'ending' ? (
        <AtHome sent={sent} />
      ) : (
        <RollBoard controls={controls} kind={kind} sent={sent} />
      )}
      <div className="acorn-caption">
        <p aria-live="polite">{message}</p>
        {[
          c.start,
          c.second,
          c.rolling,
          c.wall,
          c.moss,
          c.visited,
          c.wren,
          c.shrew,
          c.line,
        ].map((label) => (
          <p aria-hidden="true" key={label}>
            {label}
          </p>
        ))}
      </div>
      <div className="acorn-buttons">
        {phase === 'roll' &&
          arrows.map(([name, x, y, angle]) => (
            <StoryButton
              key={name}
              data-acorn-action={name}
              title={c[name]}
              aria-label={c[name]}
              press={() => controls.nudge({ x, y })}
            >
              <Icon kind="roll" angle={angle} />
            </StoryButton>
          ))}
        {phase === 'delivered' && (
          <StoryButton
            data-acorn-action="next"
            title={go}
            aria-label={go}
            press={collect}
          >
            <Icon kind="gift" />
          </StoryButton>
        )}
        {phase === 'ending' && (
          <StoryButton
            data-acorn-action="replay"
            title={c.replay}
            aria-label={c.replay}
            press={replay}
          >
            <Icon kind="replay" />
          </StoryButton>
        )}
      </div>
    </section>
  );
}
