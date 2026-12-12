import {
  centre,
  feet,
  finished,
  leading,
  loads,
  other,
  picturedCan,
  steps,
  stones,
  type Foot,
  type Point,
  type Walk,
} from './walk';
import raccoon from './kiki.webp';
import { cans, rocks, gardens } from './pictures';
const inks = ['#99581b', '#116981'];
function Arrow({ from, to }: { from: Point; to: Point }) {
  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  return (
    <g
      pointerEvents="none"
      data-tin-arrow=""
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform={`translate(${to.x} ${to.y}) rotate(${angle})`}>
        <path
          d="M-19 0H0L-6 -5M0 0l-6 5"
          fill="none"
          stroke="#573b25"
          strokeWidth="5.6"
        />
        <path
          d="M-19 0H0L-6 -5M0 0l-6 5"
          fill="none"
          stroke="#ffed84"
          strokeWidth="3.1"
        />
      </g>
    </g>
  );
}
function Walker({ s, play }: { s: Walk; play: boolean }) {
  const c = centre(s),
    weight = loads(s);
  const x = c.x,
    y = c.y - 29;
  const position = (f: Foot) => picturedCan(s, f);
  const order = [...feet].sort((a, b) => position(a).y - position(b).y);
  return (
    <g
      data-tin-walker=""
      data-tin-centre={c.x + ',' + c.y}
      data-tin-loads={weight.join(',')}
    >
      {order.map((f) => {
        const p = position(f),
          ground = s.feet[f],
          side = f === 0 ? -1 : 1,
          planted = s.raised?.foot !== f;
        const hipX = x + side * 4,
          toeY = p.y - 17,
          kneeX = (hipX + p.x) / 2 + side * (planted ? 1 : 5);
        const hand = { x: x + side * 16, y: y - 3 },
          eyelet = { x: p.x + side * 6, y: p.y - 9 };
        return (
          <g
            key={f}
            data-tin-foot={f}
            data-tin-ground={ground.x + ',' + ground.y}
            data-tin-at={p.x + ',' + p.y}
            data-tin-planted={planted}
          >
            {planted && (
              <ellipse
                cx={p.x}
                cy={p.y}
                rx={8.8 + weight[f] * 2.2}
                ry={2.2 + weight[f] * 1.3}
                fill={inks[f]}
                opacity={0.21 + weight[f] * 0.4}
              />
            )}
            <path
              d={`M${hipX} ${y - 1}Q${kneeX} ${(y + toeY) / 2 + 7} ${p.x} ${toeY}`}
              stroke="#493b30"
              strokeWidth="7.5"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d={`M${hipX} ${y - 1}Q${kneeX} ${(y + toeY) / 2 + 7} ${p.x} ${toeY}`}
              stroke="#a49680"
              strokeWidth="4.6"
              fill="none"
              strokeLinecap="round"
            />
            <image
              href={cans[f]}
              x={p.x - 8.5}
              y={p.y - 17.5}
              width="17"
              height="18"
              preserveAspectRatio="none"
            />
            <ellipse cx={p.x} cy={toeY} rx="5.2" ry="1.9" fill="#574b3e" />
            <path
              d={`M${hand.x} ${hand.y}Q${(hand.x + eyelet.x) / 2 + side * (planted ? 4 : 0)} ${(hand.y + eyelet.y) / 2 + (planted ? 5 : 0)} ${eyelet.x} ${eyelet.y}`}
              fill="none"
              stroke="#f4d28d"
              strokeWidth="2.1"
            />
            <path
              d={`M${hand.x} ${hand.y}Q${(hand.x + eyelet.x) / 2 + side * (planted ? 4 : 0)} ${(hand.y + eyelet.y) / 2 + (planted ? 5 : 0)} ${eyelet.x} ${eyelet.y}`}
              fill="none"
              stroke="#694926"
              strokeWidth=".8"
            />
          </g>
        );
      })}
      <image
        href={raccoon}
        x={x - 20}
        y={y - 41}
        width="40"
        height="42"
        data-tin-character=""
      />
      {play && (
        <>
          <rect
            x={x - 20}
            y={y - 41}
            width="40"
            height="39"
            rx="8"
            fill="transparent"
            data-tin-body-grip=""
          />
          {order.map((f) => {
            const p = position(f);
            return (
              <rect
                key={f}
                x={p.x - 20}
                y={p.y - 25}
                width="40"
                height="40"
                rx="4"
                fill="transparent"
                data-tin-can-grip={f}
              />
            );
          })}
        </>
      )}
    </g>
  );
}
export function WalkArt({
  s,
  play = false,
  compact = false,
}: {
  s: Walk;
  play?: boolean;
  compact?: boolean;
}) {
  const lead = leading(s),
    light = other(lead),
    stage = s.prints.length;
  const arrowFoot = s.raised ? null : loads(s)[lead] > 0.86 ? light : lead;
  return (
    <g
      data-tin-scene={s.place}
      data-tin-stage={stage}
      data-tin-route={s.prints
        .map((p) => p.foot + ':' + p.to.x + ',' + p.to.y)
        .join('|')}
    >
      <image
        href={gardens[s.place]}
        x="0"
        y="0"
        width="270"
        height={compact ? 118 : 172}
        preserveAspectRatio="xMidYMid slice"
      />
      <g transform={compact ? 'translate(0 -51)' : undefined}>
        <path
          d="M233 134V99m0 1q8-5 15 0t13-2l-1 13q-7 4-14 0t-13 0"
          fill="#f3c35c"
          stroke="#73562d"
          strokeWidth="1.8"
        />
        {[
          ...Array.from({ length: steps }, (_, idx) => stones(s.place, idx)),
          [
            { x: 31, y: 148 },
            { x: 62, y: 146 },
          ],
        ].flatMap((pair, step) =>
          pair.map((p, i) => (
            <g key={step + '-' + i}>
              <image
                href={rocks[i]}
                x={p.x - 11}
                y={p.y - 5}
                width="22"
                height="11"
              />
              {play && step === stage && s.raised && (
                <ellipse
                  cx={p.x}
                  cy={p.y - 0.5}
                  rx="12"
                  ry="5.8"
                  fill="none"
                  stroke="#fff5a8"
                  strokeWidth="1.8"
                />
              )}
            </g>
          )),
        )}
        {s.prints.map((p, i) => (
          <g
            key={i}
            data-tin-print={p.foot}
            data-tin-from={p.from.x + ',' + p.from.y}
            data-tin-to={p.to.x + ',' + p.to.y}
          >
            <path
              d={`M${p.from.x} ${p.from.y} Q${(p.from.x + p.to.x) / 2} ${Math.min(p.from.y, p.to.y) - 8 - (i % 2) * 2} ${p.to.x} ${p.to.y}`}
              stroke={inks[p.foot]}
              strokeWidth="1.7"
              fill="none"
              strokeDasharray="1.3 2.7"
              strokeLinecap="round"
            />
            <ellipse
              cx={p.to.x}
              cy={p.to.y}
              rx="6.8"
              ry="2.5"
              fill="none"
              stroke={inks[p.foot]}
              strokeWidth="1.6"
            />
          </g>
        ))}
        {play &&
          s.raised &&
          stones(s.place, stage).map((p, i) => (
            <rect
              key={i}
              x={p.x - 12}
              y={p.y - 7}
              width="24"
              height="14"
              rx="5"
              fill="transparent"
              data-tin-stone={i}
            />
          ))}
        {play && arrowFoot === lead && (
          <rect
            data-tin-lean-guide=""
            x={Math.min(centre(s).x, s.feet[lead].x) - 7}
            y={centre(s).y - 62}
            width={Math.abs(centre(s).x - s.feet[lead].x) + 16}
            height="21"
            fill="transparent"
          />
        )}
        <Walker s={s} play={play} />
        {play && !finished(s) && arrowFoot !== null && (
          <Arrow
            from={
              arrowFoot === lead
                ? { x: centre(s).x - 2, y: centre(s).y - 47 }
                : { x: s.feet[light].x, y: s.feet[light].y - 18 }
            }
            to={
              arrowFoot === lead
                ? { x: s.feet[lead].x + 3, y: centre(s).y - 47 }
                : { x: s.feet[light].x, y: s.feet[light].y - 39 }
            }
          />
        )}
        {play && s.raised && (
          <Arrow
            from={{ x: s.raised.at.x, y: s.raised.at.y - 11 }}
            to={{
              x: stones(s.place, stage)[0].x - 4,
              y: stones(s.place, stage)[0].y - 8,
            }}
          />
        )}
      </g>
    </g>
  );
}
