import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { bottleCopy } from './copy';
import {
  clampWater,
  initialWater,
  minWater,
  maxWater,
  playNote,
  reachesWindow,
  type Duet,
  type Scene,
  type Voice,
  type Note,
} from './pitches';
import { Pond } from './Pond';
import { pondPictures } from './pictures';
import { waterY } from './pitches';
import { useBottleSound } from './sound';
import bellows from './bellows.webp';
import mallet from './mallet.webp';
import './bottles.css';

const icons = {
  home: 'M2 9l8-5 11 5 9-5v21l-9 5-11-5-8 5Zm8-5v20m11-15v20',
  sound: 'M3 13h5l7-7v21l-7-7H3Zm16-1q5 4 0 9m4-13q10 9 0 17',
  quiet: 'M3 13h5l7-7v21l-7-7H3Zm18 0 8 8m0-8-8 8',
  pour: 'M10 19q-5-3 1-11l4-5 4 5q6 8 1 11-5 5-10 0Zm14 0v10m-5-5h10',
  drain: 'M10 19q-5-3 1-11l4-5 4 5q6 8 1 11-5 5-10 0Zm9 5h10',
  keep: 'M4 23q8-2 7 3t-8 1q-2-2 1-4Zm7 2V9l13-4v16m-7 0q8-2 7 3t-8 1q-2-2 1-4Z',
  again: 'M5 18a11 11 0 1 1 5 8M4 8l1 10 9-3',
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32">
      <path
        d={icons[name]}
        stroke="currentColor"
        strokeWidth="2.1"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
type Notice =
  'start' | 'addHint' | 'emptyHint' | 'other' | 'both' | 'missing' | 'final';
type WaterDrag = {
  id: number;
  bottom: number;
  scale: number;
  start: number;
  notice: Notice;
};

export function TwoVoiceBottles({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = bottleCopy(locale),
    sound = useBottleSound();
  const root = useRef<HTMLElement>(null),
    art = useRef<HTMLDivElement>(null),
    drag = useRef<WaterDrag | null>(null);
  const [water, fill] = useState(initialWater),
    [notes, record] = useState<Partial<Duet>>({}),
    [last, setLast] = useState<Note | null>(null),
    [kept, keep] = useState<Duet[]>([]),
    [chosen, pick] = useState<Scene>(0),
    [notice, say] = useState<Notice>('start');
  const done = kept.length === 2,
    scene: Scene = done ? chosen : kept.length === 1 ? 1 : 0;
  const duet = done ? kept[scene] : notes;
  const ready = !!(
    notes.whistle &&
    reachesWindow(notes.whistle, scene) &&
    notes.chime &&
    reachesWindow(notes.chime, scene)
  );
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-duet-recall="whistle"]' : '[data-duet-play="whistle"]',
      )
      ?.focus({ preventScroll: true });
  }, [done, kept.length]);
  function play(voice: Voice) {
    const note = playNote(voice, water),
      next = { ...notes, [voice]: note };
    setLast(note);
    record(next);
    sound.play(note);
    const other = voice === 'whistle' ? 'chime' : 'whistle';
    say(
      reachesWindow(note, scene)
        ? next[other] && reachesWindow(next[other], scene)
          ? 'both'
          : 'other'
        : scene
          ? 'emptyHint'
          : 'addHint',
    );
  }
  function saveDuet() {
    if (!ready || !notes.whistle || !notes.chime) {
      say('missing');
      return;
    }
    const pair = { whistle: notes.whistle, chime: notes.chime };
    keep([...kept, pair]);
    record({});
    if (scene === 0) {
      fill(initialWater);
      setLast(null);
      say('start');
    } else {
      pick(1);
      fill(pair.chime.water);
      setLast(pair.chime);
      say('final');
    }
  }
  function recall(index: Scene, voice: Voice) {
    const note = kept[index]?.[voice];
    if (!note) return;
    pick(index);
    fill(note.water);
    setLast(note);
    sound.play(note);
  }
  function change(value: number) {
    fill(clampWater(value));
    say(ready ? 'both' : 'start');
  }
  function slide(clientY: number, d: WaterDrag) {
    change((d.bottom - clientY) / d.scale);
  }
  function startDrag(e: PointerEvent<HTMLDivElement>) {
    const r = art.current?.getBoundingClientRect();
    if (!r || !e.isPrimary || e.button !== 0 || drag.current) return;
    const d = {
      id: e.pointerId,
      bottom: r.top + (126 / 148) * r.height,
      scale: (r.height * 0.085) / 148,
      start: water,
      notice,
    };
    drag.current = d;
    e.currentTarget.setPointerCapture(e.pointerId);
    slide(e.clientY, d);
  }
  function cancel(id: number) {
    const d = drag.current;
    if (d?.id !== id) return;
    drag.current = null;
    fill(d.start);
    say(d.notice);
  }
  function restart() {
    keep([]);
    record({});
    fill(initialWater);
    setLast(null);
    pick(0);
    say('start');
  }
  const button = (
    name: 'pour' | 'drain' | 'keep' | 'again',
    text: string,
    fn: () => void,
    cue = false,
  ) => (
    <StoryButton
      data-duet-action={name}
      data-duet-cue={cue}
      aria-label={text}
      title={text}
      press={fn}
    >
      <Icon name={name} />
      {(name === 'keep' || name === 'again') && <span>{text}</span>}
    </StoryButton>
  );
  return (
    <section
      ref={root}
      className="duet-story"
      lang={locale}
      data-duet-story=""
      data-duet-scene={scene}
      data-duet-final={done}
      data-duet-water={water}
      data-duet-notice={notice}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        <StoryButton
          aria-label={c.sound}
          aria-pressed={sound.enabled}
          title={c.sound}
          data-duet-sound=""
          press={() => void sound.toggle()}
        >
          <Icon name={sound.enabled ? 'sound' : 'quiet'} />
        </StoryButton>
        <StoryButton
          data-duet-action="home"
          aria-label={c.home}
          title={c.home}
          press={onHome}
        >
          <Icon name="home" />
        </StoryButton>
      </header>
      <div ref={art} className="duet-scene" role="group" aria-label={c.view}>
        <Pond scene={scene} water={water} notes={duet ?? {}} last={last} />
        {done ? (
          (['whistle', 'chime'] as const).map((v, i) => (
            <StoryButton
              key={v}
              data-duet-recall={v}
              className={'duet-recall duet-recall-' + i}
              aria-label={c.listen + ' · ' + (i ? c.frog : c.bird)}
              title={i ? c.frog : c.bird}
              press={() => recall(scene, v)}
            >
              <span aria-hidden="true">▷</span>
            </StoryButton>
          ))
        ) : (
          <>
            <StoryButton
              className="duet-play duet-puff"
              data-duet-play="whistle"
              data-duet-cue={
                !last || (notice === 'other' && last.voice === 'chime')
              }
              aria-label={c.blow}
              title={c.blow}
              press={() => play('whistle')}
            >
              <img alt="" src={bellows} />
            </StoryButton>
            <StoryButton
              className="duet-play duet-knock"
              data-duet-play="chime"
              data-duet-cue={notice === 'other' && last?.voice === 'whistle'}
              aria-label={c.strike}
              title={c.strike}
              press={() => play('chime')}
            >
              <img alt="" src={mallet} />
            </StoryButton>
            <StoryButton
              className="duet-glass duet-neck"
              data-duet-glass="whistle"
              tabIndex={-1}
              title={c.blow}
              aria-label={c.blow}
              press={() => play('whistle')}
            />
            <StoryButton
              className="duet-glass duet-side"
              data-duet-glass="chime"
              tabIndex={-1}
              title={c.strike}
              aria-label={c.strike}
              press={() => play('chime')}
            />
            <div
              className="duet-water-track"
              role="slider"
              tabIndex={0}
              aria-label={c.water}
              aria-valuemin={minWater}
              aria-valuemax={maxWater}
              aria-valuenow={water}
              aria-orientation="vertical"
              data-duet-water-track=""
              onPointerDown={startDrag}
              onPointerMove={(e) => {
                const d = drag.current;
                if (d?.id === e.pointerId) slide(e.clientY, d);
              }}
              onPointerUp={(e) => {
                const d = drag.current;
                if (d?.id === e.pointerId) {
                  slide(e.clientY, d);
                  drag.current = null;
                }
              }}
              onPointerCancel={(e) => cancel(e.pointerId)}
              onLostPointerCapture={(e) => cancel(e.pointerId)}
              onKeyDown={(e) => {
                const delta = {
                  ArrowUp: 50,
                  ArrowRight: 50,
                  ArrowDown: -50,
                  ArrowLeft: -50,
                }[e.key];
                if (delta !== undefined) {
                  e.preventDefault();
                  change(water + delta);
                } else if (e.key === 'Home' || e.key === 'End') {
                  e.preventDefault();
                  change(e.key === 'Home' ? minWater : maxWater);
                }
              }}
            >
              <span
                data-duet-float=""
                className="duet-float"
                style={{ top: ((waterY(water) - 50) / 78) * 100 + '%' }}
                aria-hidden="true"
              >
                ↕
              </span>
            </div>
          </>
        )}
      </div>
      {done ? (
        <div className="duet-tools duet-finale">
          {([0, 1] as const).map((i) => (
            <StoryButton
              key={i}
              data-duet-picture={i}
              aria-label={i ? c.evening : c.morning}
              aria-pressed={scene === i}
              press={() => recall(i, last?.voice ?? 'whistle')}
            >
              <img alt="" src={pondPictures[i]} />
            </StoryButton>
          ))}
          {button('again', c.again, restart)}
        </div>
      ) : (
        <div className="duet-tools">
          {button(
            'drain',
            c.drain,
            () => change(water - 100),
            notice === 'emptyHint',
          )}
          {button(
            'pour',
            c.pour,
            () => change(water + 100),
            notice === 'addHint',
          )}
          {button('keep', c.keep, saveDuet, ready)}
        </div>
      )}
      <div className="duet-hint">
        {(done
          ? [c.final]
          : [c.start, c.addHint, c.emptyHint, c.other, c.both, c.missing]
        ).map((t) => (
          <p aria-hidden="true" key={t}>
            {t}
          </p>
        ))}
        <p role="status">{c[notice]}</p>
      </div>
    </section>
  );
}
