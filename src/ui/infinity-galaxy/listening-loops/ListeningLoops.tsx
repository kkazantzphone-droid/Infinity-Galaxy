import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { useStoryMotion } from '../useStoryMotion';
import { StoryButton } from '../StoryButton';
import { friends } from './art';
import { Instrument } from './Instrument';
import {
  clip,
  listen,
  max,
  min,
  startSlide,
  type Stage,
  type Note,
} from './waves';
import { loopSoundCopy } from './copy';
import './loops.css';
const paths = {
  home: 'M3 9l8-5 10 5 8-5v21l-8 5-10-5-8 5zm8-5v21m10-16v21',
  shorter: 'M28 11H7l6-6m-6 6 6 6M28 23H10',
  longer: 'M4 11h21l-6-6m6 6-6 6M4 23h18',
  play: 'M5 6q11-5 22 0l-7 16h-9zM8 10q8-3 16 0M10 15q6-2 12 0m-9 7 3 6 3-6',
  keep: 'M4 16l8 9L28 7',
  again: 'M5 18a11 11 0 1 1 5 8M3 8l2 11 9-4',
  hear: 'M3 12h6l6-6v20l-6-6H3zm17-2q7 6 0 12m4-16q12 10 0 20',
  sceneSound: 'M4 10l12-5v17q0 6-5 6t-3-7l5-2V9l-9 4z',
};
const messages = [
  'start',
  'second',
  'adjust',
  'small',
  'big',
  'call',
  'lull',
  'look',
] as const;
type Key = keyof typeof paths;
function voice(ctx: AudioContext | null, note: Note) {
  if (ctx?.state !== 'running') return;
  const hz = note.stage ? 330 : 264,
    duration = 0.55,
    buf = ctx.createBuffer(
      1,
      Math.ceil(duration * ctx.sampleRate),
      ctx.sampleRate,
    ),
    samples = buf.getChannelData(0),
    phase = (2 * Math.PI * (note.right - note.left)) / note.wavelength;
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate,
      envelope = Math.min(1, t / 0.045, (duration - t) / 0.12);
    samples[i] =
      (0.055 *
        envelope *
        (Math.sin(2 * Math.PI * hz * t) +
          Math.sin(2 * Math.PI * hz * t - phase))) /
      2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(ctx.destination);
  src.onended = () => src.disconnect();
  src.start();
}
export function ListeningLoops({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = loopSoundCopy(locale),
    motion = useStoryMotion(),
    root = useRef<HTMLElement>(null),
    audio = useRef<AudioContext | null>(null),
    finger = useRef<{
      id: number;
      piece: string;
      matrix: DOMMatrix;
      x: number;
      initial: number;
      distance: number;
      y: number;
      depth: number;
      trial: Note | undefined;
      message: (typeof messages)[number];
    } | null>(null);
  const [originDepth, setOriginDepth] = useState(0);
  const [pressed, compress] = useState(0);
  const [book, save] = useState<Note[]>([]),
    [index, select] = useState<Stage>(0),
    [position, move] = useState(startSlide(0)),
    [trial, hearNote] = useState<Note>(),
    [playing, run] = useState<Note | null>(null),
    [time, seek] = useState(0),
    [sound, enable] = useState(false),
    [message, say] = useState<(typeof messages)[number]>('start');
  const done = book.length === 2,
    stage = done ? index : book.length === 0 ? 0 : 1,
    kept = book[index],
    slide = done ? (kept?.slide ?? position) : position,
    note = done ? kept : trial;
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-loop-picture]' : '[data-loop-key="longer"]',
      )
      ?.focus({ preventScroll: true });
  }, [book.length, done]);
  useEffect(
    () => () => {
      const ctx = audio.current;
      audio.current = null;
      void ctx?.close().catch(() => {});
    },
    [],
  );
  useEffect(() => {
    if (!playing) return;
    const start = performance.now();
    let handle = 0,
      t = 0;
    function tick(now: number) {
      if (!playing) return;
      t = motion ? Math.max(t, Math.min(4, (now - start) / 270)) : 4;
      seek(t);
      if (t >= 4) {
        if (!done) {
          hearNote(playing);
          say(
            playing.ready
              ? playing.stage
                ? 'lull'
                : 'call'
              : playing.stage
                ? 'big'
                : 'small',
          );
        }
        run(null);
      } else handle = requestAnimationFrame(tick);
    }
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [playing, motion, done]);
  function test(depth = 0) {
    if (playing) return;
    setOriginDepth(depth);
    const observation = done ? kept : listen(stage, slide);
    if (!observation) return;
    voice(audio.current, observation);
    if (motion) {
      seek(0);
      run(observation);
    } else if (!done) {
      hearNote(observation);
      say(
        observation.ready ? (stage ? 'lull' : 'call') : stage ? 'big' : 'small',
      );
    }
  }
  async function toggle() {
    const old = audio.current;
    if (old) {
      audio.current = null;
      enable(false);
      await old.close().catch(() => {});
      return;
    }
    let ctx: AudioContext | undefined;
    try {
      ctx = new AudioContext();
      audio.current = ctx;
      await ctx.resume();
      if (audio.current === ctx) enable(true);
    } catch {
      if (audio.current === ctx) {
        audio.current = null;
        enable(false);
      }
      void ctx?.close().catch(() => {});
    }
  }
  function setSlide(v: number) {
    if (playing || done) return;
    move(clip(v, min, max));
    hearNote(undefined);
    say('adjust');
  }
  function action(k: Key) {
    if (k === 'home') {
      onHome();
      return;
    }
    if (k === 'hear') {
      void toggle();
      return;
    }
    if (playing) return;
    if (k === 'again') {
      save([]);
      select(0);
      move(startSlide(0));
      hearNote(undefined);
      say('start');
      return;
    }
    if (k === 'play' || k === 'sceneSound') {
      test();
      return;
    }
    if (done) return;
    if (k === 'keep') {
      if (!trial?.ready) return;
      save([...book, trial]);
      hearNote(undefined);
      if (book.length === 0) {
        move(startSlide(1));
        say('second');
      } else {
        select(0);
        say('look');
      }
      return;
    }
    setSlide(position + (k === 'longer' ? 9 : -9));
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (playing || finger.current || e.button !== 0) return;
    const node = (e.target as Element).closest<SVGElement>('[data-loop-grip]'),
      screen = e.currentTarget.getScreenCTM();
    if (!node || !screen) return;
    const piece = node.dataset.loopGrip;
    if (!piece || (done && piece === 'slide')) return;
    const matrix = screen.inverse(),
      q = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix);
    finger.current = {
      id: e.pointerId,
      piece,
      matrix,
      x: q.x,
      initial: position,
      distance: 0,
      y: q.y,
      depth: piece === 'pump' ? 0.2 : 0,
      trial,
      message,
    };
    if (piece === 'pump') compress(0.2);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function drag(e: PointerEvent<SVGSVGElement>) {
    const h = finger.current;
    if (h?.id !== e.pointerId) return;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.matrix),
      dx = q.x - h.x;
    if (h.piece === 'pump') {
      h.depth = clip(0.2 + (q.y - h.y) / 24, 0, 1);
      compress(h.depth);
      return;
    }
    h.distance = Math.max(h.distance, Math.abs(dx));
    if (h.distance >= 2) setSlide(h.initial + dx);
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const h = finger.current;
    if (h?.id !== e.pointerId) return;
    drag(e);
    finger.current = null;
    if (h.piece === 'pump') {
      compress(0);
      test(h.depth);
    } else if (h.distance < 2) setSlide(h.initial + 9);
  }
  function cancel(e: PointerEvent<SVGSVGElement>) {
    const h = finger.current;
    if (h?.id !== e.pointerId) return;
    finger.current = null;
    compress(0);
    if (h.piece === 'slide' && h.distance >= 2) {
      move(h.initial);
      hearNote(h.trial);
      say(h.message);
    }
  }
  const key = (k: Key, disabled = false) => (
    <StoryButton
      key={k}
      data-loop-key={k}
      disabled={disabled}
      aria-pressed={k === 'hear' ? sound : undefined}
      press={() => action(k)}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d={paths[k]} />
      </svg>
      {c[k]}
    </StoryButton>
  );
  return (
    <section
      ref={root}
      className="hedda-loops"
      data-hedda-story=""
      data-hedda-stage={done ? 2 : stage}
      data-hedda-board={stage}
      data-hedda-position={slide}
      data-hedda-volume={note?.volume ?? ''}
      data-hedda-ready={note?.ready ?? false}
      data-hedda-busy={!!playing}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {key('home')}
      </header>
      {done && (
        <div className="hedda-tools">
          {book.map((n, i) => (
            <StoryButton
              key={i}
              data-loop-picture={i}
              disabled={!!playing}
              aria-pressed={i === index}
              press={() => select(n.stage)}
            >
              <img src={friends[n.stage]} alt="" />
              {i ? c.mouse : c.bird}
            </StoryButton>
          ))}
        </div>
      )}
      <Instrument
        stage={stage}
        slide={slide}
        time={playing ? time : null}
        held={pressed}
        from={originDepth}
        note={note}
        done={done}
        label={c.scene}
        onDown={down}
        onMove={drag}
        onUp={up}
        onCancel={cancel}
      />
      <div className="hedda-tools">
        {done ? (
          <>
            {key('sceneSound', !!playing)}
            {key('again', !!playing)}
          </>
        ) : (
          <>
            {key('shorter', !!playing || slide <= min)}
            {key('longer', !!playing || slide >= max)}
            {key('play', !!playing)}
            {note?.ready && key('keep', !!playing)}
          </>
        )}
        {key('hear')}
      </div>
      <div className="hedda-hint">
        {messages.map((k) => (
          <span key={k} aria-hidden="true">
            {c[k]}
          </span>
        ))}
        <p aria-live="polite">{c[done ? 'look' : message]}</p>
      </div>
    </section>
  );
}
