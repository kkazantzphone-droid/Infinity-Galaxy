import { getTool } from './peg';
import { useLayoutEffect, useRef, useState } from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  carry,
  close,
  make,
  pins,
  spread,
  test,
  type Job,
  type Kind,
} from './peg';
import { Clothes, Line } from './Paint';
import { WorkField } from './WorkField';
import { pegCopy } from './copy';
import fair from './fair.webp';
import cloth from './cloth.webp';
import './style.css';
const kinds = ['fox', 'bird'] as const;
const acts = {
  open: '⇥⇤',
  hem: '↘',
  bare: '〰',
  left: '◀',
  right: '▶',
  close: '⇤⇥',
  test: '↓',
  lift: '↑',
  keep: '✦',
  undo: '↶',
  ink: '✣',
  both: '▣',
  again: '↻',
  change: '✋',
  home: '⌂',
  breeze: '≈',
} as const;
type Action = keyof typeof acts;
function badge(k: Kind) {
  return (
    <svg
      aria-hidden="true"
      viewBox={k === 'fox' ? '0 0 320 320' : '320 0 320 320'}
    >
      <image href={cloth} width="640" height="320" />
    </svg>
  );
}
function Mount({
  j,
  x,
  sc,
  gust = false,
}: {
  j: Job;
  x: number;
  sc: number;
  gust?: boolean;
}) {
  return (
    <g
      data-peg-mount={j.kind}
      transform={`translate(${x} 165) scale(${sc}) translate(-368 -188)`}
    >
      <Clothes j={j} all={false} gust={gust} />
    </g>
  );
}
export function ClotheslineParade({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const w = pegCopy(locale),
    motion = useStoryMotion(),
    [jobs, setJobs] = useState(() => ({
      fox: make('fox'),
      bird: make('bird'),
    })),
    [kind, choose] = useState<Kind>('fox'),
    [idx, setIdx] = useState(0),
    [past, setPast] = useState<Record<Kind, Job[]>>({ fox: [], bird: [] }),
    [held, preview] = useState<Job | null>(null),
    [saved, setSaved] = useState<Job[]>([]),
    [detail, inspect] = useState<Kind | null>(null),
    [editing, edit] = useState(false),
    [reason, say] = useState(''),
    [gust, wind] = useState(false);
  const root = useRef<HTMLElement>(null),
    last = useRef<Kind>('fox');
  const j = jobs[kind],
    seen = held ?? j,
    complete = saved.length === 2 && !editing,
    scene = complete ? (detail ? 'detail' : 'fair') : 'work',
    shown = saved.find((x) => x.kind === detail),
    active = getTool(seen, idx);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const sel =
      scene === 'fair'
        ? '[data-peg-zoom=' + last.current + ']'
        : scene === 'detail'
          ? '[data-peg-action=both]'
          : '[data-peg-action=open]';
    el.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true });
  }, [scene, kind]);
  function accept(next: Job, message = '') {
    preview(null);
    say(message);
    if (JSON.stringify(next) === JSON.stringify(j)) return;
    setPast((p) => ({ ...p, [kind]: [...p[kind].slice(-30), j] }));
    setJobs((v) => ({ ...v, [kind]: next }));
  }
  function switchTo(k: Kind) {
    choose(k);
    setIdx(0);
    say('');
    preview(null);
  }
  function action(a: Action) {
    if (a === 'home') {
      onHome();
      return;
    }
    if (a === 'again') {
      setJobs({ fox: make('fox'), bird: make('bird') });
      setSaved([]);
      setPast({ fox: [], bird: [] });
      inspect(null);
      edit(false);
      switchTo('fox');
      return;
    }
    if (a === 'both') {
      inspect(null);
      wind(false);
      return;
    }
    if (a === 'change' && shown) {
      edit(true);
      inspect(null);
      switchTo(shown.kind);
      setJobs((v) => ({ ...v, [shown.kind]: { ...shown, mode: 'rack' } }));
      return;
    }
    if (a === 'breeze') {
      wind((v) => !v);
      return;
    }
    const t = getTool(j, idx);
    if (a === 'open') accept(spread(j, idx));
    if (a === 'left' || a === 'right')
      accept(carry(j, idx, t.x + (a === 'left' ? -12 : 12), t.y));
    if (a === 'hem' || a === 'bare')
      accept(
        carry(j, idx, a === 'bare' ? 505 : idx ? 408 : 328, 150),
        t.angle === 0 ? 'wood' : '',
      );
    if (a === 'close') {
      const next = close(j, idx);
      accept(next, getTool(next, idx).state === 'free' ? 'wood' : '');
    }
    if (a === 'test') accept(test(j));
    if (a === 'lift') accept({ ...j, mode: 'rack' });
    if (a === 'ink') accept({ ...j, ink: !j.ink });
    if (a === 'undo' && past[kind].length) {
      const old = past[kind].at(-1);
      if (!old) return;
      setJobs((v) => ({ ...v, [kind]: old }));
      setPast((p) => ({ ...p, [kind]: p[kind].slice(0, -1) }));
      preview(null);
      say('');
    }
    if (a === 'keep' && j.mode === 'hang' && pins(j).length) {
      const keep = saved.some((b) => b.kind === kind)
        ? saved.map((b) => (b.kind === kind ? j : b))
        : [...saved, j];
      setSaved(keep);
      last.current = kind;
      edit(false);
      inspect(null);
      if (keep.length < 2) switchTo(kind === 'fox' ? 'bird' : 'fox');
    }
  }
  function button(a: Action, disabled = false) {
    return (
      <StoryButton
        key={a}
        data-peg-action={a}
        disabled={disabled}
        press={() => action(a)}
        aria-label={w[a]}
      >
        <b aria-hidden="true">{acts[a]}</b>
        <span>{w[a]}</span>
      </StoryButton>
    );
  }
  const msg =
    reason === 'wood'
      ? w.wood
      : seen.mode === 'fall'
        ? w.no
        : seen.mode === 'hang'
          ? w.hang
          : active.state === 'line'
            ? w.line
            : pins(seen).length === 2
              ? w.two
              : active.state === 'cloth'
                ? w.one
                : active.angle > 0
                  ? w.move
                  : w.start;
  return (
    <section
      className="brina"
      data-peg-root=""
      data-phase={scene}
      data-project={kind}
      data-mode={j.mode}
      data-active={idx}
    >
      <header>
        <h2>{w.title}</h2>
        {button('home')}
      </header>
      {scene === 'work' ? (
        <>
          <div className="brina-pick">
            {kinds.map((k) => (
              <StoryButton
                key={k}
                data-peg-guest={k}
                disabled={saved.some((v) => v.kind === k) && k !== kind}
                aria-pressed={kind === k}
                press={() => switchTo(k)}
              >
                {badge(k)}
                {w[k]}
              </StoryButton>
            ))}
          </div>
          <WorkField
            j={seen}
            i={idx}
            words={w}
            onView={preview}
            select={setIdx}
            commit={accept}
          />
          <div className="brina-pick">
            {[0, 1].map((s) => (
              <StoryButton
                key={s}
                data-peg-select={s}
                aria-label={w.peg + ' ' + (s + 1)}
                aria-pressed={idx === s}
                press={() => {
                  setIdx(s);
                  say('');
                }}
              >
                <b
                  aria-hidden="true"
                  style={{ color: s ? '#9ae2d8' : '#ffc08e' }}
                >
                  ♢
                </b>
                {w.peg} {s + 1}
              </StoryButton>
            ))}
          </div>
          <div className="brina-tools">
            {(['open', 'hem', 'close', 'left', 'bare', 'right'] as const).map(
              (a) => button(a),
            )}
          </div>
          <div className="brina-tools">
            {button(j.mode === 'rack' ? 'test' : 'lift')}
            {button('ink')}
            {button('undo', !past[kind].length)}
            {button('keep', j.mode !== 'hang' || !pins(j).length)}
          </div>
          <p role="status">{msg}</p>
        </>
      ) : (
        <>
          <svg
            className="brina-field"
            viewBox="0 0 600 400"
            aria-label={w.fair}
            data-peg-gallery=""
          >
            <image href={fair} width="600" height="400" />
            <Line lo={17} hi={584} y={165} />
            {scene === 'fair'
              ? saved.map((b, k) => (
                  <g
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        last.current = b.kind;
                        inspect(b.kind);
                        wind(false);
                      }
                    }}
                    aria-label={w[b.kind]}
                    key={b.kind}
                    data-peg-kept={b.kind}
                    onClick={() => {
                      last.current = b.kind;
                      inspect(b.kind);
                      wind(false);
                    }}
                  >
                    <Mount j={b} x={k ? 437 : 194} sc={0.91} />
                    <rect
                      x={k ? 313 : 65}
                      y="61"
                      width="247"
                      height="275"
                      fill="transparent"
                    />
                  </g>
                ))
              : shown && (
                  <g
                    data-peg-detail={shown.kind}
                    className={gust && motion ? 'brina-breeze' : ''}
                  >
                    <Mount j={shown} x={330} sc={1.5} gust={gust} />
                  </g>
                )}
          </svg>
          {scene === 'fair' ? (
            <div className="brina-pick">
              {saved.map((b) => (
                <StoryButton
                  key={b.kind}
                  data-peg-zoom={b.kind}
                  press={() => {
                    last.current = b.kind;
                    inspect(b.kind);
                    wind(false);
                  }}
                >
                  {badge(b.kind)}
                  {w[b.kind]}
                </StoryButton>
              ))}
            </div>
          ) : (
            <div className="brina-tools">
              {button('both')}
              {button('change')}
              {button('breeze')}
            </div>
          )}
          {scene === 'fair' && button('again')}
          <p role="status">{w.zoom}</p>
        </>
      )}
    </section>
  );
}
