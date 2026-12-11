import { useLayoutEffect, useReducer, useRef } from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { CompassBed, Token } from './CompassBed';
import {
  beds,
  garden,
  home,
  opening,
  pole,
  readings,
  turnBetween,
  type Pose,
  type Point,
} from './field';
import { compassCopy } from './copy';
import meadow from './meadow.webp';
import evening from './garden.webp';
import './compass.css';
const icons = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  left: 'M28 16H4m8-8-8 8 8 8',
  right: 'M4 16h24m-8-8 8 8-8 8',
  up: 'M16 28V4m-8 8 8-8 8 8',
  down: 'M16 4v24m-8-8 8 8 8-8',
  ccw: 'M5 14a11 11 0 1 1 4 12M4 6v9h9',
  cw: 'M27 14a11 11 0 1 0-4 12m5-20v9h-9',
  check: 'M5 7q8-2 12 4 3-7 11-7-2 14-13 13M15 17l-2 11M5 21l4 4 8-8',
  show: 'M10 8q0-12 12 0M6 9h20l-3 15H9Zm5 18h10M14 13l2-3 2 3 3 2-3 2-2 4-2-4-3-2Z',
  replay: 'M5 19a11 11 0 1 1 5 7M4 10v10h10',
};
type Key = keyof typeof icons;
const arrows = ['left', 'up', 'down', 'right'] as const;
const steps = {
  left: [-24, 0],
  right: [24, 0],
  up: [0, -24],
  down: [0, 24],
} as const;
function Control({
  id,
  label,
  press,
  lead = false,
}: {
  id: Key;
  label: string;
  press: () => void;
  lead?: boolean;
}) {
  return (
    <StoryButton
      data-comp-action={id}
      title={label}
      aria-label={label}
      press={press}
      className={lead ? 'comp-lead' : undefined}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={icons[id]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {(id === 'check' || id === 'show' || id === 'replay') && (
        <span>{label}</span>
      )}
    </StoryButton>
  );
}
type Hold = {
  id: number;
  kind: 'slide' | 'turn' | 'tray';
  start: Point;
  pose: Pose;
  direction: number;
  moved: boolean;
};
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const azimuth = (a: Point, b: Point) =>
  (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
export function CompassMeadow({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(garden, opening),
    root = useRef<HTMLElement>(null),
    head = useRef<HTMLHeadingElement>(null),
    hand = useRef<Hold | null>(null);
  const ui = compassCopy(locale),
    end = s.phase === 'garden',
    tending = s.phase === 'field',
    current = s.poses[s.bed],
    match = readings(current, s.bed).every((r) => r.aligned);
  useLayoutEffect(() => {
    head.current?.focus({ preventScroll: true });
  }, [end]);
  useLayoutEffect(() => {
    if (s.phase === 'ready') {
      root.current
        ?.querySelector<HTMLButtonElement>('[data-comp-action="show"]')
        ?.focus({ preventScroll: true });
    } else if (s.phase === 'field' && s.order.length === 1) {
      root.current
        ?.querySelector<SVGSVGElement>('[data-comp-scene]')
        ?.focus({ preventScroll: true });
    }
  }, [s.order.length, s.phase]);
  function shift(key: (typeof arrows)[number]) {
    const [dx, dy] = steps[key];
    act({
      type: 'pose',
      pose: { ...current, x: current.x + dx, y: current.y + dy },
    });
  }
  function rotate(by: number) {
    act({ type: 'pose', pose: { ...current, angle: current.angle + by } });
  }
  type Input = PointerEvent<SVGSVGElement>;
  function point(e: Input): Point | null {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  }
  function down(e: Input) {
    if (!tending || !e.isPrimary || e.button !== 0 || hand.current) return;
    const at = point(e),
      scale = e.currentTarget.getScreenCTM()?.a;
    if (!at || !scale) return;
    const centre = gap(at, current),
      red = gap(at, pole(current, 1)),
      blue = gap(at, pole(current, -1)),
      endGap = Math.min(red, blue),
      near = Math.max(16, 22 / scale);
    const kind =
      centre <= near && centre <= endGap
        ? 'slide'
        : endGap <= near
          ? 'turn'
          : at.x >= 180 && at.x <= 527 && at.y >= 215 && at.y <= 340
            ? 'tray'
            : null;
    if (!kind) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = {
      id: e.pointerId,
      kind,
      start: at,
      pose: current,
      direction: azimuth(current, at),
      moved: false,
    };
  }
  function change(e: Input, finish: boolean) {
    const h = hand.current,
      at = point(e);
    if (!h || h.id !== e.pointerId || !at) return;
    h.moved ||=
      gap(at, h.start) * (e.currentTarget.getScreenCTM()?.a ?? 1) >= 3;
    if (h.moved || (finish && h.kind === 'tray')) {
      if (h.kind === 'turn') {
        if (gap(at, h.pose) > 7)
          act({
            type: 'pose',
            pose: {
              ...h.pose,
              angle:
                h.pose.angle + turnBetween(h.direction, azimuth(h.pose, at)),
            },
          });
      } else {
        const { x, y } =
          h.kind === 'tray'
            ? at
            : {
                x: h.pose.x + at.x - h.start.x,
                y: h.pose.y + at.y - h.start.y,
              };
        act({ type: 'pose', pose: { ...h.pose, x, y } });
      }
    }
    if (finish) hand.current = null;
  }
  function cancel(e: Input) {
    const h = hand.current;
    if (!h || e.pointerId !== h.id) return;
    hand.current = null;
    if (h.moved) act({ type: 'pose', pose: h.pose });
  }
  return (
    <section
      ref={root}
      className="compass-meadow"
      data-compass-meadow=""
      data-comp-phase={s.phase}
      data-comp-bed={s.bed}
      data-comp-order={s.order.join(',')}
      data-comp-result={s.result}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header className="comp-head">
        <h2 ref={head} tabIndex={-1}>
          {end ? ui.ending : ui.title}
        </h2>
        <Control id="home" label={ui.home} press={onHome} />
      </header>
      <div className="comp-view">
        <img
          src={end ? evening : meadow}
          data-comp-art=""
          alt=""
          draggable={false}
        />
        <svg
          data-comp-scene=""
          viewBox="0 0 600 400"
          tabIndex={0}
          role="group"
          aria-label={ui.field}
          onPointerDown={down}
          onPointerMove={(e) => change(e, false)}
          onPointerUp={(e) => change(e, true)}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            if (!tending) return;
            switch (e.key) {
              case 'ArrowLeft':
              case 'ArrowRight':
              case 'ArrowUp':
              case 'ArrowDown':
                e.preventDefault();
                e.stopPropagation();
                shift(
                  (
                    {
                      ArrowLeft: 'left',
                      ArrowRight: 'right',
                      ArrowUp: 'up',
                      ArrowDown: 'down',
                    } as const
                  )[e.key],
                );
                break;
              case '[':
              case ']':
                e.preventDefault();
                rotate(e.key === '[' ? -30 : 30);
                break;
              case 'Enter':
              case ' ':
                e.preventDefault();
                act({ type: 'check' });
            }
          }}
        >
          {(end ? s.order : [s.bed]).map((bed, i) => {
            const pose = s.poses[bed];
            return (
              <g
                key={bed}
                data-comp-display={bed}
                data-comp-x={pose.x}
                data-comp-y={pose.y}
                data-comp-angle={pose.angle}
                transform={
                  end
                    ? 'translate(' +
                      (i === 0 ? 240 : 470) +
                      ' 210) scale(.48) translate(-350 -208)'
                    : undefined
                }
              >
                <CompassBed
                  bed={bed}
                  p={pose}
                  hint={s.hint}
                  start={
                    tending &&
                    s.order.length === 0 &&
                    !s.hint &&
                    gap(current, home) < 0.1 &&
                    current.angle === 0
                  }
                  lit={end}
                />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="comp-status">
        <p role="status">{ui[s.result]}</p>
        {(
          ['start', 'adjust', 'miss', 'one', 'next', 'ready', 'garden'] as const
        ).map((key) => (
          <span key={key} aria-hidden="true">
            {ui[key]}
          </span>
        ))}
      </div>
      {tending && (
        <div className="comp-tools">
          <div>
            {beds.map((bed) => (
              <StoryButton
                key={bed}
                data-comp-bed={bed}
                title={ui[bed]}
                aria-label={ui[bed]}
                aria-pressed={s.bed === bed}
                disabled={!!s.saved[bed]}
                press={() => act({ type: 'bed', id: bed })}
              >
                <svg viewBox="-20 -20 40 40" aria-hidden="true">
                  <Token id={bed} size={38} />
                </svg>
                {s.saved[bed] && <b aria-hidden="true">✓</b>}
              </StoryButton>
            ))}
          </div>
          <div>
            {arrows.map((key) => (
              <Control
                key={key}
                id={key}
                label={ui[key]}
                press={() => shift(key)}
              />
            ))}
          </div>
          <div>
            <Control id="ccw" label={ui.ccw} press={() => rotate(-30)} />
            <Control id="cw" label={ui.cw} press={() => rotate(30)} />
          </div>
        </div>
      )}
      <div className="comp-actions">
        {tending ? (
          <Control
            id="check"
            label={ui.check}
            press={() => act({ type: 'check' })}
            lead={match}
          />
        ) : end ? (
          <Control
            id="replay"
            label={ui.replay}
            press={() => act({ type: 'replay' })}
          />
        ) : (
          <Control
            id="show"
            label={ui.show}
            press={() => act({ type: 'show' })}
            lead
          />
        )}
      </div>
    </section>
  );
}
