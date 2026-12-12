import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import {
  addLayer,
  canHang,
  newPicture,
  wrapAngle,
  type WindowPicture,
} from './filters';
import { lightPictureCopy } from './copy';
import { WindowScene } from './WindowScene';
import './windows.css';
const symbols = {
  home: 'M2 9l8-5 11 5 9-5v21l-9 5-11-5-8 5Zm8-5v20m11-15v20',
  left: 'M7 23a10 10 0 1 1 19-4M2 18l5 7 6-7',
  right: 'M25 23a10 10 0 1 0-19-4m24-1-5 7-6-7',
  keep: 'm5 10 11-8 11 8 M5 10h22v19H5Zm5 13 5-7 6 8',
  back: 'M6 22q3-15 20-12Q20 21 9 23Zm1-3 1 7 7-1',
  again: 'M5 18a11 11 0 1 1 5 8M4 8l1 10 9-3',
  bird: 'M3 23q6 0 10-7Q8 9 9 4q6 3 10 9 3-6 7-3l1 3 4 2-4 1q-2 12-15 10l-8 2Z',
  fish: 'M3 7l7 6Q22 1 30 16q-9 14-20 4l-7 5 2-9Zm20 7h1',
  patch: 'M4 23Q12 6 27 4Q25 23 6 26Zm4-1L22 9',
};
function Icon({ name }: { name: keyof typeof symbols }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32">
      <path
        d={symbols[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
export function SecretLightPictures({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = lightPictureCopy(locale),
    root = useRef<HTMLElement>(null);
  const [draft, setDraft] = useState<WindowPicture>(() => newPicture('bird'));
  const [kept, setKept] = useState<WindowPicture[]>([]),
    [index, select] = useState(0);
  const [angles, setAngles] = useState([0, 0]),
    [history, setHistory] = useState<WindowPicture[]>([]);
  const done = kept.length === 2,
    original = kept[index];
  const p =
    done && original
      ? { ...original, angle: angles[index] ?? original.angle }
      : draft;
  const glowing = canHang(p),
    patterned = p.layers.filter((n) => n > 0).length >= 2;
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLElement>(
        done ? '[data-light-picture]' : '[data-light-piece="0"]',
      )
      ?.focus({ preventScroll: true });
  }, [done, kept.length]);
  function rotate(a: number) {
    const angle = wrapAngle(a);
    if (done) setAngles((old) => old.map((n, i) => (i === index ? angle : n)));
    else setDraft((prev) => ({ ...prev, angle }));
  }
  function apply(i: number) {
    if (done) return;
    setHistory((old) => [...old.slice(-11), draft]);
    setDraft(addLayer(draft, i));
  }
  function peel() {
    const prev = history.at(-1);
    if (prev) {
      setDraft({ ...prev, angle: draft.angle });
      setHistory(history.slice(0, -1));
    }
  }
  function keep() {
    if (done || !canHang(draft)) return;
    const next = [...kept, draft];
    setKept(next);
    setHistory([]);
    if (next.length === 1) setDraft(newPicture('fish'));
    else {
      setAngles(next.map((x) => x.angle));
      select(1);
    }
  }
  function reset() {
    setKept([]);
    setHistory([]);
    setDraft(newPicture('bird'));
    select(0);
  }
  const button = (
    key: keyof typeof symbols,
    label: string,
    press: () => void,
    disabled = false,
  ) => (
    <StoryButton
      data-light-action={key}
      aria-label={label}
      title={label}
      press={press}
      disabled={disabled}
    >
      <Icon name={key} />
    </StoryButton>
  );
  return (
    <section
      ref={root}
      className="anouk"
      data-light-story=""
      data-light-stage={kept.length}
      data-light-angle={p.angle}
      data-light-layers={p.layers.join(',')}
      data-light-animal={p.animal}
      data-light-ready={glowing}
      lang={locale}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {button('home', c.home, onHome)}
      </header>
      <WindowScene
        p={p}
        labels={c}
        fixed={done}
        apply={apply}
        rotate={rotate}
      />
      <div className="anouk-tools">
        {done
          ? kept.map((k, i) => (
              <StoryButton
                key={k.animal}
                data-light-picture={i}
                press={() => select(i)}
                aria-pressed={i === index}
                aria-label={k.animal === 'bird' ? c.bird : c.fish}
              >
                <Icon name={k.animal} />
              </StoryButton>
            ))
          : [c.one, c.two, c.three].map((s, i) => (
              <StoryButton
                key={s}
                data-light-piece={i}
                press={() => apply(i)}
                aria-label={s + ' · ' + (p.layers[i] ?? 0)}
              >
                <Icon name="patch" />
                <span className="anouk-dots" aria-hidden="true">
                  {[0, 1, 2].map((n) => (
                    <i key={n} className={n < (p.layers[i] ?? 0) ? 'on' : ''} />
                  ))}
                </span>
              </StoryButton>
            ))}
        {button('left', c.left, () => rotate(p.angle - 15))}
        {button('right', c.right, () => rotate(p.angle + 15))}
        {done
          ? button('back', c.restore, () => rotate(original?.angle ?? 0))
          : button('back', c.back, peel, !history.length)}
        {done
          ? button('again', c.again, reset)
          : button('keep', c.keep, keep, !glowing)}
      </div>
      <p role="status">
        {done
          ? c.end
          : glowing
            ? c.ready
            : patterned
              ? c.turn
              : p.animal === 'bird'
                ? c.film
                : c.fins}
      </p>
    </section>
  );
}
