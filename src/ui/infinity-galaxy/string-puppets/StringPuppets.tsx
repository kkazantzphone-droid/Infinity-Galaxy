import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import {
  begin,
  dist,
  hole,
  joints,
  keep,
  limit,
  linkage,
  tie,
  tug,
  type Joint,
  type Knot,
  type Play,
  type P,
  type Scene,
} from './cords';
import { PuppetArt } from './PuppetArt';
import { bodies, limbArt } from './figures';
import { puppetsCopy } from './copy';
import art from './cabinet.webp';
import theatre from './theatre.webp';
import ringArt from './ring.webp';
import './puppets.css';
const paths = {
  home: 'M3 9l8-5 10 5 8-5v20l-8 5-10-5-8 5Zm8-5v20m10-15v20',
  free: 'M4 23q13-19 20-7c5 8-12 9-11 0l1-8m3-4 3 6m5-4-3 5',
  keep: 'M4 23h24v5H4Zm3-5 6 4L27 6',
  play: 'M10 5v22l17-11Z',
  back: 'm24 7-14 9 14 9Z',
  next: 'm8 7 14 9-14 9Z',
  zoom: 'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-1 6 9 9',
  again: 'M5 18a11 11 0 1 1 4 8M4 8l1 10 9-3',
};
type Glyph = keyof typeof paths | 'near' | 'far' | 'pull' | 'release';
function Icon({ name }: { name: Glyph }) {
  if (name === 'pull' || name === 'release')
    return (
      <svg viewBox="0 0 36 32" aria-hidden="true">
        <image href={ringArt} x="2" y="6" width="21" height="21" />
        <path
          d={
            name === 'pull' ? 'M28 5v21m-5-7 5 8 5-8' : 'M28 27V6m-5 7 5-8 5 8'
          }
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
    );
  if (name === 'near' || name === 'far')
    return (
      <svg viewBox="0 0 40 30" aria-hidden="true">
        <path
          d="M5 23 33 8"
          stroke="#cd9b58"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <circle cx="7" cy="23" r="3" fill="#795430" />
        <circle cx="16" cy="18" r="3" fill="#ffdb75" />
        <circle cx="31" cy="10" r="3" fill="#ffdb75" />
        <ellipse
          cx={name === 'near' ? 16 : 31}
          cy={name === 'near' ? 18 : 10}
          rx="6"
          ry="7"
          stroke="#ffb697"
          strokeWidth="2.8"
          fill="none"
        />
        <path
          d={name === 'near' ? 'M15 25q-1 3-7 2' : 'M31 17q0 8-10 9'}
          stroke="#ffb697"
          strokeWidth="2"
          fill="none"
        />
      </svg>
    );
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={paths[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
type E = PointerEvent<SVGSVGElement>;
type Grab = {
  id: number;
  piece: 'ring' | 'loop' | 'limb' | 'peg' | 'kept';
  joint: Joint;
  peg: Knot;
  scene: Scene;
  origin: P;
  before: Play;
  live: Play;
  moved: boolean;
};
const coord = (e: E): P => {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: -1, y: -1 };
};
function jointOf(n: Element | null, k: string): Joint {
  const v = Number(n?.getAttribute(k));
  return v === 1 || v === 2 || v === 3 ? v : 0;
}
export function StringPuppets({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(() => begin()),
    [end, looseEnd] = useState<P>(),
    [zoom, enlarge] = useState(false),
    [playing, dance] = useState(false);
  const grip = useRef<Grab | null>(null),
    root = useRef<HTMLElement>(null),
    motionAllowed = useStoryMotion(),
    w = puppetsCopy(locale),
    final = s.phase === 'theatre';
  const last = Math.max(0, (s.kept[s.selected]?.beats.length ?? 1) - 1);
  useEffect(() => {
    if (!playing) return;
    let previous: number | undefined,
      at = 0,
      frame = 0;
    const tick = (now: number) => {
      if (!motionAllowed) {
        dance(false);
        return;
      }
      at = Math.min(
        last,
        at + (previous === undefined ? 0 : Math.min(70, now - previous) / 320),
      );
      previous = now;
      set((old) => ({ ...old, at }));
      if (at >= last) dance(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, last, motionAllowed]);
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        '[data-puppet-action="' + (final ? 'first' : 'near') + '"]',
      )
      ?.focus({ preventScroll: true });
  }, [s.scene, final]);
  function select(show: Scene) {
    dance(false);
    set({ ...s, selected: show, at: 0 });
  }
  function watch() {
    if (!motionAllowed) {
      const beats = s.kept[s.selected]?.beats ?? [];
      const current = beats[Math.floor(s.at)]?.pull ?? 0;
      const next = beats.findIndex(
        (beat, index) => index > s.at && Math.abs(beat.pull - current) > 0.1,
      );
      set({ ...s, at: next < 0 ? 0 : next });
      return;
    }
    if (!playing) {
      set({ ...s, at: 0 });
      dance(true);
    }
  }
  function down(e: E) {
    if (!e.isPrimary || e.button !== 0 || grip.current) return;
    const t = e.target as Element,
      kept = t.closest('[data-puppet-select]'),
      loop = t.closest('[data-puppet-loop]'),
      part = t.closest('[data-puppet-limb]'),
      peg = t.closest('[data-puppet-peg]');
    let piece: Grab['piece'],
      joint = s.joint,
      k: Knot = 0,
      sc: Scene = 0;
    if (final && kept) {
      piece = 'kept';
      sc = kept.getAttribute('data-puppet-select') === '1' ? 1 : 0;
    } else if (final) return;
    else if (t.closest('[data-puppet-ring]')) piece = 'ring';
    else if (loop) {
      piece = 'loop';
      joint = jointOf(loop, 'data-puppet-loop');
    } else if (peg) {
      piece = 'peg';
      const ids = (peg.getAttribute('data-puppet-peg') ?? '0-1')
        .split('-')
        .map(Number);
      joint = joints.find((j) => j === ids[0]) ?? 0;
      k = ids[1] === 2 ? 2 : 1;
    } else if (part) {
      piece = 'limb';
      joint = jointOf(part, 'data-puppet-limb');
    } else return;
    const p = coord(e);
    grip.current = {
      id: e.pointerId,
      piece,
      joint,
      peg: k,
      scene: sc,
      origin: p,
      before: s,
      live: s,
      moved: false,
    };
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (piece === 'loop' || piece === 'limb') set({ ...s, joint });
  }
  function move(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = coord(e);
    if (!g.moved && dist(p, g.origin) < 2) return;
    g.moved = true;
    if (g.piece === 'ring') {
      g.live = tug(g.live, g.before.pull + p.y - g.origin.y);
      set(g.live);
    }
    if (g.piece === 'loop') {
      const original = linkage(g.before.scene, g.joint, 0, g.before.pull).end;
      looseEnd({
        x: original.x + p.x - g.origin.x,
        y: original.y + p.y - g.origin.y,
      });
    }
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    looseEnd(undefined);
    set(g.before);
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = coord(e);
    if (p.x < 0 || p.x > 450 || p.y < 0 || p.y > 316) {
      cancel(e);
      return;
    }
    move(e);
    grip.current = null;
    looseEnd(undefined);
    if (g.piece === 'ring') {
      set(
        g.moved
          ? tug(g.live, 0)
          : tug(g.before, g.before.pull >= limit - 1 ? 0 : limit),
      );
      return;
    }
    if (g.piece === 'kept' && !g.moved) {
      select(g.scene);
      return;
    }
    if (g.piece === 'peg' && !g.moved) {
      set(tie(g.before, g.joint, g.peg));
      return;
    }
    if (g.piece === 'loop') {
      let k: Knot = 1;
      if (g.moved) {
        const from = linkage(g.before.scene, g.joint, 0, g.before.pull).end;
        const dest = {
          x: from.x + p.x - g.origin.x,
          y: from.y + p.y - g.origin.y,
        };
        const near = dist(dest, hole(g.before.scene, g.joint, 1, 0)),
          far = dist(dest, hole(g.before.scene, g.joint, 2, 0));
        if (Math.min(near, far) > 24) {
          set({ ...g.before, joint: g.joint });
          return;
        }
        k = near <= far ? 1 : 2;
      }
      set(tie(g.before, g.joint, k));
    }
  }
  const button = (
    name: Glyph,
    label: string,
    act: () => void,
    text = false,
    pressed?: boolean,
  ) => (
    <StoryButton
      data-puppet-action={name}
      title={label}
      aria-label={label}
      press={act}
      aria-pressed={pressed}
    >
      <Icon name={name} />
      {text && label}
    </StoryButton>
  );
  return (
    <section
      className="nico-puppets"
      ref={root}
      data-puppet-root=""
      data-puppet-phase={s.phase}
      data-puppet-scene={s.scene}
      data-puppet-joint={s.joint}
      data-puppet-height={s.pull}
      data-puppet-earned={s.danced}
      data-puppet-beats={s.beats.length}
      data-puppet-selected={s.selected}
      data-puppet-at={s.at}
      data-puppet-playing={playing}
      data-puppet-zoom={zoom}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (!final && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
          e.preventDefault();
          set(tug(s, s.pull + (e.key === 'ArrowDown' ? 6 : -6)));
        }
      }}
    >
      <header>
        <h2>{final ? w.ending : w.title}</h2>
        {button('home', w.home, onHome)}
      </header>
      <div className="nico-stage">
        <img src={final && !zoom ? theatre : art} alt="" draggable={false} />
        <svg
          viewBox="0 0 450 316"
          role="img"
          aria-label={w.scene}
          data-puppet-field=""
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          <PuppetArt s={s} end={end} zoom={zoom} />
        </svg>
      </div>
      <div className="nico-controls">
        {final ? (
          <>
            <div>
              {s.kept.map((show) => (
                <StoryButton
                  key={show.scene}
                  data-puppet-action={show.scene === 0 ? 'first' : 'second'}
                  aria-label={show.scene === 0 ? w.frog : w.crane}
                  aria-pressed={s.selected === show.scene}
                  press={() => select(show.scene)}
                >
                  <img src={bodies[show.scene]} alt="" />
                </StoryButton>
              ))}
              {button(
                'zoom',
                zoom ? w.both : w.close,
                () => enlarge(!zoom),
                false,
                zoom,
              )}
              {button('play', motionAllowed ? w.play : w.pose, watch, true)}
            </div>
            <div>
              {button('back', w.back, () => {
                dance(false);
                set({ ...s, at: Math.max(0, s.at - 0.5) });
              })}
              {button('next', w.next, () => {
                dance(false);
                set({ ...s, at: Math.min(last, s.at + 0.5) });
              })}
              {button(
                'again',
                w.again,
                () => {
                  dance(false);
                  enlarge(false);
                  set(begin());
                },
                true,
              )}
            </div>
          </>
        ) : (
          <>
            <div role="group" aria-label={w.select}>
              {joints.map((j) => (
                <StoryButton
                  key={j}
                  data-puppet-choice={j}
                  aria-label={w.limbs[j]}
                  aria-pressed={s.joint === j}
                  press={() => set({ ...s, joint: j })}
                >
                  <img
                    alt=""
                    src={limbArt(s.scene, j)}
                    style={{ transform: sideScale(j) }}
                  />
                </StoryButton>
              ))}
            </div>
            <div>
              {button(
                'near',
                w.near,
                () => set(tie(s, s.joint, 1)),
                false,
                s.ties[s.joint] === 1,
              )}
              {button(
                'far',
                w.far,
                () => set(tie(s, s.joint, 2)),
                false,
                s.ties[s.joint] === 2,
              )}
              {button('free', w.free, () => set(tie(s, s.joint, 0)))}
            </div>
            <div>
              {button('pull', w.pull, () => set(tug(s, limit)))}
              {button('release', w.release, () => set(tug(s, 0)))}
              <StoryButton
                data-puppet-action="keep"
                aria-label={w.keep}
                disabled={!s.danced}
                press={() => set(keep(s))}
              >
                <Icon name="keep" />
                {w.keep}
              </StoryButton>
            </div>
          </>
        )}
      </div>
      <div className="nico-hint">
        <p role="status">
          {final
            ? w.stage
            : s.danced
              ? w.done
              : s.ties.includes(0)
                ? w.loose
                : s.raised
                  ? w.up
                  : s.pull > 0
                    ? w.short
                    : w.ready}
        </p>
        {[w.stage, w.done, w.loose, w.up, w.short, w.ready].map((message) => (
          <p aria-hidden="true" key={message}>
            {message}
          </p>
        ))}
      </div>
    </section>
  );
}
const sideScale = (j: Joint) => (j % 2 === 0 ? 'scaleX(-1)' : 'none');
