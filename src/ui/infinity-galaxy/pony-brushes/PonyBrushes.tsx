import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { brushCopy } from './copy';
import { Arrow, Clip, HandBrush, Hit, Puppet, Toy } from './Puppets';
import {
  begin,
  brushTo,
  clamp,
  easyBrush,
  flowerAt,
  fresh,
  nearYarn,
  nextLoose,
  smooth,
  tip,
  type Flower,
  type Mane,
  type Point,
  type Pony,
  type Stroke,
} from './yarn';
import workshop from './workshop.webp';
import stage from './stage.webp';
import './pony-brushes.css';
type Page = { mane: Mane; history: Mane[] };
type Hand =
  | { id: number; grip: 'brush'; stroke: Stroke; offset: Point }
  | { id: number; grip: 'flower'; kind: Flower; from: Point; point: Point };
const ponies = ['cream', 'cocoa'] as const,
  flowers = ['daisy', 'poppy'] as const;
const tray = { daisy: { x: 482, y: 303 }, poppy: { x: 544, y: 303 } };
function onWood(p: Point, tool: Point) {
  // The wooden grip runs diagonally above the bristles in the painted cutout.
  const x = p.x - tool.x,
    y = p.y - tool.y;
  const t = clamp(((x + 2) * -26 + (y + 22) * -38) / (26 ** 2 + 38 ** 2), 0, 1);
  return Math.hypot(x + 2 + 26 * t, y + 22 + 38 * t) <= 8.5;
}
const initialPages = (): Record<Pony, Page> => ({
  cream: { mane: fresh('cream'), history: [] },
  cocoa: { mane: fresh('cocoa'), history: [] },
});
type Control =
  | 'cream'
  | 'cocoa'
  | 'left'
  | 'right'
  | 'up'
  | 'next'
  | 'undo'
  | 'daisy'
  | 'poppy'
  | 'keep'
  | 'show'
  | 'replay'
  | 'home';
