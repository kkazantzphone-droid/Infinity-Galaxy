import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { drift, holdingForce } from './line';
import { atBank, clamp, clue, loadOf, type Rig, type Trip } from './rig';
import { Wood } from './FerryScene';
import { FerryGrip } from './FerryGrip';
import { Landing } from './Landing';
import { ferryCopy } from './copy';
import landing from './landing.webp';
import './ferry.css';
const empty = { position: 0, wraps: 0, tail: 0 };
type Action = 'unwrap' | 'wrap' | 'ease' | 'grip' | 'flow' | 'reset' | 'dock';
const controls = [
  ['flow', '🌊'],
  ['wrap', '➰'],
  ['unwrap', '⊖'],
  ['grip', '✊'],
  ['ease', '🖐'],
  ['reset', '⏪'],
  ['dock', '⚓'],
] as const;
export function FlowerFerry({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const t = ferryCopy(locale),
    [trips, setTrips] = useState<Trip[]>([]),
    [rig, setRig] = useState<Rig>(empty),
    [note, setNote] = useState<'start' | 'away' | 'slip'>('start');
  const root = useRef<HTMLElement>(null),
    round = trips.length,
    load = loadOf(round),
    done = round === 2,
    trip = { ...rig, round },
    hint = clue(trip);
  useLayoutEffect(() => {
    const selector =
      round === 2 ? '[data-kept]' : round === 1 ? '[data-action=flow]' : 'h2';
    root.current
      ?.querySelector<HTMLElement>(selector)
      ?.focus({ preventScroll: true });
  }, [round]);
  function act(id: Action) {
    setNote('start');
    switch (id) {
      case 'unwrap':
      case 'wrap':
        setRig((g) => ({
          ...g,
          wraps: clamp(g.wraps + (id === 'wrap' ? 1 : -1), 0, 3),
        }));
        break;
      case 'grip':
      case 'ease':
        setRig((g) => ({ ...g, tail: id === 'grip' ? 1 : 0 }));
        break;
      case 'flow':
        setRig((g) => ({
          ...g,
          position: drift(g.position, load, g.wraps, g.tail),
        }));
        break;
      case 'reset':
        setRig(empty);
        break;
      case 'dock':
        if (!atBank(rig.position, round)) {
          setNote('away');
          return;
        }
        if (holdingForce(rig.wraps, rig.tail) < load) {
          setNote('slip');
          return;
        }
        setTrips([...trips, trip]);
        setRig(empty);
        break;
    }
  }
  const text = done
    ? t.end
    : note === 'start'
      ? t[
          (
            {
              boat: 'boatHint',
              wrap: 'wrapHint',
              tail: 'tailHint',
              dock: 'dockHint',
            } as const
          )[hint]
        ]
      : t[note];
  return (
    <section
      ref={root}
      className="sigrid"
      data-mooring-post=""
      data-stage={round}
      data-position={rig.position}
      data-wraps={rig.wraps}
      data-tail={rig.tail}
      data-load={load}
      lang={locale}
    >
      <svg className="sigrid-defs" width="0" height="0" aria-hidden="true">
        <Wood />
      </svg>
      <header>
        <img src={landing} alt="" />
        <h2 tabIndex={-1}>{t.title}</h2>
        <StoryButton aria-label={t.home} data-sigrid-home="" press={onHome}>
          🗺️
        </StoryButton>
      </header>
      {!done && (
        <>
          <FerryGrip
            trip={trip}
            label={t.start}
            update={setRig}
            release={() => setNote('start')}
            tap={(a) =>
              act(
                a === 'boat'
                  ? 'flow'
                  : a === 'tail'
                    ? rig.tail >= 0.98
                      ? 'ease'
                      : 'grip'
                    : a,
              )
            }
          />
          <div className="sigrid-tail">
            <span aria-hidden="true">🖐</span>
            <input
              aria-label={t.tail}
              type="range"
              min="0"
              max="1"
              step=".1"
              value={rig.tail}
              onChange={(e) => {
                const tail = Number(e.target.value);
                setRig((g) => ({ ...g, tail }));
                setNote('start');
              }}
            />
            <span aria-hidden="true">✊</span>
          </div>
          <div className="sigrid-tools">
            {controls.map(([id, pic]) => (
              <StoryButton
                key={id}
                aria-label={t[id]}
                title={t[id]}
                data-action={id}
                press={() => act(id)}
              >
                {pic}
              </StoryButton>
            ))}
          </div>
        </>
      )}
      <div className={done ? 'sigrid-landings' : 'sigrid-stow'}>
        {trips.map((tr) => (
          <Landing key={tr.round} trip={tr} ready={done} words={t} />
        ))}
      </div>
      <p role="status">{text}</p>
      {done && (
        <StoryButton
          data-sigrid-replay=""
          aria-label={t.again}
          press={() => {
            setTrips([]);
            setRig(empty);
            setNote('start');
          }}
        >
          ↻
        </StoryButton>
      )}
    </section>
  );
}
