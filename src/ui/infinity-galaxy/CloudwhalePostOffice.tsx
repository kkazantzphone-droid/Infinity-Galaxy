import { useState } from 'react';
import {
  POSTAL_ORDERS,
  canFitStamp,
  liftStamp,
  openPostbag,
  placeStamp,
  postLetter,
  remainingPostage,
} from '../../domain/infinity-galaxy/cloudwhale-post';
import { cloudwhalePostCopy } from '../../presentation/localisation/cloudwhale-post-copy';
import type { PrototypeLocale } from '../../presentation/localisation/locales';
import art from './art/cloudwhale-post.webp';
import letterDesk from './art/cloudwhale-letter-desk.webp';
import './cloudwhale-post.css';

function StampCells({
  size,
  blank = false,
}: {
  readonly size: number;
  readonly blank?: boolean;
}) {
  return (
    <span
      className="cw-cells"
      data-empty={blank || undefined}
      aria-hidden="true"
    >
      {Array.from({ length: size }, (_, i) => (
        <i key={i}>{blank ? '' : '✦'}</i>
      ))}
    </span>
  );
}

export function CloudwhalePostOffice({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [bag, setBag] = useState(openPostbag);
  const words = cloudwhalePostCopy(locale);
  const order = POSTAL_ORDERS[bag.delivered];
  const remaining = remainingPostage(bag);
  const filled = order ? order.width - remaining : 0;
  const sealed = bag.chosen.length === 2;
  const clue = sealed
    ? words.sealed
    : bag.tried !== null
      ? words.retry
      : bag.chosen.length
        ? words.next
        : words.first;
  const guide =
    order && (bag.delivered === 0 || bag.tried !== null)
      ? [...order.stamps]
          .sort((a, b) => a - b)
          .find((stamp) => canFitStamp(bag, stamp))
      : undefined;

  return (
    <section className="cloudwhale-post" data-cloudwhale-board lang={locale}>
      <header className="cw-header">
        <h2>{words.title}</h2>
        <button
          type="button"
          className="cw-home"
          data-cloudwhale-home
          onClick={onHome}
          aria-label={words.home}
          title={words.home}
        >
          <span aria-hidden="true">🗺️</span>
        </button>
      </header>
      {order ? (
        <div className="cw-desk">
          <div className="cw-postcard">
            <img
              className="cw-painting"
              src={letterDesk}
              alt=""
              draggable={false}
            />
            <div className="cw-route" aria-hidden="true">
              {POSTAL_ORDERS.map((_, i) => (
                <span
                  key={i}
                  data-delivered={i < bag.delivered || undefined}
                  data-current={i === bag.delivered || undefined}
                >
                  {i < bag.delivered ? '✓' : '✉'}
                </span>
              ))}
            </div>
          </div>
          <div className="cw-letter">
            <div className="cw-address">
              <span
                className="cw-portrait"
                data-recipient={bag.delivered}
                role="img"
                aria-label={words.recipients[bag.delivered]}
                style={{ backgroundImage: `url("${art}")` }}
              />
              <h3>{words.letters[bag.delivered]}</h3>
            </div>
            <div
              className="cw-strip"
              role="img"
              aria-label={words.strip(filled, order.width)}
            >
              {bag.chosen.map((stamp, i) => (
                <span className="cw-applied" data-ink={i} key={stamp}>
                  <StampCells size={stamp} />
                </span>
              ))}
              <StampCells size={remaining} blank />
            </div>
            <div className="cw-pieces" aria-label={words.first} role="group">
              {order.stamps.map((stamp) => (
                <button
                  className="cw-stamp"
                  type="button"
                  key={stamp}
                  data-cloudwhale-stamp={stamp}
                  data-guided={guide === stamp || undefined}
                  disabled={sealed || bag.chosen.includes(stamp)}
                  aria-label={words.piece(stamp)}
                  onClick={() =>
                    setBag((previous) => placeStamp(previous, stamp))
                  }
                >
                  <StampCells size={stamp} />
                </button>
              ))}
            </div>
            <p
              className="cw-hint"
              role="status"
              data-cloudwhale-feedback={
                bag.tried !== null ? 'retry' : undefined
              }
            >
              {bag.tried !== null && (
                <span className="cw-compare" aria-hidden="true">
                  <StampCells size={remaining} blank />
                  <StampCells size={bag.tried} />
                </span>
              )}
              {clue}
            </p>
            <div className="cw-actions">
              <button
                type="button"
                className="cw-undo"
                data-cloudwhale-undo
                disabled={!bag.chosen.length}
                aria-label={words.undo}
                title={words.undo}
                onClick={() => setBag(liftStamp)}
              >
                <span aria-hidden="true">↶</span>
              </button>
              {sealed && (
                <button
                  className="cw-send"
                  type="button"
                  data-cloudwhale-send
                  aria-label={words.send}
                  onClick={() => setBag(postLetter)}
                >
                  <span aria-hidden="true">✉ ➜</span> {words.send}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="cw-finale" data-cloudwhale-ending>
          <img src={art} alt="" draggable={false} />
          <p role="status">{words.end}</p>
          <button
            type="button"
            data-cloudwhale-replay
            onClick={() => setBag(openPostbag())}
          >
            <span aria-hidden="true">↻</span> {words.replay}
          </button>
        </div>
      )}
    </section>
  );
}
