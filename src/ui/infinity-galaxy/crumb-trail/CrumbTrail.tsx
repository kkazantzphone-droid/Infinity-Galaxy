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
import { crumbCopy } from './copy';
import { HandTool, TrailArt, Treat } from './TrailArt';
import {
  advance,
  editable,
  feast,
  nearest,
  opening,
  paint,
  start,
  stroke,
  type Crumb,
  type Edge,
  type Garden,
  type Point,
  type Tool,
} from './trail';
import gardenImage from './garden.webp';
import picnicImage from './picnic.webp';
import './crumb-trail.css';
type Note = 'start' | 'edit' | 'wiped';
type Grip = {
  id: number;
  start: Point;
  previous: Point;
  before: Garden['scent'];
  edge: Edge | null;
  moved: boolean;
};
const foods = ['berry', 'oat'] as const;
export function CrumbTrail({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = crumbCopy(locale),
    motion = useStoryMotion(),
    [s, setS] = useState(opening),
    state = useRef(s);
  const [selected, select] = useState<Edge>('north'),
    [tool, setTool] = useState<Tool>('mint'),
    [note, setNote] = useState<Note>('start'),
    [tip, setTip] = useState<Point | null>(null);
  const field = useRef<SVGSVGElement>(null),
    head = useRef<HTMLHeadingElement>(null),
    grip = useRef<Grip | null>(null),
    finishFocus = useRef<string | null>(null);
  const running = !!s.trip;
  function apply(next: Garden) {
    state.current = next;
    setS(next);
  }
  function walk(food: Crumb | null = null) {
    if (!state.current.trip) {
      finishFocus.current = food;
      apply(start(state.current, food));
    }
  }
  function reset() {
    apply(opening());
    select('north');
    setTool('mint');
    setNote('start');
    setTip(null);
  }
  useLayoutEffect(() => {
    head.current?.focus({ preventScroll: true });
  }, [s.picnic]);
  useEffect(() => {
    if (!running || !motion) return;
    let id = 0,
      last: number | undefined;
    function step(now: number) {
      const d = last === undefined ? 0 : Math.min(now - last, 55) * 0.17;
      last = now;
      if (d) {
        const next = advance(state.current, d);
        state.current = next;
        setS(next);
        if (!next.trip) return;
      }
      id = requestAnimationFrame(step);
    }
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [running, motion]);
  const lastTrip = useRef(false);
  useLayoutEffect(() => {
    if (!lastTrip.current && running) {
      head.current
        ?.closest('section')
        ?.querySelector<HTMLButtonElement>('[data-crumb-action=step]')
        ?.focus({ preventScroll: true });
    }
    if (lastTrip.current && !running) {
      const active = document.activeElement,
        root = head.current?.closest('section');
      if (
        active === document.body ||
        active?.matches(
          '[data-crumb-action="step"],[data-crumb-action="walk"]',
        ) ||
        active?.matches(':disabled')
      ) {
        root
          ?.querySelector<HTMLElement>(
            '[data-crumb-action="' +
              (s.picnic
                ? (finishFocus.current ?? 'berry')
                : s.visits.length === 2
                  ? 'picnic'
                  : s.last?.cargo
                    ? 'mint'
                    : 'dew') +
              '"]',
          )
          ?.focus({ preventScroll: true });
      }
    }
    lastTrip.current = running;
  }, [running, s.picnic, s.last, s.visits.length]);
  function selectBy(d: number) {
    select(
      editable[
        (editable.indexOf(selected) + d + editable.length) % editable.length
      ] ?? 'north',
    );
  }
  function mark(edge: Edge, kind: Tool = tool) {
    const now = state.current;
    if (now.picnic || now.trip) return;
    select(edge);
    setNote(kind === 'mint' ? 'edit' : 'wiped');
    apply({ ...now, scent: stroke(now.scent, edge, kind) });
  }
  function selectTool(kind: Tool) {
    setTool(kind);
    if (kind === 'dew' && !s.trip && !s.picnic && s.last && !s.last.cargo) {
      const old = s.last.route.at(-1);
      if (old && editable.includes(old)) select(old);
    }
  }
  function point(e: PointerEvent<SVGSVGElement>): Point {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : { x: 0, y: 0 };
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      grip.current ||
      s.picnic ||
      s.trip ||
      s.visits.length === 2
    )
      return;
    const p = point(e),
      hit = nearest(p);
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = {
      id: e.pointerId,
      start: p,
      previous: p,
      before: state.current.scent,
      edge: hit && hit.distance < 17 ? hit.edge : null,
      moved: false,
    };
    if (hit && hit.distance < 17) select(hit.edge);
    setTip(p);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = point(e);
    if (!g.moved && Math.hypot(p.x - g.start.x, p.y - g.start.y) < 1) return;
    g.moved = true;
    const m = paint(state.current.scent, g.previous, p, tool);
    if (m !== state.current.scent) {
      apply({ ...state.current, scent: m });
      setNote(tool === 'mint' ? 'edit' : 'wiped');
    }
    g.previous = p;
    setTip(p);
  }
  function release(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    if (!cancel) move(e);
    grip.current = null;
    setTip(null);
    if (cancel) apply({ ...state.current, scent: g.before });
    else if (!g.moved && g.edge) mark(g.edge);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function keyboard(e: React.KeyboardEvent<SVGSVGElement>) {
    if (s.picnic || s.trip || s.visits.length === 2) return;
    if (
      [
        'ArrowLeft',
        'ArrowUp',
        'ArrowDown',
        'ArrowRight',
        'Enter',
        ' ',
      ].includes(e.key)
    ) {
      e.preventDefault();
      if (e.key === ' ' || e.key === 'Enter') mark(selected);
      else selectBy(['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1);
    }
  }
  const last = s.last,
    end = s.trip?.end,
    done = s.visits.length === 2,
    lastWrong = last && !last.cargo,
    weakBranch = lastWrong ? last.route.at(-1) : null;
  const initial = !s.picnic && note === 'start' && !last,
    showWrong = lastWrong && note !== 'wiped' && weakBranch && tool === 'dew';
  const cue = initial
    ? { edge: 'north' as Edge, kind: 'mint' as Tool }
    : showWrong
      ? { edge: weakBranch, kind: 'dew' as Tool }
      : null;
  const msg = s.picnic
    ? c.ending
    : s.trip
      ? s.trip.cargo
        ? c.carrying
        : end
          ? end === 'berry' || end === 'oat'
            ? c.known
            : c.miss
          : c.walking
      : done
        ? c.both
        : note === 'wiped'
          ? c.wiped
          : note === 'edit'
            ? c.edit
            : lastWrong
              ? last.end === 'berry' || last.end === 'oat'
                ? c.known
                : c.miss
              : last?.cargo
                ? c.one
                : c.start;
  function launch(food: Crumb | null = null) {
    setNote('start');
    walk(food);
  }
  return (
    <section
      className="crumb-trail"
      data-crumb-root=""
      data-phase={s.picnic ? 'picnic' : 'garden'}
      data-state={s.trip ? (s.trip.back ? 'return' : 'out') : 'rest'}
      data-selected={selected}
      data-tool={tool}
      data-order={s.visits.map((v) => v.food).join(',')}
      data-last={last?.end ?? ''}
      data-route={(s.trip ?? last)?.route.join(',') ?? ''}
    >
      <header>
        <h2 tabIndex={-1} ref={head}>
          {c.title}
        </h2>
        <StoryButton
          data-crumb-action="home"
          press={onHome}
          aria-label={c.home}
          title={c.home}
        >
          🗺️
        </StoryButton>
      </header>
      <svg
        ref={field}
        data-crumb-field=""
        viewBox="0 0 600 400"
        tabIndex={s.picnic ? -1 : 0}
        role="group"
        aria-label={s.picnic ? c.ending : c.scene}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => release(e)}
        onPointerCancel={(e) => release(e, true)}
        onLostPointerCapture={(e) => release(e, true)}
        onKeyDown={keyboard}
      >
        <image
          href={s.picnic ? picnicImage : gardenImage}
          width="600"
          height="400"
          data-crumb-art=""
        />
        <TrailArt s={s} selected={selected} cue={cue} tool={tool} tip={tip} />
        {(s.trip ?? s.last)?.choices.map((v, i) => (
          <desc
            key={i}
            data-crumb-choice={v.at}
            data-edge={v.edge}
            data-scores={JSON.stringify(v.alternatives)}
          />
        ))}
      </svg>
      <p role="status" className="crumb-message">
        {msg}
      </p>
      {!s.picnic && !done && !s.trip && (
        <>
          <div className="crumb-tools">
            {(['mint', 'dew'] as const).map((k) => (
              <StoryButton
                key={k}
                data-crumb-action={k}
                data-recovery-cue={
                  !!lastWrong &&
                  ((note === 'start' && tool === 'mint' && k === 'dew') ||
                    (note === 'wiped' && tool === 'dew' && k === 'mint'))
                }
                aria-pressed={tool === k}
                press={() => selectTool(k)}
              >
                <svg viewBox="-16 -36 52 49" aria-hidden="true">
                  <HandTool kind={k} />
                </svg>
                {c[k]}
              </StoryButton>
            ))}
          </div>
          <div className="crumb-paths">
            <StoryButton
              data-crumb-action="prev"
              aria-label={c.prev}
              title={c.prev}
              press={() => selectBy(-1)}
            >
              ◀
            </StoryButton>
            <StoryButton data-crumb-action="brush" press={() => mark(selected)}>
              <span aria-hidden="true">{tool === 'mint' ? '❧' : '♦'}</span>
              {tool === 'mint' ? c.brush : c.wipe}
            </StoryButton>
            <StoryButton
              data-crumb-action="next"
              aria-label={c.next}
              title={c.next}
              press={() => selectBy(1)}
            >
              ▶
            </StoryButton>
          </div>
        </>
      )}
      {!s.picnic && !done && !s.trip && (
        <StoryButton
          data-crumb-action="walk"
          className="crumb-walk"
          press={() => launch()}
        >
          <span aria-hidden="true">🐜</span>
          {c.walk}
        </StoryButton>
      )}
      {s.trip && (
        <StoryButton
          data-crumb-action="step"
          className="crumb-walk"
          press={() => apply(advance(state.current, 68))}
        >
          🐾 {c.step}
        </StoryButton>
      )}
      {!s.picnic && done && (
        <StoryButton
          data-crumb-action="picnic"
          className="crumb-walk"
          press={() => apply(feast(state.current))}
        >
          ☀ {c.feast}
        </StoryButton>
      )}
      {s.picnic && (
        <>
          <div className="crumb-tools">
            {foods.map((g) => (
              <StoryButton
                key={g}
                data-crumb-action={g}
                disabled={running}
                press={() => launch(g)}
              >
                <svg viewBox="-18 -16 36 32" aria-hidden="true">
                  <Treat food={g} />
                </svg>
                {c[g]}
              </StoryButton>
            ))}
          </div>
          <StoryButton
            data-crumb-action="replay"
            className="crumb-walk"
            press={reset}
          >
            ⟳ {c.replay}
          </StoryButton>
        </>
      )}
    </section>
  );
}