const marks = {
  left: '↙',
  right: '↘',
  up: '↑',
  next: '➟',
  undo: '↶',
  keep: '✓',
  show: '✦',
  home: '🗺',
  replay: '↻',
};
function Button({
  id,
  label,
  press,
  disabled = false,
  selected,
  bright = false,
}: {
  id: Control | 'watch-cream' | 'watch-cocoa';
  label: string;
  press: () => void;
  disabled?: boolean;
  selected?: boolean | undefined;
  bright?: boolean;
}) {
  const which =
    id === 'cream' || id === 'watch-cream'
      ? 'cream'
      : id === 'cocoa' || id === 'watch-cocoa'
        ? 'cocoa'
        : null;
  return (
    <StoryButton
      data-brush-action={id}
      disabled={disabled}
      aria-label={label}
      aria-pressed={selected}
      className={bright ? 'pony-bright' : ''}
      press={press}
    >
      {which ? (
        <svg aria-hidden="true" viewBox="130 8 268 256">
          <Toy pony={which} x={0} y={0} size={400} />
        </svg>
      ) : id === 'daisy' || id === 'poppy' ? (
        <svg aria-hidden="true" viewBox="0 0 42 42">
          <Clip kind={id} x={21} y={21} size={42} />
        </svg>
      ) : (
        <b aria-hidden="true">{marks[id as keyof typeof marks]}</b>
      )}
      <span>{label}</span>
    </StoryButton>
  );
}
export function PonyBrushes({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = brushCopy(locale),
    motion = useStoryMotion();
  const [pages, setPages] = useState(initialPages),
    [pony, select] = useState<Pony>('cream'),
    [index, choose] = useState(0),
    [kept, keepList] = useState<Pony[]>([]),
    [finished, stageOpen] = useState(false);
  const [stroke, setStroke] = useState<Stroke | null>(null),
    [clipHand, setClipHand] = useState<{ kind: Flower; p: Point } | null>(null),
    [parked, park] = useState<Point | null>(null),
    [hint, setHint] = useState<'first' | 'ruffle' | 'none'>('first');
  const [dance, setDance] = useState<{ pony: Pony; t: number } | null>(null);
  const hand = useRef<Hand | null>(null),
    section = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    last = useRef('');
  const page = pages[pony],
    mane = page.mane,
    display = stroke?.mane ?? mane,
    chosen = tip(display, index),
    brush = stroke?.point ?? parked ?? chosen;
  const phase = finished
    ? 'show'
    : kept.length === 2
      ? 'ready'
      : smooth(mane)
        ? 'flower'
        : 'groom';
  const isWork = phase === 'groom' || phase === 'flower';
  const focus =
    phase === 'groom'
      ? 'left'
      : phase === 'ready'
        ? 'show'
        : phase === 'show'
          ? 'watch-' + kept[0]
          : mane.flower
            ? 'keep'
            : 'daisy';
  useLayoutEffect(() => {
    const key = phase + '-' + (phase === 'flower' && !!mane.flower);
    if (last.current === key) return;
    const first = !last.current;
    last.current = key;
    if (first) heading.current?.focus({ preventScroll: true });
    else
      section.current
        ?.querySelector<HTMLButtonElement>(
          '[data-brush-action="' + focus + '"]',
        )
        ?.focus({ preventScroll: true });
  }, [phase, focus, mane.flower]);
  const dancer = dance?.pony;
  useEffect(() => {
    if (!motion || !dancer) return;
    let frame = 0,
      previous = 0;
    const tick = (now: number) => {
      const dt = previous ? Math.min(0.075, (now - previous) / 1000) : 0;
      previous = now;
      setDance((old) =>
        old && old.pony === dancer
          ? old.t + dt >= 1
            ? null
            : { ...old, t: old.t + dt }
          : old,
      );
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [motion, dancer]);
  function record(m: Mane) {
    setPages((all) => ({
      ...all,
      [m.pony]: {
        mane: m,
        history: [...all[m.pony].history.slice(-15), all[m.pony].mane],
      },
    }));
  }
  function apply(s: Stroke) {
    if (s.distance < 3 || !s.contacts.some(Boolean)) return;
    record(s.mane);
    const before = s.before.locks.reduce((n, l) => n + l.tangle, 0),
      after = s.mane.locks.reduce((n, l) => n + l.tangle, 0);
    setHint(s.wrong && after >= before - 0.01 ? 'ruffle' : 'none');
    park(smooth(s.mane) ? { x: 154, y: 327 } : null);
    choose(nextLoose(s.mane, index));
  }
  function easy(side: -1 | 1) {
    if (!isWork) return;
    apply(easyBrush(mane, index, side));
  }
  function clip(kind: Flower) {
    if (phase !== 'flower' || mane.flower === kind) return;
    record({ ...mane, flower: kind });
    setHint('none');
  }
  function undo() {
    const prev = page.history.at(-1);
    if (!isWork || !prev) return;
    setPages((all) => ({
      ...all,
      [pony]: { mane: prev, history: page.history.slice(0, -1) },
    }));
    park(null);
    choose(nextLoose(prev, 4));
    setHint('none');
  }
  function change(p: Pony) {
    if (!isWork || kept.includes(p)) return;
    select(p);
    choose(nextLoose(pages[p].mane, 4));
    park(null);
    setHint('none');
  }
  function commit() {
    if (phase !== 'flower' || !mane.flower) return;
    keepList([...kept, pony]);
    if (!kept.length) change(pony === 'cream' ? 'cocoa' : 'cream');
  }
  function replay() {
    setPages(initialPages());
    keepList([]);
    stageOpen(false);
    select('cream');
    choose(0);
    park(null);
    setDance(null);
    setHint('first');
  }
  function bow(p: Pony) {
    if (motion) {
      setDance({ pony: p, t: 0.001 });
      return;
    }
    setDance((old) =>
      old?.pony === p && old.t >= 0.74
        ? null
        : { pony: p, t: old?.pony === p ? old.t + 0.25 : 0.25 },
    );
  }
  function coords(e: PointerEvent<SVGSVGElement>): Point {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()?.inverse(),
    );
    return { x: clamp(p.x, 0, 600), y: clamp(p.y, 0, 400) };
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!isWork || !e.isPrimary || e.button !== 0 || hand.current) return;
    const k = (e.target as Element).closest<HTMLElement>('[data-brush-grab]')
      ?.dataset.brushGrab;
    if (!k) return;
    const p = coords(e);
    if ((k === 'daisy' || k === 'poppy') && phase === 'flower') {
      hand.current = {
        id: e.pointerId,
        grip: 'flower',
        kind: k,
        from: p,
        point: p,
      };
      setClipHand({ kind: k, p });
    } else {
      const onTip = mane.locks.some((_, i) => {
        const end = tip(mane, i);
        return Math.hypot(p.x - end.x, p.y - end.y) <= 7;
      });
      const onYarn =
        (onTip || !(k === 'brush' && onWood(p, brush))) && nearYarn(mane, p);
      if (!onYarn && k !== 'brush') return;
      const start = onYarn ? p : brush;
      const st = begin(mane, start);
      hand.current = {
        id: e.pointerId,
        grip: 'brush',
        offset: { x: start.x - p.x, y: start.y - p.y },
        stroke: st,
      };
      setStroke(st);
    }
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    const p = coords(e);
    if (h.grip === 'flower') {
      h.point = p;
      setClipHand({ kind: h.kind, p });
    } else {
      h.stroke = brushTo(h.stroke, {
        x: p.x + h.offset.x,
        y: p.y + h.offset.y,
      });
      setStroke(h.stroke);
    }
  }
  function release(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    if (!cancel) move(e);
    hand.current = null;
    setStroke(null);
    setClipHand(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (cancel) return;
    if (h.grip === 'brush') {
      apply(h.stroke);
    } else {
      const a = flowerAt(mane),
        d = Math.hypot(h.point.x - h.from.x, h.point.y - h.from.y);
      if (d < 8 || Math.hypot(a.x - h.point.x, a.y - h.point.y) < 52)
        clip(h.kind);
    }
  }
  const status =
    phase === 'show'
      ? c.showing
      : phase === 'ready'
        ? c.ready
        : phase === 'flower'
          ? mane.flower
            ? c.plucked
            : c.flower
          : hint === 'ruffle'
            ? c.ruffle
            : c.groom;
  return (
    <section
      ref={section}
      className="pony-brushes"
      data-brush-root=""
      data-phase={phase}
      data-active={pony}
      data-order={kept.join(',')}
      data-selected={index}
      data-result={hint}
    >
      <header>
        <h2 tabIndex={-1} ref={heading}>
          {c.title}
        </h2>
        <Button id="home" label={c.home} press={onHome} />
      </header>
      <svg
        data-brush-field=""
        viewBox="0 0 600 400"
        aria-label={c.scene}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => release(e)}
        onPointerCancel={(e) => release(e, true)}
        onLostPointerCapture={(e) => {
          if (hand.current?.id === e.pointerId) release(e, true);
        }}
      >
        <image
          href={finished ? stage : workshop}
          width="600"
          height="400"
          data-brush-art=""
          pointerEvents="none"
        />
        {finished ? (
          kept.map((p, i) => {
            const t = dance?.pony === p ? dance.t : 0,
              angle = 10 * Math.sin(t * Math.PI),
              x = i ? 422 : 196;
            return (
              <g
                key={p}
                data-brush-performer={p}
                data-angle={angle}
                transform={`translate(${x} 310) scale(.64) rotate(${angle}) translate(-354 -347)`}
              >
                <Puppet mane={pages[p].mane} id={p} />
                <foreignObject x="185" y="52" width="297" height="281">
                  <StoryButton
                    className="pony-bow-target"
                    aria-label={c.bow + ' · ' + c[p]}
                    press={() => bow(p)}
                  />
                </foreignObject>
              </g>
            );
          })
        ) : (
          <>
            <Puppet mane={display} id="work" />
            {isWork && (
              <>
                <Hit kind="yarn" x={248} y={72} w={208} h={214} />
                {phase === 'flower' && (
                  <>
                    <path
                      d="M450 310q62 14 122 0l-2 14q-64 13-118 0Z"
                      fill="#8d694a"
                      stroke="#573e32"
                      strokeWidth="2"
                    />
                    {flowers
                      .filter((f) => f !== mane.flower)
                      .map((f) => (
                        <g key={f}>
                          {clipHand?.kind !== f && (
                            <Clip kind={f} {...tray[f]} size={51} />
                          )}
                          <Hit
                            kind={f}
                            x={tray[f].x - 30}
                            y={tray[f].y - 32}
                            w={60}
                            h={64}
                          />
                        </g>
                      ))}
                  </>
                )}
                {hint === 'first' && !stroke && <Arrow p={chosen} />}
                {phase === 'groom' && hint !== 'first' && !stroke && (
                  <g
                    data-brush-recovery={hint === 'ruffle' ? '' : undefined}
                    data-brush-next-tip={index}
                    pointerEvents="none"
                  >
                    <ellipse
                      cx={chosen.x}
                      cy={chosen.y}
                      rx="13"
                      ry="9"
                      stroke="#3b3638"
                      strokeWidth="5"
                      fill="none"
                    />
                    <ellipse
                      cx={chosen.x}
                      cy={chosen.y}
                      rx="13"
                      ry="9"
                      stroke="#ffe8a6"
                      strokeWidth="2.5"
                      fill="none"
                    />
                  </g>
                )}
                {!clipHand && (
                  <>
                    <HandBrush p={brush} />
                    <Hit
                      kind="brush"
                      x={brush.x - 40}
                      y={brush.y - 68}
                      w={79}
                      h={74}
                    />
                  </>
                )}
                {clipHand && (
                  <Clip kind={clipHand.kind} {...clipHand.p} size={45} />
                )}
              </>
            )}
          </>
        )}
      </svg>
      <p className="pony-note" role="status">
        {status}
      </p>
      {!finished && (
        <>
          <div className="pony-row pony-pair">
            {ponies.map((p) => (
              <Button
                key={p}
                id={p}
                label={c[p]}
                selected={p === pony}
                disabled={!isWork || kept.includes(p)}
                press={() => change(p)}
              />
            ))}
          </div>
          <div className="pony-row pony-four">
            <Button
              id="left"
              label={c.left}
              press={() => easy(-1)}
              disabled={!isWork}
            />
            <Button
              id="up"
              label={c.up}
              disabled={!isWork}
              press={() => {
                const p = tip(mane, index);
                apply(brushTo(begin(mane, p), { x: p.x, y: p.y - 20 }));
              }}
            />
            <Button
              id="next"
              label={c.next}
              disabled={!isWork}
              press={() => {
                choose((index + 1) % 5);
                park(null);
                setHint('none');
              }}
            />
            <Button
              id="right"
              label={c.right}
              press={() => easy(1)}
              disabled={!isWork}
            />
          </div>
          <div className="pony-row pony-trio">
            {flowers.map((f) => (
              <Button
                key={f}
                id={f}
                label={c[f]}
                selected={mane.flower === f}
                press={() => clip(f)}
                disabled={phase !== 'flower'}
              />
            ))}
            <Button
              id="undo"
              label={c.undo}
              press={undo}
              disabled={!isWork || !page.history.length}
            />
          </div>
          <div className="pony-row">
            {phase === 'ready' ? (
              <Button
                id="show"
                label={c.show}
                press={() => stageOpen(true)}
                bright
              />
            ) : (
              <Button
                id="keep"
                label={c.keep}
                disabled={phase !== 'flower' || !mane.flower}
                press={commit}
                bright={phase === 'flower' && !!mane.flower}
              />
            )}
          </div>
        </>
      )}
      {finished && (
        <>
          <div className="pony-row pony-pair">
            {kept.map((p) => (
              <Button
                id={p === 'cream' ? 'watch-cream' : 'watch-cocoa'}
                key={p}
                label={c.bow + ' · ' + c[p]}
                press={() => bow(p)}
              />
            ))}
          </div>
          <div className="pony-row">
            <Button id="replay" label={c.replay} press={replay} />
          </div>
        </>
      )}
    </section>
  );
}
