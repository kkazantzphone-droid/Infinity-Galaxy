import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { beadsCopy } from './copy';
import {
  blank,
  canSeal,
  clampTurns,
  deltaAngle,
  limit,
  remaining,
  type Paper,
  type Colour,
} from './paper';
import { Arrow, Roll, Sheet, Swatch } from './PaperArt';
import room from './room.webp';
import paradeArt from './parade.webp';
import './paper-beads.css';
const colours: Colour[] = ['berry', 'river'];
const fresh = () => ({ berry: blank('berry'), river: blank('river') });
type Note =
  | 'start'
  | 'rolling'
  | 'tiny'
  | 'back'
  | 'full'
  | 'second'
  | 'ready'
  | 'show'
  | 'picked';
function Button({
  id,
  press,
  label,
  icon,
  disabled,
  selected,
}: {
  id: string;
  press: () => void;
  label: string;
  icon: ReactNode;
  disabled?: boolean;
  selected?: boolean | undefined;
}) {
  return (
    <StoryButton
      data-bead-action={id}
      press={press}
      disabled={disabled}
      aria-pressed={selected}
    >
      <i aria-hidden="true">{icon}</i>
      <span>{label}</span>
    </StoryButton>
  );
}
const places = [
  { x: 253, y: 307, tilt: 22 },
  { x: 366, y: 309, tilt: -19 },
];
export function PaperBeads({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = beadsCopy(locale),
    [papers, edit] = useState(fresh),
    [colour, choose] = useState<Colour>('berry'),
    [kept, store] = useState<Colour[]>([]),
    [finished, finish] = useState(false),
    [view, inspect] = useState<Colour | null>(null),
    [cue, guide] = useState(true),
    [note, say] = useState<Note>('start');
  const p = papers[colour],
    phase = finished ? 'parade' : kept.length === 2 ? 'ready' : 'work',
    turn = 2 * Math.PI * p.turns,
    knob = { x: 500 + 46 * Math.cos(turn), y: 150 + 46 * Math.sin(turn) };
  const title = useRef<HTMLHeadingElement>(null),
    section = useRef<HTMLElement>(null),
    field = useRef<SVGSVGElement>(null),
    last = useRef(''),
    afterStop = useRef<string | null>(null);
  const hand = useRef<{
    id: number;
    angle: number;
    turns: number;
    original: number;
    sweep: number;
    note: Note;
    cue: boolean;
  } | null>(null);
  useLayoutEffect(() => {
    const page = phase + ':' + colour;
    if (last.current === page && !afterStop.current) return;
    const first = !last.current;
    last.current = page;
    const target =
      afterStop.current ??
      (phase === 'ready' ? 'parade' : p.turns === limit ? 'keep' : 'wind');
    afterStop.current = null;
    if (first || phase === 'parade')
      title.current?.focus({ preventScroll: true });
    else
      section.current
        ?.querySelector<HTMLButtonElement>(
          '[data-bead-action="' + target + '"]',
        )
        ?.focus({ preventScroll: true });
  }, [phase, colour, p.turns]);
  function update(next: Paper) {
    edit((old) => ({ ...old, [next.colour]: next }));
  }
  function wind(target: number) {
    const n = clampTurns(target);
    const active = document.activeElement?.getAttribute('data-bead-action');
    if (n === limit && active === 'wind') afterStop.current = 'keep';
    else if (n === 0 && active === 'unwind') afterStop.current = 'taper';
    else if (n > 0 && active && ['taper', 'flip', 'ink'].includes(active))
      afterStop.current = 'wind';
    update({ ...p, turns: n });
    guide(false);
    say(n >= limit ? 'full' : n <= 0 ? 'back' : 'rolling');
  }
  function pick(k: Colour) {
    if (!kept.includes(k)) {
      choose(k);
      say(papers[k].turns ? 'rolling' : 'picked');
    }
  }
  function keep() {
    if (!canSeal(p)) {
      say('tiny');
      return;
    }
    const ks = [...kept, colour];
    store(ks);
    guide(false);
    if (ks.length === 2) say('ready');
    else {
      choose(colour === 'berry' ? 'river' : 'berry');
      say('second');
    }
  }
  function reset() {
    hand.current = null;
    edit(fresh());
    choose('berry');
    store([]);
    finish(false);
    inspect(null);
    guide(true);
    say('start');
  }
  function point(e: PointerEvent<Element>) {
    const matrix = field.current?.getScreenCTM();
    return matrix
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
      : null;
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0 || hand.current) return;
    const pt = point(e);
    if (!pt) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = {
      id: e.pointerId,
      angle: Math.atan2(pt.y - 150, pt.x - 500),
      original: p.turns,
      turns: p.turns,
      sweep: 0,
      note,
      cue,
    };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const h = hand.current,
      pt = point(e);
    if (
      !pt ||
      !h ||
      h.id !== e.pointerId ||
      Math.hypot(pt.x - 500, pt.y - 150) < 12
    )
      return;
    const angle = Math.atan2(pt.y - 150, pt.x - 500),
      delta = deltaAngle(h.angle, angle);
    h.sweep += Math.abs(delta);
    h.angle = angle;
    h.turns = Math.min(limit, Math.max(0, h.turns + delta));
    if (h.sweep > 0.003) wind(h.turns);
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    move(e);
    hand.current = null;
    if (h.sweep < 0.015) wind(h.original + 1);
  }
  function cancel(e: PointerEvent<HTMLDivElement>) {
    const h = hand.current;
    if (h?.id === e.pointerId) {
      hand.current = null;
      update({ ...p, turns: h.original });
      say(h.note);
      guide(h.cue);
    }
  }
  function choice(id: 'taper' | 'flip' | 'ink') {
    if (p.turns > 0) return;
    const next =
      id === 'taper'
        ? {
            ...p,
            shape: p.shape === 'point' ? ('side' as const) : ('point' as const),
          }
        : id === 'flip'
          ? { ...p, flip: !p.flip }
          : { ...p, edge: !p.edge };
    update(next);
    say('picked');
  }
  return (
    <section
      className="paper-beads"
      ref={section}
      data-bead-root=""
      data-phase={phase}
      data-active={colour}
      data-turns={p.turns}
      data-stock={remaining(p.turns)}
      data-order={kept.join(',')}
      data-view={view ?? ''}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header>
        <h2 tabIndex={-1} ref={title}>
          {c.title}
        </h2>
        <Button id="home" press={onHome} icon="🗺" label={c.home} />
      </header>
      <svg
        ref={field}
        viewBox="0 0 600 400"
        data-bead-field=""
        aria-label={c.title}
      >
        <image
          href={finished ? paradeArt : room}
          data-bead-art=""
          width="600"
          height="400"
        />
        {finished ? (
          <g>
            <path
              data-bead-cord=""
              d="M225 214Q208 260 219 287Q272 326 307 324Q351 325 398 291Q415 263 400 216"
              fill="none"
              stroke="#382a20"
              strokeWidth="8"
            />
            <path
              d="M225 214Q208 260 219 287Q272 326 307 324Q351 325 398 291Q415 263 400 216"
              fill="none"
              stroke="#e5b459"
              strokeWidth="4"
              strokeDasharray="5 1"
            />
            {kept.map((k, i) => {
              const a = places[i === 0 ? 0 : 1];
              if (!a) return null;
              return (
                <g
                  key={k}
                  data-bead-mount={k}
                  transform={
                    'translate(' + a.x + ' ' + a.y + ') rotate(' + a.tilt + ')'
                  }
                >
                  <Roll id={k} p={papers[k]} />
                  <foreignObject x="-60" y="-47" width="120" height="94">
                    <StoryButton
                      className="bead-clear"
                      aria-label={c.look + ' · ' + c[k]}
                      press={() => inspect(k)}
                    />
                  </foreignObject>
                </g>
              );
            })}
          </g>
        ) : (
          <g>
            <defs>
              <linearGradient id="bead-wood" x2="0" y2="1">
                <stop stopColor="#764423" />
                <stop offset=".35" stopColor="#f3c282" />
                <stop offset=".66" stopColor="#d5954c" />
                <stop offset="1" stopColor="#724327" />
              </linearGradient>
              <radialGradient id="bead-brass" cx=".35" cy=".27">
                <stop stopColor="#fff5a8" />
                <stop offset=".55" stopColor="#e9ac4b" />
                <stop offset="1" stopColor="#94602d" />
              </radialGradient>
            </defs>
            <path
              d="M177 184L189 141Q194 129 204 141L217 184ZM423 184L436 141Q441 128 450 140L462 184Z"
              fill="#946940"
              stroke="#573d2b"
              strokeWidth="3"
            />
            <path
              d="M170 181H222V190H170ZM419 181H467V190H419Z"
              fill="#d0a16c"
              stroke="#583f2a"
              strokeWidth="3"
            />
            <rect
              x="181"
              y="138"
              width="321"
              height="24"
              rx="10"
              fill="url(#bead-wood)"
              stroke="#65442e"
              strokeWidth="2"
            />
            <g transform="translate(325 150)">
              <Roll id="work" p={p} />
              {phase === 'work' && <Sheet p={p} />}
            </g>
            <g data-bead-crank="" data-angle={p.turns * 360}>
              <circle
                cx="500"
                cy="150"
                r="52"
                stroke="#603e27"
                strokeWidth="4"
                fill="#ac713a"
              />
              <circle
                cx="500"
                cy="150"
                r="44"
                stroke="#e2aa69"
                strokeWidth="5"
                fill="#986235"
              />
              <g transform={'rotate(' + p.turns * 360 + ' 500 150)'}>
                <path
                  d="M465 150H538M500 116V183"
                  stroke="#e0ab72"
                  strokeWidth="4"
                />
                <path
                  d="M501 151L546 150"
                  stroke="#553322"
                  strokeWidth="14"
                  strokeLinecap="round"
                />
                <path
                  d="M501 148L546 147"
                  stroke="#d3a063"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
              </g>
              <circle cx="500" cy="150" r="6" fill="#724d29" />
              <circle
                data-bead-knob=""
                cx={knob.x}
                cy={knob.y}
                r="13"
                fill="url(#bead-brass)"
                stroke="#613d24"
                strokeWidth="2.5"
              />
              {phase === 'work' && (
                <foreignObject x="440" y="90" width="120" height="120">
                  <div
                    className="bead-grip"
                    data-bead-grip=""
                    onPointerDown={down}
                    onPointerMove={move}
                    onPointerUp={up}
                    onPointerCancel={cancel}
                    onLostPointerCapture={cancel}
                  />
                </foreignObject>
              )}
            </g>
            {cue && <Arrow />}
            {kept[0] && (
              <g transform="translate(185 324)">
                <path d="M-56 0H64" stroke="#f7bf6b" strokeWidth="4" />
                <g transform="scale(.68)">
                  <Roll id={'saved-' + kept[0]} p={papers[kept[0]]} />
                </g>
              </g>
            )}
          </g>
        )}
      </svg>
      <p className="bead-note" aria-live="polite">
        {c[note]}
      </p>
      {phase === 'work' && (
        <>
          <div className="bead-palette">
            {colours.map((k) => (
              <Button
                key={k}
                id={k}
                press={() => pick(k)}
                icon={<Swatch p={papers[k]} />}
                disabled={kept.includes(k)}
                selected={colour === k}
                label={c[k]}
              />
            ))}
          </div>
          <div className="bead-choices">
            {(['taper', 'flip', 'ink'] as const).map((id, i) => (
              <Button
                key={id}
                id={id}
                press={() => choice(id)}
                disabled={p.turns > 0}
                label={c[id]}
                selected={[p.shape === 'side', p.flip, p.edge][i]}
                icon={
                  id === 'taper' ? <Swatch p={p} /> : id === 'flip' ? '⇋' : '▥'
                }
              />
            ))}
          </div>
          <div className="bead-tools">
            <Button
              id="unwind"
              press={() => wind(p.turns - 0.5)}
              disabled={p.turns <= 0}
              label={c.unwind}
              icon="↶"
            />
            <Button
              id="wind"
              press={() => wind(p.turns + 1)}
              disabled={p.turns >= limit}
              label={c.wind}
              icon="↷"
            />
            <Button id="keep" press={keep} label={c.keep} icon="✂" />
          </div>
        </>
      )}
      {phase === 'ready' && (
        <div className="bead-tools">
          <Button
            id="parade"
            press={() => {
              finish(true);
              say('show');
            }}
            label={c.parade}
            icon="♧"
          />
        </div>
      )}
      {finished && (
        <>
          <div className="bead-palette">
            {kept.map((k) => (
              <Button
                id={'watch-' + k}
                key={k}
                press={() => inspect(k)}
                selected={k === view}
                icon={<Swatch p={papers[k]} />}
                label={c.look + ' · ' + c[k]}
              />
            ))}
          </div>
          {view && (
            <svg
              data-bead-inspect={view}
              className="bead-inspect"
              viewBox="-83 -41 166 82"
              aria-label={c[view]}
            >
              <rect
                x="-82"
                y="-40"
                width="164"
                height="80"
                rx="16"
                fill="#e1cba5"
              />
              <path d="M-80 0H80" stroke="#704a31" strokeWidth="3" />
              <Roll id={'close-' + view} p={papers[view]} />
            </svg>
          )}
          <div className="bead-tools">
            <Button id="replay" press={reset} label={c.replay} icon="↻" />
          </div>
        </>
      )}
    </section>
  );
}
