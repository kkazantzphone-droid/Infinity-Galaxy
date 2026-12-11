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
import {
  audible,
  append,
  begin,
  clamp,
  cueAt,
  cueX,
  empty,
  floor,
  helper,
  names,
  period,
  qualifies,
  resting,
  travel,
  type Beat,
  type Cue,
  type Lead,
  type Point,
  type Stroke,
  type Voice,
} from './conduct';
import { BandArt, Mark } from './BandArt';
import { bandCopy } from './copy';
import pond from './pond.webp';
import concertArt from './concert.webp';
import './puddle-band.css';
type Notice =
  | 'intro'
  | 'ready'
  | 'side'
  | 'leader'
  | 'more'
  | 'quiet'
  | 'full'
  | 'canKeep'
  | 'kept'
  | 'finished'
  | 'stage'
  | 'playing'
  | 'ended';
function playSound(ctx: AudioContext | null, b: Beat) {
  if (ctx?.state !== 'running') return;
  for (const player of names)
    if (audible(b, player)) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain(),
        now = ctx.currentTime;
      osc.type = player === 'frog' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(player === 'frog' ? 176 : 680, now);
      osc.frequency.exponentialRampToValueAtTime(
        player === 'frog' ? 88 : 470,
        now + 0.13,
      );
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(
        0.025 + b.amplitude * 0.00048,
        now + 0.008,
      );
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + 0.23);
    }
}
function Strip({
  beats,
  active,
  lead,
  guides,
}: {
  beats: Beat[];
  active: number;
  lead: Lead;
  guides: boolean;
}) {
  const sounds = beats.filter((b) => b.voice !== 'rest').length;
  const missing: Voice[] = [];
  if (!sounds) missing.push(lead);
  if (!beats.some((b) => b.voice === 'rest')) missing.push('rest');
  if (sounds < 2) missing.push('both');
  return (
    <div className="band-strip" data-band-strip="">
      {Array.from({ length: 5 }, (_, i) => {
        const b = beats[i],
          hint = guides ? missing[i - beats.length] : undefined;
        return (
          <div
            key={i}
            className="band-slot"
            data-band-slot={i}
            data-voice={b?.voice}
            data-amplitude={b?.amplitude}
            data-interval={b?.interval}
            data-x={b?.x}
            data-peak={b?.peakY}
            data-lit={i === active}
          >
            {b ? (
              <>
                <i
                  aria-hidden="true"
                  style={{ width: 4 + b.interval * 0.01 + 'px' }}
                />
                <Mark voice={b.voice} />
                <b
                  aria-hidden="true"
                  style={{ height: 2 + b.amplitude * 0.06 + 'px' }}
                />
              </>
            ) : hint ? (
              <span aria-hidden="true" className="band-ghost">
                <Mark voice={hint} />
              </span>
            ) : (
              <span aria-hidden="true">·</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
export function PuddleBand({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = bandCopy(locale),
    motion = useStoryMotion(),
    [drafts, setDrafts] = useState(empty),
    [lead, setLead] = useState<Lead>('frog'),
    [kept, setKept] = useState<Lead[]>([]),
    [concert, setConcert] = useState(false),
    [aim, setAim] = useState<Cue>('frog'),
    [accent, setAccent] = useState(44),
    [gap, setGap] = useState(550),
    [tip, setTip] = useState<Point>(resting),
    [prepared, prepare] = useState(false),
    [reaction, react] = useState<Beat | null>(null),
    [notice, say] = useState<Notice>('intro'),
    [sound, setSound] = useState(false);
  const [play, setPlay] = useState<{ lead: Lead; i: number } | null>(null),
    [lit, setLit] = useState(-1);
  const audio = useRef<AudioContext | null>(null),
    previous = useRef<number | null>(null),
    gesture = useRef<{
      id: number;
      s: Stroke;
      offset: Point;
      moved: boolean;
    } | null>(null),
    heading = useRef<HTMLHeadingElement>(null),
    context = useRef<HTMLElement>(null),
    pending = useRef<string | null>(null);
  const score = drafts[lead],
    complete = kept.length === 2,
    canKeep = qualifies(score, lead) && !kept.includes(lead),
    locked = kept.includes(lead);
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [concert]);
  useLayoutEffect(() => {
    if (pending.current) {
      context.current
        ?.querySelector<HTMLButtonElement>(
          '[data-band-action="' + pending.current + '"]',
        )
        ?.focus({ preventScroll: true });
      pending.current = null;
    }
  });
  useEffect(
    () => () => {
      void audio.current?.close().catch(() => {});
    },
    [],
  );
  async function toggleSound() {
    if (audio.current) {
      const old = audio.current;
      audio.current = null;
      setSound(false);
      await old.close().catch(() => {});
      return;
    }
    let ctx: AudioContext | undefined;
    try {
      ctx = new AudioContext();
      audio.current = ctx;
      await ctx.resume();
      if (audio.current === ctx) setSound(true);
    } catch {
      if (audio.current === ctx) audio.current = null;
      void ctx?.close().catch(() => {});
    }
  }
  function show(b: Beat) {
    react(b);
    playSound(audio.current, b);
  }
  function record(b: Beat, stamp: number | null) {
    if (concert || locked) return;
    prepare(false);
    show(b);
    const next = append(score, lead, b);
    if (next === score) {
      say(score.length >= 5 ? 'full' : 'leader');
      return;
    }
    setDrafts({ ...drafts, [lead]: next });
    previous.current = stamp;
    setLit(next.length - 1);
    say(
      qualifies(next, lead) ? 'canKeep' : b.voice === 'rest' ? 'quiet' : 'more',
    );
  }
  function selectLead(l: Lead) {
    if (kept.includes(l) || concert) return;
    setLead(l);
    setAim(l);
    prepare(false);
    setTip(resting);
    react(null);
    setLit(-1);
    previous.current = null;
    say('intro');
  }
  function choose(w: Cue) {
    setAim(w);
    if (prepared) setTip({ x: cueX[w], y: floor - accent });
  }
  function lift() {
    if (locked || concert) return;
    setTip({ x: cueX[aim], y: floor - accent });
    prepare(true);
    say('ready');
  }
  function beat() {
    if (!prepared || locked || concert) return;
    record(helper(aim, accent, gap), null);
    setTip({ x: cueX[aim], y: 300 });
  }
  function rest() {
    if (locked || concert) return;
    record(helper('rest', 0, gap), null);
    setTip({ ...resting });
  }
  function undo() {
    if (locked) return;
    const next = score.slice(0, -1);
    setDrafts({ ...drafts, [lead]: next });
    prepare(false);
    react(next.at(-1) ?? null);
    setLit(next.length - 1);
    previous.current = null;
    say(next.length ? 'more' : 'intro');
  }
  function keep() {
    if (!canKeep) return;
    const order = [...kept, lead];
    setKept(order);
    prepare(false);
    react(null);
    setLit(-1);
    previous.current = null;
    setTip(resting);
    if (order.length === 2) {
      say('finished');
      pending.current = 'concert';
    } else {
      const other = lead === 'frog' ? 'bird' : 'frog';
      setLead(other);
      setAim(other);
      say('kept');
      pending.current = 'up';
    }
  }
  function chooseConcert() {
    setConcert(true);
    setTip(resting);
    react(null);
    setLit(-1);
    say('stage');
  }
  function reset() {
    setPlay(null);
    setConcert(false);
    setKept([]);
    setDrafts(empty());
    setLead('frog');
    setAim('frog');
    setAccent(44);
    setGap(550);
    prepare(false);
    react(null);
    setTip(resting);
    setLit(-1);
    say('intro');
    previous.current = null;
  }
  function project(l: Lead, i: number) {
    const b = drafts[l][i];
    if (!b) return;
    setLead(l);
    setPlay({ lead: l, i });
    prepare(false);
    setLit(i);
    show(b);
    setTip({ x: b.x, y: b.voice === 'rest' ? 301 : floor });
    say('playing');
  }
  function finishPlayback(l: Lead) {
    prepare(false);
    setPlay(null);
    say('ended');
    pending.current = l + '-song';
  }
  useEffect(() => {
    if (!play || !motion) return;
    const next = drafts[play.lead][play.i + 1],
      delay = next?.interval ?? 550;
    const current = drafts[play.lead][play.i];
    let frame = 0;
    let began: number | undefined;
    function conductNext(now: number) {
      if (!current || !next || next.voice === 'rest') return;
      began ??= now;
      const progress = (now - began) / delay;
      if (progress >= 0.62) {
        const swing = clamp((progress - 0.62) / 0.38, 0, 1);
        const rise = swing < 0.64 ? swing / 0.64 : (1 - swing) / 0.36;
        const shift = Math.min(1, swing / 0.64);
        setTip({
          x: current.x + (next.x - current.x) * shift,
          y: floor - (floor - next.peakY) * rise,
        });
        setAim(next.voice);
        prepare(true);
      }
      if (progress < 1) frame = requestAnimationFrame(conductNext);
    }
    if (next && next.voice !== 'rest')
      frame = requestAnimationFrame(conductNext);
    const timer = window.setTimeout(() => {
      cancelAnimationFrame(frame);
      prepare(false);
      if (next) {
        setPlay({ lead: play.lead, i: play.i + 1 });
        setLit(play.i + 1);
        react(next);
        playSound(audio.current, next);
        setTip({ x: next.x, y: next.voice === 'rest' ? 301 : floor });
      } else finishPlayback(play.lead);
    }, delay);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [play, motion, drafts]);
  function advanceShow() {
    if (!play) return;
    if (play.i + 1 < drafts[play.lead].length) project(play.lead, play.i + 1);
    else finishPlayback(play.lead);
  }
  function pos(e: PointerEvent<SVGSVGElement>): Point {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : resting;
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (locked || concert || gesture.current || !e.isPrimary || e.button !== 0)
      return;
    const p = pos(e),
      node = e.target as Element,
      player = node
        .closest('[data-band-player]')
        ?.getAttribute('data-band-player');
    if (player === 'frog' || player === 'bird') {
      choose(player);
      return;
    }
    if (
      !node.closest('[data-band-grip]') &&
      Math.hypot(p.x - tip.x, p.y - tip.y) > 32
    ) {
      if (prepared && Math.abs(p.y - floor) < 23) beat();
      return;
    }
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = {
      id: e.pointerId,
      s: begin(tip),
      offset: { x: tip.x - p.x, y: tip.y - p.y },
      moved: false,
    };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const p = pos(e),
      r = travel(g.s, { x: p.x + g.offset.x, y: p.y + g.offset.y });
    g.s = r.next;
    if (Math.hypot(g.s.point.x - g.s.base.x, g.s.point.y - g.s.base.y) > 0.8)
      g.moved = true;
    setTip(g.s.point);
    if (r.hit) {
      setAim(r.hit.voice);
      record(
        { ...r.hit, interval: period(e.timeStamp, previous.current, gap) },
        e.timeStamp,
      );
    } else if (g.s.prepared && !g.s.fired) {
      setAim(cueAt(g.s.peak.x));
      prepare(true);
      say('ready');
    }
  }
  function release(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (!cancel) move(e);
    gesture.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (!g.s.fired && !g.moved && !cancel) {
      if (prepared) beat();
      else lift();
      return;
    }
    if (!g.s.fired) {
      say('side');
      prepare(false);
    }
    setTip({ x: g.s.point.x, y: 300 });
  }
  function key(e: React.KeyboardEvent<SVGSVGElement>) {
    if (concert || locked) return;
    const order: Cue[] = ['frog', 'both', 'bird'];
    if (
      ![
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        ' ',
        'Enter',
      ].includes(e.key)
    )
      return;
    e.preventDefault();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      choose(
        order[
          clamp(order.indexOf(aim) + (e.key === 'ArrowRight' ? 1 : -1), 0, 2)
        ] ?? 'both',
      );
    } else if (e.key === 'ArrowUp') lift();
    else if (prepared) beat();
    else lift();
  }
  const active = play?.lead ?? lead;
  return (
    <section
      ref={context}
      className="puddle-band"
      data-band-root=""
      data-phase={concert ? 'concert' : 'pond'}
      data-lead={active}
      data-prepared={prepared}
      data-aim={aim}
      data-order={kept.join(',')}
      data-playing={play?.lead ?? ''}
      data-index={play?.i ?? -1}
      data-notice={notice}
    >
      <header>
        <h2 tabIndex={-1} ref={heading}>
          {c.title}
        </h2>
        <StoryButton
          data-band-action="home"
          press={onHome}
          aria-label={c.home}
          title={c.home}
        >
          🗺️
        </StoryButton>
      </header>
      <svg
        role="group"
        tabIndex={concert ? -1 : 0}
        data-band-field=""
        viewBox="0 0 600 400"
        aria-label={c.scene}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => release(e)}
        onPointerCancel={(e) => release(e, true)}
        onLostPointerCapture={(e) => release(e, true)}
        onKeyDown={key}
      >
        <image
          href={concert ? concertArt : pond}
          width="600"
          height="400"
          data-band-art=""
        />
        <BandArt
          beat={reaction}
          tip={tip}
          prepared={prepared}
          aim={aim}
          first={
            !concert && !locked && !score.length && !prepared ? lead : null
          }
          picnic={concert}
        />
      </svg>
      <Strip
        beats={drafts[active]}
        active={lit}
        lead={active}
        guides={!concert && !locked}
      />
      <p className="band-message" role="status">
        {c[notice]}
      </p>
      <div className="band-buttons band-songs">
        {names.map((l) => (
          <StoryButton
            key={l}
            data-band-action={l + '-song'}
            aria-pressed={active === l}
            disabled={concert ? !!play : kept.includes(l)}
            press={() => {
              if (concert) {
                project(l, 0);
                pending.current = 'next';
              } else selectLead(l);
            }}
          >
            <Mark voice={l} />
            {l === 'frog' ? c.frogSong : c.birdSong}
            {kept.includes(l) && !concert ? ' ✓' : ''}
          </StoryButton>
        ))}
      </div>
      {!concert && !complete && (
        <>
          <div className="band-buttons band-voices">
            {(['frog', 'both', 'bird'] as const).map((v) => (
              <StoryButton
                data-band-action={v}
                key={v}
                aria-pressed={aim === v}
                press={() => choose(v)}
              >
                <Mark voice={v} />
                {c[v]}
              </StoryButton>
            ))}
          </div>
          <div className="band-buttons band-strokes">
            <StoryButton data-band-action="up" press={lift}>
              <b>↑</b>
              {c.up}
            </StoryButton>
            <StoryButton
              data-band-action="down"
              aria-disabled={!prepared}
              press={beat}
            >
              <b>↓</b>
              {c.down}
            </StoryButton>
            <StoryButton data-band-action="rest" press={rest}>
              <Mark voice="rest" />
              {c.rest}
            </StoryButton>
          </div>
          <div className="band-buttons band-options">
            <StoryButton
              data-band-action="accent"
              data-amplitude={accent}
              press={() => {
                const a = accent === 44 ? 104 : 44;
                setAccent(a);
                if (prepared) setTip({ x: cueX[aim], y: floor - a });
              }}
            >
              <b>{accent === 44 ? '◦' : '●'}</b>
              {accent === 44 ? c.soft : c.strong}
            </StoryButton>
            <StoryButton
              data-band-action="interval"
              data-interval={gap}
              press={() => setGap(gap === 550 ? 1200 : 550)}
            >
              <b>{gap === 550 ? '· ·' : '·  ·  ·'}</b>
              {gap === 550 ? c.short : c.long}
            </StoryButton>
            <StoryButton
              data-band-action="undo"
              disabled={!score.length}
              press={undo}
            >
              ↶ {c.undo}
            </StoryButton>
          </div>
          <StoryButton
            className="band-next"
            data-band-action="keep"
            disabled={!canKeep}
            press={keep}
          >
            ♫ {c.keep}
          </StoryButton>
        </>
      )}
      {!concert && complete && (
        <StoryButton
          className="band-next"
          data-band-action="concert"
          press={chooseConcert}
        >
          ✦ {c.concert}
        </StoryButton>
      )}
      {concert && play && (
        <StoryButton
          className="band-next"
          data-band-action="next"
          press={advanceShow}
        >
          ▶ {c.next}
        </StoryButton>
      )}
      <div className="band-foot">
        {concert && (
          <StoryButton data-band-action="replay" press={reset}>
            ⟳ {c.again}
          </StoryButton>
        )}
        <StoryButton
          data-band-action="sound"
          aria-pressed={sound}
          press={() => {
            void toggleSound();
          }}
        >
          {sound ? '♪' : '♩'} {sound ? c.soundOn : c.soundOff}
        </StoryButton>
      </div>
    </section>
  );
}
