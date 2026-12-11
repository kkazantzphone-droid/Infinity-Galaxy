import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { pinsCopy } from './copy';
import {
  start,
  move,
  rotate,
  press,
  release,
  peek,
  turnFrame,
  smoothTool,
  wipe,
  undo,
  keep,
  size,
  type P,
  type Work,
} from './pegs';
import { PinFrame } from './PinFrame';
import bench from './workbench.webp';
import gallery from './gallery.webp';
import shell from './shell.webp';
import leaf from './leaf.webp';
import block from './block.webp';
import loupe from './loupe.webp';
import './pin-pictures.css';
const art = { shell, leaf };
const field = { x: 272, y: 209, k: 1.27 };
const step: Record<string, P> = {
  left: { x: -16, y: 0 },
  right: { x: 16, y: 0 },
  up: { x: 0, y: -16 },
  down: { x: 0, y: 16 },
};
const local = (p: P): P => ({
  x: (p.x - field.x) / field.k,
  y: (p.y - field.y) / field.k,
});
const degrees = (p: P, c: P) =>
  (Math.atan2(p.y - c.y, p.x - c.x) * 180) / Math.PI;
const transform = (p: P) => 'translate(' + p.x + ' ' + p.y + ')';
const icons: Record<string, string> = {
  left: '←',
  right: '→',
  up: '↑',
  down: '↓',
  rotate: '⟳',
  push: '⤓',
  lift: '⇧',
  lower: '⇩',
  view: '◩',
  front: '▦',
  rub: '▰',
  back: '↶',
  put: '▣',
  both: '▥',
  replay: '↻',
  home: '⌂',
};
const pictures: Record<string, string> = { block, shell, leaf, zoom: loupe };
type Hand = { id: number; tool: string; start: P; before: Work; last: P };
export function PinPictures({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = pinsCopy(locale),
    [s, set] = useState(start),
    [zoom, setZoom] = useState(false);
  const section = useRef<HTMLElement>(null),
    hand = useRef<Hand | null>(null),
    focus = useRef('title'),
    live = useRef(s);
  function edit(fn: (v: Work) => Work) {
    const v = fn(live.current);
    live.current = v;
    set(v);
  }
  useLayoutEffect(() => {
    const name = focus.current;
    if (!name) return;
    focus.current = '';
    section.current
      ?.querySelector<HTMLElement>(
        name === 'title' ? 'h2' : '[data-pin-action="' + name + '"]',
      )
      ?.focus({ preventScroll: true });
  });
  function inspect(i: 0 | 1) {
    edit((v) => ({ ...v, choice: i }));
    setZoom(true);
  }
  function action(id: string) {
    const v = live.current;
    if (id === 'home') {
      onHome();
      return;
    }
    if (id === 'replay') {
      focus.current = 'title';
      setZoom(false);
      edit(() => start());
      return;
    }
    const delta = step[id];
    if (delta) {
      const p = v.phase === 'place' ? v.pose : v.cursor;
      edit((a) => move(a, { x: p.x + delta.x, y: p.y + delta.y }));
      return;
    }
    switch (id) {
      case 'rotate':
        edit((a) => rotate(a, a.pose.angle + 30));
        break;
      case 'push':
        edit((a) => press(a, Math.min(1, a.pressure + 0.25)));
        break;
      case 'lift':
        focus.current = v.phase === 'place' ? 'view' : 'push';
        edit(peek);
        break;
      case 'view':
        edit(turnFrame);
        break;
      case 'block':
        edit(smoothTool);
        break;
      case 'rub':
        edit((a) => wipe(a, a.cursor, a.cursor));
        break;
      case 'back':
        focus.current = v.phase === 'place' ? 'push' : 'view';
        edit(undo);
        break;
      case 'put': {
        const fresh = keep(v);
        if (fresh.phase === 'gallery' || fresh.shape !== v.shape)
          focus.current = 'title';
        edit(() => fresh);
        break;
      }
      case 'shell':
        inspect(0);
        break;
      case 'leaf':
        inspect(1);
        break;
      case 'zoom':
        focus.current = 'both';
        inspect(v.choice);
        break;
      case 'both':
        focus.current = v.choice ? 'leaf' : 'shell';
        setZoom(false);
        break;
    }
  }
  function keys(e: KeyboardEvent<SVGSVGElement>) {
    const id = (
      {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'up',
        ArrowDown: 'down',
      } as Record<string, string>
    )[e.key];
    const v = live.current;
    if (id && (v.phase === 'place' || v.smoothing)) {
      e.preventDefault();
      action(id);
      return;
    }
    if (v.phase === 'place' && (e.key === 'r' || e.key === 'R')) {
      e.preventDefault();
      action('rotate');
      return;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      action(
        v.phase === 'place'
          ? 'push'
          : v.smoothing
            ? 'rub'
            : v.phase === 'peek'
              ? 'view'
              : 'zoom',
      );
    }
  }
  function point(e: PointerEvent<SVGSVGElement>): P {
    const m = e.currentTarget.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || hand.current) return;
    const tool = (e.target as Element)
      .closest('[data-pin-tool]')
      ?.getAttribute('data-pin-tool');
    if (!tool) return;
    e.preventDefault();
    const p = point(e),
      v = live.current;
    hand.current = {
      id: e.pointerId,
      tool,
      start: p,
      last: v.cursor,
      before: v,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'surface') {
      const at = local(p);
      hand.current.last = at;
      edit((a) => wipe(a, at, at, v.heights));
    }
    if (tool === 'block') edit((a) => wipe(a, a.cursor, a.cursor, v.heights));
  }
  function drag(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (!h || e.pointerId !== h.id) return;
    const p = point(e),
      v = h.before,
      dx = (p.x - h.start.x) / field.k,
      dy = (p.y - h.start.y) / field.k;
    switch (h.tool) {
      case 'shape':
        edit((a) => move(a, { x: v.pose.x + dx, y: v.pose.y + dy }));
        break;
      case 'rotate':
        edit((a) =>
          rotate(
            a,
            v.pose.angle +
              degrees(local(p), v.pose) -
              degrees(local(h.start), v.pose),
          ),
        );
        break;
      case 'lever':
        edit((a) => press(a, v.pressure + (p.y - h.start.y) / 104, v.heights));
        break;
      case 'block':
      case 'surface': {
        const target =
          h.tool === 'block'
            ? { x: v.cursor.x + dx, y: v.cursor.y + dy }
            : local(p);
        const at = move(live.current, target).cursor;
        edit((a) => wipe(a, h.last, at, v.heights));
        h.last = at;
        break;
      }
    }
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel: boolean) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    if (cancel) edit(() => h.before);
    else if (h.tool === 'shell' || h.tool === 'leaf') {
      const p = point(e);
      if (Math.hypot(p.x - h.start.x, p.y - h.start.y) < 18) action(h.tool);
    } else {
      const p = point(e);
      if (p.x !== h.start.x || p.y !== h.start.y) drag(e);
      if (h.tool === 'lever') edit(release);
    }
    hand.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function button(
    id: string,
    label: string,
    options: { icon?: string; disabled?: boolean; selected?: boolean } = {},
  ) {
    const pic = options.icon ?? id,
      img = pictures[pic];
    return (
      <StoryButton
        key={id}
        data-pin-action={id}
        press={() => action(id)}
        aria-label={label}
        title={label}
        disabled={options.disabled}
        aria-pressed={options.selected}
      >
        <i aria-hidden="true">{img ? <img src={img} alt="" /> : icons[pic]}</i>
        {!step[id] && <span>{label}</span>}
      </StoryButton>
    );
  }
  const toy = size[s.shape],
    placing = s.phase === 'place',
    finished = s.phase === 'gallery',
    cue = s.note === 'first';
  const chosen = s.kept[s.choice];
  const choices = [
    { x: 278, y: 192 },
    { x: 480, y: 192 },
  ];
  return (
    <section
      ref={section}
      className="pin-pictures"
      data-pin-root=""
      data-pin-phase={s.phase}
      data-shape={s.shape}
      data-note={s.note}
      data-pressure={s.pressure}
      data-smoothing={s.smoothing}
      data-side={s.side}
    >
      <header>
        <h2 tabIndex={-1}>{finished ? c.ending : c.title}</h2>
        <StoryButton
          data-pin-action="home"
          press={onHome}
          aria-label={c.home}
          title={c.home}
        >
          ⌂
        </StoryButton>
      </header>
      <p className="pin-story-note" role="status">
        {c[s.note]}
      </p>
      <svg
        className="pin-scene"
        data-pin-field=""
        role="group"
        aria-label={c.scene}
        tabIndex={0}
        viewBox="0 0 600 400"
        onKeyDown={keys}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={(e) => end(e, false)}
        onPointerCancel={(e) => end(e, true)}
        onLostPointerCapture={(e) => end(e, true)}
      >
        <image
          href={finished ? gallery : bench}
          data-pin-art={finished ? 'gallery' : 'bench'}
          width="600"
          height="400"
          pointerEvents="none"
        />
        {finished ? (
          <>
            {s.kept.map((r, i) => {
              const p = choices[i];
              if (!p) return null;
              return (
                <g
                  key={r.shape}
                  transform={transform(p) + ' scale(.58)'}
                  data-pin-tool={r.shape}
                  className="pin-grab"
                >
                  <path
                    d="M-104-85 0-132 104-85"
                    fill="none"
                    stroke="#67422e"
                    strokeWidth="5"
                  />
                  <circle cy="-132" r="6" fill="#caa55f" />
                  <PinFrame relief={r} id={r.shape} side={s.side} />
                  <image
                    href={art[r.shape]}
                    x="-40"
                    y="119"
                    width="80"
                    height="70"
                  />
                  <rect
                    x="-160"
                    y="-94"
                    width="320"
                    height="188"
                    fill="transparent"
                  />
                </g>
              );
            })}
            {zoom && chosen && (
              <g data-pin-zoom="" transform="translate(347 202) scale(1.34)">
                <PinFrame relief={chosen} id="zoom" side={s.side} />
                <image
                  href={loupe}
                  x="115"
                  y="58"
                  width="49"
                  height="33"
                  pointerEvents="none"
                />
              </g>
            )}
          </>
        ) : (
          <>
            <g pointerEvents="none">
              <circle
                cx="45"
                cy="58"
                r="37"
                fill="#946e43"
                stroke="#67432a"
                strokeWidth="3"
              />
              <defs>
                <clipPath id="pin-portrait-window">
                  <circle cx="45" cy="58" r="32" />
                </clipPath>
              </defs>
              <g clipPath="url(#pin-portrait-window)">
                <svg
                  x="12"
                  y="25"
                  width="66"
                  height="66"
                  viewBox="32 190 135 135"
                >
                  <image href={gallery} width="600" height="400" />
                </svg>
              </g>
            </g>
            <g
              transform={
                'translate(' +
                field.x +
                ' ' +
                field.y +
                ') scale(' +
                field.k +
                ')'
              }
              data-pin-lattice=""
            >
              <PinFrame relief={s} id="work" side={s.side} placing={placing}>
                {placing && (
                  <g
                    data-pin-shape={s.shape}
                    data-pin-tool="shape"
                    className="pin-grab"
                    transform={
                      transform(s.pose) + ' rotate(' + s.pose.angle + ')'
                    }
                  >
                    <image
                      href={art[s.shape]}
                      x={-toy.w / 2}
                      y={-toy.h / 2}
                      width={toy.w}
                      height={toy.h}
                    />
                    <ellipse
                      rx={toy.w * 0.46}
                      ry={toy.h * 0.47}
                      fill="transparent"
                    />
                  </g>
                )}
              </PinFrame>
              {placing && (
                <g
                  transform={
                    transform(s.pose) + ' rotate(' + s.pose.angle + ')'
                  }
                >
                  <path
                    d={'M' + toy.w * 0.38 + ' 0H' + (toy.w / 2 + 13)}
                    stroke="#e8c28c"
                    strokeWidth="3"
                    pointerEvents="none"
                  />
                  <g
                    data-pin-rotate=""
                    data-pin-tool="rotate"
                    className="pin-grab"
                    transform={'translate(' + (toy.w / 2 + 13) + ' 0)'}
                  >
                    <circle
                      r="13"
                      fill="#22464f"
                      stroke="#ffd99b"
                      strokeWidth="2.6"
                    />
                    <path
                      d="M5-5a7 7 0 1 0 1 8m-1-12v5h-5"
                      fill="none"
                      stroke="#ffe4a2"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <circle r="37" fill="transparent" />
                  </g>
                </g>
              )}
              {cue && (
                <g transform={transform(s.pose)} pointerEvents="none">
                  <path
                    d="M-8 22Q-19 42-49 43m9-7-10 7 11 4"
                    fill="none"
                    stroke="#343537"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M-8 22Q-19 42-49 43m9-7-10 7 11 4"
                    fill="none"
                    stroke="#fff1ab"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              )}
              {s.smoothing && (
                <>
                  <rect
                    data-pin-tool="surface"
                    x="-159"
                    y="-93"
                    width="318"
                    height="186"
                    fill="transparent"
                  />
                  <g
                    data-pin-block=""
                    data-pin-tool="block"
                    transform={transform(s.cursor)}
                    className="pin-grab"
                  >
                    <circle
                      r="22"
                      fill="#b9e8d2"
                      fillOpacity=".25"
                      stroke="#a4ddc4"
                      strokeDasharray="4 3"
                      strokeWidth="2"
                    />
                    <image
                      href={block}
                      x="-27"
                      y="-30"
                      width="54"
                      height="39"
                    />
                    <circle r="35" fill="transparent" />
                  </g>
                </>
              )}
            </g>
            {placing ? (
              <g>
                <rect
                  x="499"
                  y="100"
                  width="48"
                  height="171"
                  rx="18"
                  fill="#88522e"
                  stroke="#513923"
                  strokeWidth="3"
                />
                <rect
                  x="518"
                  y="129"
                  width="10"
                  height="114"
                  rx="5"
                  fill="#3c3027"
                />
                {[0, 1, 2, 3, 4].map((i) => (
                  <path
                    key={i}
                    d={'M504 ' + (133 + i * 26) + 'h8'}
                    stroke="#f1c992"
                    strokeWidth="2"
                  />
                ))}
                <g
                  data-pin-handle=""
                  data-pin-tool="lever"
                  className="pin-grab"
                  transform={'translate(523 ' + (133 + s.pressure * 104) + ')'}
                >
                  <rect
                    x="-26"
                    y="-12"
                    width="52"
                    height="24"
                    rx="11"
                    fill="#ae4d35"
                    stroke="#543722"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M-17-5q17-4 34 0"
                    fill="none"
                    stroke="#f7ad72"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <rect
                    x="-47"
                    y="-46"
                    width="94"
                    height="92"
                    rx="25"
                    fill="transparent"
                  />
                </g>
              </g>
            ) : (
              <image
                href={art[s.shape]}
                x="483"
                y="146"
                width="81"
                height="91"
                pointerEvents="none"
              />
            )}
          </>
        )}
      </svg>
      <div className="pin-controls">
        {!finished && (placing || s.smoothing) && (
          <div className="pin-directions">
            {['left', 'up', 'down', 'right'].map((id) =>
              button(id, c[id as 'left' | 'right' | 'up' | 'down']),
            )}
          </div>
        )}
        {placing ? (
          <div className="pin-trio">
            {button('rotate', c.rotate)}
            {button('push', c.push)}
            {button('lift', c.lift)}
          </div>
        ) : finished ? (
          <>
            <div className="pin-pair">
              {button('shell', c.shell, { selected: zoom && s.choice === 0 })}
              {button('leaf', c.leaf, { selected: zoom && s.choice === 1 })}
            </div>
            <div className="pin-trio">
              {zoom ? button('both', c.both) : button('zoom', c.zoom)}
              {button('view', s.side ? c.front : c.view, {
                icon: s.side ? 'front' : 'view',
                selected: s.side,
              })}
              {button('replay', c.again)}
            </div>
          </>
        ) : (
          <>
            <div className="pin-trio">
              {button('lift', c.lower, { icon: 'lower' })}
              {button('view', s.side ? c.front : c.view, {
                icon: s.side ? 'front' : 'view',
                selected: s.side,
              })}
              {button('block', c.block, { selected: s.smoothing })}
            </div>
            <div className="pin-trio">
              {s.smoothing && button('rub', c.rub)}
              {button('back', c.back, { disabled: !s.previous })}
              {button('put', c.put)}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
