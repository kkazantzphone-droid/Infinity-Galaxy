import { useId, useLayoutEffect, useReducer, useRef } from 'react';
import type { ButtonHTMLAttributes, KeyboardEvent, PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  glasses,
  lamp,
  lightCavern,
  mirrors,
  opening,
  phase,
  pictures,
  pivots,
  segment,
  snap,
  trace,
  turnOne,
  windows,
} from './reflection';
import type { Glass, Mirror, Picture, Point, Ray } from './reflection';
import { cavernCopy } from './copy';
import cave from './cave.webp';
import show from './show.webp';
import './lantern-cavern.css';

const colour: Record<Glass, string> = {
  amber: '#ffc467',
  aqua: '#77e1d4',
  violet: '#d4a0eb',
};
const inks: Record<Glass, string> = {
  amber: '#a46f29',
  aqua: '#337d81',
  violet: '#79588b',
};
const display: Record<Picture, Point> = {
  moth: { x: 229, y: 178 },
  fern: { x: 415, y: 178 },
};
function Symbol({ glass }: { glass: Glass }) {
  if (glass === 'amber')
    return (
      <path
        d="m0-7 2.2 4.8 5 .8-3.8 3.6.9 5.1L0 4l-4.3 2.3.8-5.1-3.8-3.6 5.1-.8Z"
        fill="#ffefb0"
        stroke="#885c2e"
        strokeWidth="1.25"
      />
    );
  if (glass === 'aqua')
    return (
      <g fill="none" strokeLinecap="round">
        <path
          d="M-8-2q3-4 6 0t6 0 5 0M-8 3q3-4 6 0t6 0 5 0"
          stroke="#315f69"
          strokeWidth="2.8"
        />
        <path d="M-8-3q3-4 6 0t6 0 5 0" stroke="#e6ffeb" strokeWidth="1.4" />
      </g>
    );
  return (
    <g fill="#f3d9ec" stroke="#765288" strokeWidth="1.4">
      <path d="m-4-7 5 7-5 7-5-7Zm9 3 3 4-3 4-3-4Z" />
    </g>
  );
}
function PictureMark({ picture, lit }: { picture: Picture; lit: boolean }) {
  return picture === 'moth' ? (
    <g data-cavern-picture={picture} strokeLinejoin="round">
      <path
        d="M-1 0Q-8-13-17-10q0 11 8 13-6 2-4 7 9 2 13-6 5 8 13 6 2-6-4-7 8-2 8-13Q8-13 1 0Z"
        fill={lit ? '#fff0c4' : '#99b1ac'}
        stroke={lit ? '#735c51' : '#45636a'}
        strokeWidth="1.4"
      />
      <path
        d="M0-3v10m-1-10-4-4m6 4 4-4m-15 2 3 5m17-5-3 5"
        fill="none"
        stroke={lit ? '#6c5960' : '#41575e'}
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </g>
  ) : (
    <g data-cavern-picture={picture} strokeLinecap="round">
      <path
        d="M-10 13Q0 3 11-13"
        fill="none"
        stroke={lit ? '#f7ecc3' : '#a4b8ac'}
        strokeWidth="2.6"
      />
      {[
        [-5, 7],
        [-1, 2],
        [4, -4],
        [8, -9],
      ].map(([x = 0, y = 0], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path
            d="M0 0q-8 0-8-6 6 0 8 6Zm1-1q8 2 11-4-6-2-11 4Z"
            fill={lit ? '#e7ecc1' : '#9db5a8'}
            stroke={lit ? '#65715a' : '#536b65'}
            strokeWidth=".75"
          />
        </g>
      ))}
    </g>
  );
}
function Panel({
  picture,
  glass,
  preview,
  center,
  large = false,
}: {
  picture: Picture;
  glass: Glass | undefined;
  preview: Glass | null;
  center: Point;
  large?: boolean;
}) {
  const fill = glass ?? preview,
    lit = Boolean(fill);
  return (
    <g
      transform={`translate(${center.x} ${center.y}) scale(${large ? 2.16 : 1})`}
    >
      {lit && (
        <ellipse
          rx="32"
          ry="33"
          fill={colour[fill ?? 'amber']}
          opacity={glass ? 0.21 : 0.12}
        />
      )}
      <g
        data-cavern-panel={picture}
        data-cavern-ink={glass ?? 'unlit'}
        data-cavern-preview={preview ?? ''}
      >
        <path
          d="M-26 20V-6q1-18 25-22Q22-26 26-7v27q-27 9-52 0Z"
          fill="#697873"
          stroke="#374d51"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M-22 17V-6q2-15 21-18Q18-22 22-6v23q-22 7-44 0Z"
          fill={fill ? colour[fill] : '#456165'}
          stroke={fill ? inks[fill] : '#a1aaa0'}
          strokeWidth="1.7"
        />
        <path
          d="m-17-14 3 1m11-7 4 2m12 2 3 3"
          stroke={lit ? '#fff2c9' : '#bac6b9'}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <PictureMark picture={picture} lit={lit} />
        {glass && (
          <g data-cavern-motif={glass} transform="translate(0 15) scale(.65)">
            {[-19, 0, 19].map((x) => (
              <g key={x} transform={`translate(${x} 0)`}>
                <Symbol glass={glass} />
              </g>
            ))}
          </g>
        )}
      </g>
    </g>
  );
}
function Lantern({ glass }: { glass: Glass }) {
  return (
    <g transform={`translate(${lamp.x} ${lamp.y}) rotate(45)`}>
      <path
        d="M-47-10q-8 2-6 11l6 9h15v-22Z"
        fill="#a88254"
        stroke="#62533d"
        strokeWidth="2.2"
      />
      <path
        d="m-37-12 20-2L1-10v20l-18 4-20-2Z"
        fill="#caa871"
        stroke="#624e39"
        strokeWidth="2.5"
      />
      <path
        d="m-31-9 12-1v20l-12-1Z"
        fill={colour[glass]}
        stroke="#84683e"
        strokeWidth="1.6"
      />
      <ellipse
        rx="4"
        ry="10"
        fill={colour[glass]}
        stroke="#b18648"
        strokeWidth="1.9"
      />
      <path
        d="M-32-14q-1-14 9-13t7 13"
        fill="none"
        stroke="#9e8252"
        strokeWidth="3.3"
      />
    </g>
  );
}
function Badge({ mirror }: { mirror: Mirror }) {
  return mirror === 0 ? (
    <path
      d="m0-6 6 10h-12Z"
      fill="#e9b878"
      stroke="#705136"
      strokeWidth="1.4"
    />
  ) : (
    <circle r="5.2" fill="#82c5b5" stroke="#386967" strokeWidth="1.6" />
  );
}
function Silver({
  mirror,
  angle,
  selected,
}: {
  mirror: Mirror;
  angle: number;
  selected: boolean;
}) {
  const { a, b } = segment(mirror, angle),
    p = pivots[mirror];
  return (
    <g data-cavern-mirror={mirror} data-cavern-angle={angle}>
      <path
        d={`M${p.x - 15} ${p.y + 21}l8-21h14l9 21Z`}
        fill="#967b5f"
        stroke="#514b43"
        strokeWidth="2.4"
      />
      <path
        d={`M${p.x - 18} ${p.y + 23}h36`}
        stroke="#bda37f"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <line
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        stroke="#3b5560"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <line
        data-cavern-silver=""
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        stroke="#c6ece7"
        strokeWidth="5.8"
        strokeLinecap="round"
      />
      <line
        x1={a.x}
        y1={a.y - 1}
        x2={b.x}
        y2={b.y - 1}
        stroke="#f3f5d9"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <g transform={`translate(${p.x} ${p.y})`}>
        <circle r="9" fill="#85765f" stroke="#514b40" strokeWidth="1.7" />
        <Badge mirror={mirror} />
      </g>
      <g data-cavern-grip={mirror} transform={`translate(${b.x} ${b.y})`}>
        <circle
          r={selected ? 9 : 6}
          fill={selected ? '#fde7a7' : '#9a9677'}
          stroke="#635a45"
          strokeWidth="2.4"
        />
        {selected && (
          <path
            d="m-3 1 3-3 3 3"
            stroke="#746447"
            fill="none"
            strokeWidth="1.7"
          />
        )}
      </g>
    </g>
  );
}
function Beam({ rays, glass }: { rays: readonly Ray[]; glass: Glass }) {
  return (
    <g strokeLinecap="round" fill="none">
      {rays.map((ray, i) => {
        const { from, to, end } = ray,
          coords = { x1: from.x, y1: from.y, x2: to.x, y2: to.y };
        const x = (from.x + to.x) / 2,
          y = (from.y + to.y) / 2,
          bearing = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
        return (
          <g key={i}>
            <line
              {...coords}
              stroke={colour[glass]}
              strokeWidth="11"
              opacity=".17"
            />
            <line
              {...coords}
              stroke={colour[glass]}
              strokeWidth="4.6"
              opacity=".93"
            />
            <line
              {...coords}
              data-cavern-ray={i}
              data-cavern-end={end}
              stroke="#fff9d6"
              strokeWidth="1.45"
            />
            {Math.hypot(to.x - from.x, to.y - from.y) > 51 && (
              <path
                transform={`translate(${x} ${y}) rotate(${bearing})`}
                d="m-3-3 5 3-5 3"
                stroke={colour[glass]}
                strokeWidth="1.7"
              />
            )}
          </g>
        );
      })}
    </g>
  );
}
function Rock({
  at,
  glass,
  bright,
}: {
  at: Point;
  glass: Glass;
  bright: boolean;
}) {
  return (
    <g data-cavern-rock="" transform={`translate(${at.x} ${at.y})`}>
      <circle
        r={bright ? 22 : 14}
        fill={colour[glass]}
        opacity={bright ? 0.36 : 0.18}
      />
      <path
        d="m-12 2 4-10 13-3 9 9-4 8-15 3Z"
        fill="#82877a"
        stroke="#495e5c"
        strokeWidth="1.7"
      />
      <path
        d="m-8-5 10 5 10-1-8-8Z"
        fill={colour[glass]}
        opacity={bright ? 0.85 : 0.45}
      />
      {bright && (
        <path
          d="m-17-9-5-3m18-4-2-6m17 6 4-5"
          fill="none"
          stroke={colour[glass]}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}
type Tool = 'home' | 'left' | 'right' | 'shine' | 'gallery' | 'replay';
function Icon({ kind }: { kind: Tool }) {
  return (
    <svg
      viewBox="0 0 42 36"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === 'home' && (
        <>
          <path
            d="m3 8 11-5 12 5 12-5v22l-12 5-12-5-11 5Z"
            fill="#eed8ac"
            stroke="#594a36"
            strokeWidth="2"
          />
          <path d="M14 4v20m12-15v20" stroke="#b48b60" strokeWidth="1.6" />
          <path
            d="m7 19 5-6 8 3 11-5"
            stroke="#497b61"
            strokeDasharray="3 3"
            strokeWidth="2"
          />
        </>
      )}
      {(kind === 'left' || kind === 'right') && (
        <g
          transform={
            kind === 'right' ? 'translate(42 0) scale(-1 1)' : undefined
          }
        >
          <path d="M34 22Q27 3 10 12m0-6-2 8 9 2" />
          <path d="m11 27 21-8" stroke="#bbe2df" strokeWidth="3.5" />
        </g>
      )}
      {kind === 'shine' && (
        <>
          <path
            d="M10 31h20l-2-20H12Z"
            fill="#f2c774"
            stroke="#765536"
            strokeWidth="2"
          />
          <path d="M14 10q0-9 6-9t6 9m-17 1h22m-21 20h20" stroke="#725336" />
          <path d="M19 26q-4-2 2-9 4 6 2 8Z" fill="#fff3b7" stroke="none" />
        </>
      )}
      {kind === 'gallery' && (
        <>
          <path
            d="M4 29V15q1-8 8-9 8 1 8 9v14Zm19 0V15q1-8 8-9 8 1 8 9v14Z"
            fill="#a8d5c6"
            stroke="#6b5b40"
            strokeWidth="1.9"
          />
          <path d="m8 17 4 2 4-2m11 5 8-8" stroke="#4d756f" />
        </>
      )}
      {kind === 'replay' && (
        <path d="M33 13C24 0 8 5 9 19s18 17 24 5m0-19v9H23" />
      )}
    </svg>
  );
}
function Press({
  press,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  press: (from: HTMLButtonElement | null) => void;
}) {
  const contact = useRef<number | null>(null);
  return (
    <button
      type="button"
      {...props}
      onTouchStart={(e) => {
        contact.current =
          e.touches.length === 1 ? (e.touches[0]?.identifier ?? null) : null;
      }}
      onTouchCancel={() => {
        contact.current = null;
      }}
      onTouchEnd={(e) => {
        const t = Array.from(e.changedTouches).find(
          (p) => p.identifier === contact.current,
        );
        contact.current = null;
        e.preventDefault();
        if (
          t &&
          !e.touches.length &&
          e.currentTarget.contains(
            document.elementFromPoint(t.clientX, t.clientY),
          )
        )
          press(null);
      }}
      onClick={(e) => press(e.detail === 0 ? e.currentTarget : null)}
    />
  );
}
export function LanternCavern({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(lightCavern, opening),
    copy = cavernCopy(locale),
    id = useId();
  const root = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    scene = useRef<HTMLButtonElement>(null);
  const drag = useRef<{
    id: number;
    mirror: Mirror;
    start: Point;
    initial: number;
    polar: number;
    near: boolean;
  } | null>(null);
  const { hit, rays } = trace(state.angles),
    status = phase(state, hit),
    last = rays.at(-1),
    count = pictures.filter((p) => state.earned[p]).length;
  const active = status !== 'ready' && status !== 'gallery',
    galleryOpen = status === 'gallery';
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [galleryOpen]);
  useLayoutEffect(() => {
    if (status === 'ready')
      root.current
        ?.querySelector<HTMLButtonElement>('[data-cavern-action="gallery"]')
        ?.focus();
  }, [status]);
  function rotate(step: -1 | 1) {
    const angle = turnOne(state.angles, state.selected, step);
    if (active && angle !== state.angles[state.selected])
      act({
        type: 'angle',
        mirror: state.selected,
        angle,
      });
  }
  function point(e: PointerEvent<HTMLButtonElement>): Point {
    const b = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - b.left) * 600) / b.width,
      y: ((e.clientY - b.top) * 400) / b.height,
    };
  }
  function start(e: PointerEvent<HTMLButtonElement>) {
    if (!active || !e.isPrimary || e.button !== 0) return;
    const at = point(e);
    const nearest = mirrors
      .map((m) => ({
        m,
        r: Math.hypot(at.x - pivots[m].x, at.y - pivots[m].y),
      }))
      .sort((a, b) => a.r - b.r)[0];
    if (!nearest || nearest.r > 83) return;
    const m = nearest.m,
      p = pivots[m];
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      mirror: m,
      start: at,
      initial: state.angles[m],
      polar: (Math.atan2(at.y - p.y, at.x - p.x) * 180) / Math.PI,
      near: nearest.r < 23,
    };
    act({ type: 'select', mirror: m });
  }
  function turn(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!active || !d || d.id !== e.pointerId) return;
    const at = point(e),
      p = pivots[d.mirror];
    const delta = d.near
      ? (at.x - d.start.x) * 0.46
      : (((Math.atan2(at.y - p.y, at.x - p.x) * 180) / Math.PI -
          d.polar +
          540) %
          360) -
        180;
    const angle = snap(d.mirror, d.initial + delta);
    if (angle !== state.angles[d.mirror])
      act({ type: 'angle', mirror: d.mirror, angle });
  }
  function cancel() {
    const d = drag.current;
    drag.current = null;
    if (d) act({ type: 'angle', mirror: d.mirror, angle: d.initial });
  }
  function keys(e: KeyboardEvent<HTMLButtonElement>) {
    if (
      !active ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
    )
      return;
    e.preventDefault();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      rotate(e.key === 'ArrowLeft' ? -1 : 1);
    else act({ type: 'select', mirror: state.selected === 0 ? 1 : 0 });
  }
  const note = galleryOpen
    ? copy.show
    : status === 'ready'
      ? copy.ready
      : status === 'mounted'
        ? copy.mounted
        : status === 'miss'
          ? copy.miss
          : status === 'aligned'
            ? copy.aligned
            : copy.aim;
  return (
    <section
      ref={root}
      className="lantern-cavern"
      data-lantern-cavern=""
      data-cavern-phase={status}
      data-cavern-count={count}
      data-cavern-hit={hit}
      data-cavern-selected={state.selected}
      data-cavern-glass={state.glass}
      aria-labelledby={id}
      lang={locale}
    >
      <header className="cavern-head">
        <h2 ref={heading} id={id} tabIndex={-1}>
          {galleryOpen ? copy.ending : copy.title}
        </h2>
        <button
          type="button"
          className="cavern-home"
          data-cavern-action="home"
          aria-label={copy.home}
          onClick={onHome}
        >
          <Icon kind="home" />
          <span>{copy.home}</span>
        </button>
      </header>
      <div className="cavern-picture">
        <img
          data-cavern-art=""
          src={galleryOpen ? show : cave}
          alt={galleryOpen ? copy.show : ''}
          draggable={false}
        />
        <svg
          data-cavern-track=""
          className="cavern-overlay"
          viewBox="0 0 600 400"
          aria-hidden="true"
        >
          {!galleryOpen && (
            <>
              {hit === 'rock' && last && (
                <Rock
                  at={last.to}
                  glass={state.glass}
                  bright={status === 'miss'}
                />
              )}
              <Beam rays={rays} glass={state.glass} />
              <Lantern glass={state.glass} />
              {mirrors.map((m) => (
                <Silver
                  key={m}
                  mirror={m}
                  angle={state.angles[m]}
                  selected={active && state.selected === m}
                />
              ))}
            </>
          )}
          {pictures.map((p) => (
            <Panel
              key={p}
              picture={p}
              glass={state.earned[p]}
              preview={
                !galleryOpen && hit === p && !state.earned[p]
                  ? state.glass
                  : null
              }
              center={galleryOpen ? display[p] : windows[p]}
              large={galleryOpen}
            />
          ))}
        </svg>
        {active && (
          <button
            type="button"
            className="cavern-scene"
            data-cavern-scene=""
            ref={scene}
            aria-label={copy.scene}
            onKeyDown={keys}
            onPointerDown={start}
            onPointerMove={turn}
            onPointerUp={(e) => {
              if (drag.current?.id === e.pointerId) {
                turn(e);
                drag.current = null;
              }
            }}
            onPointerCancel={cancel}
            onLostPointerCapture={cancel}
            onClick={(e) => {
              if (e.detail === 0) act({ type: 'shine' });
            }}
          />
        )}
      </div>
      {active && (
        <div className="cavern-tools">
          <div className="cavern-adjust">
            <div
              className="cavern-select"
              role="group"
              aria-label={copy.mirrors}
            >
              {mirrors.map((m) => (
                <Press
                  key={m}
                  data-cavern-select={m}
                  aria-label={m === 0 ? copy.first : copy.second}
                  aria-pressed={state.selected === m}
                  press={(from) => {
                    act({ type: 'select', mirror: m });
                    if (from) scene.current?.focus();
                  }}
                >
                  <svg viewBox="0 0 38 29" aria-hidden="true">
                    <path
                      d="m9 24 7-11h7l5 11Z"
                      fill="#b4946b"
                      stroke="#725c42"
                      strokeWidth="1.6"
                    />
                    <path d="m5 17 27-9" stroke="#cff3e8" strokeWidth="4" />
                    <g transform="translate(20 16)">
                      <Badge mirror={m} />
                    </g>
                  </svg>
                </Press>
              ))}
            </div>
            <div className="cavern-spin">
              {(['left', 'right'] as const).map((key) => (
                <Press
                  key={key}
                  data-cavern-action={key}
                  aria-label={copy[key]}
                  aria-disabled={
                    turnOne(
                      state.angles,
                      state.selected,
                      key === 'left' ? -1 : 1,
                    ) === state.angles[state.selected]
                  }
                  data-cavern-cue={
                    key === 'left' &&
                    count === 0 &&
                    state.selected === 0 &&
                    state.angles[0] === opening.angles[0] &&
                    state.angles[1] === opening.angles[1]
                  }
                  press={() => rotate(key === 'left' ? -1 : 1)}
                >
                  <Icon kind={key} />
                </Press>
              ))}
            </div>
          </div>
          <div
            className="cavern-glasses"
            role="group"
            aria-label={copy.glasses}
          >
            {glasses.map((glass) => (
              <Press
                key={glass}
                data-cavern-ink={glass}
                aria-pressed={glass === state.glass}
                aria-label={copy[glass]}
                press={() => act({ type: 'glass', glass })}
              >
                <svg viewBox="0 0 34 29" aria-hidden="true">
                  <path
                    d="m4 8 9-5 16 3 2 13-9 7-18-6Z"
                    fill={colour[glass]}
                    stroke={inks[glass]}
                    strokeWidth="2"
                  />
                  <g transform="translate(17 14)">
                    <Symbol glass={glass} />
                  </g>
                </svg>
              </Press>
            ))}
          </div>
        </div>
      )}
      <div className="cavern-foot">
        <p role="status" aria-atomic="true">
          {note}
          {!galleryOpen && (
            <span className="cavern-spoken">
              {' '}
              {state.selected === 0 ? copy.first : copy.second},{' '}
              {state.angles[state.selected]}°. {hit !== 'rock' ? copy[hit] : ''}
            </span>
          )}
        </p>
        <div className="cavern-actions">
          {active && (
            <Press
              data-cavern-action="shine"
              data-cavern-cue={status === 'aligned'}
              press={() => act({ type: 'shine' })}
            >
              <Icon kind="shine" />
              {copy.shine}
            </Press>
          )}
          {status === 'ready' && (
            <Press
              data-cavern-action="gallery"
              data-cavern-cue="true"
              press={() => act({ type: 'gallery' })}
            >
              <Icon kind="gallery" />
              {copy.gallery}
            </Press>
          )}
          {galleryOpen && (
            <Press
              data-cavern-action="replay"
              press={() => act({ type: 'replay' })}
            >
              <Icon kind="replay" />
              {copy.replay}
            </Press>
          )}
        </div>
      </div>
    </section>
  );
}
