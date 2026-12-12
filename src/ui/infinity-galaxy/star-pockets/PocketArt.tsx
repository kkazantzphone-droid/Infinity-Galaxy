import { useId } from 'react';
import {
  gap,
  line,
  seam,
  snag,
  teeth,
  tray,
  display,
  position,
  type Bag,
  type P,
  type Page,
  type Treasure,
  type Toy,
} from './seam';
import { patches, toys } from './paint';

const coord = (a: P) => a.x.toFixed(2) + ',' + a.y.toFixed(2);
const points = Array.from({ length: 73 }, (_, i) => i / 72);
function edge(page: Page, slider: number, side: number) {
  return points.map((t) => coord(line(page, t, side * gap(slider, t))));
}

function Teeth({
  page,
  slider,
  side,
}: {
  page: Page;
  slider: number;
  side: -1 | 1;
}) {
  return (
    <g
      data-pocket-row={side}
      fill={side === 1 ? '#e7b35c' : '#f8ce75'}
      stroke="#674628"
      strokeWidth="1.25"
    >
      {Array.from({ length: teeth }, (_, i) => {
        const t = (i + (side === 1 ? 0.75 : 0.25)) / teeth;
        const h = gap(slider, t),
          a = line(page, t, side * (3 + h)),
          angle = seam(page, t).angle;
        return (
          <g
            key={i}
            transform={
              'translate(' +
              coord(a) +
              ') rotate(' +
              angle +
              ') scale(1 ' +
              side +
              ')'
            }
          >
            <path d="M-5 5 L-5 1 -2 0 -2 -3 Q1 -6 3 -3 L3 0 5 1 5 5Z" />
            <path d="M-3 2L-1 1 0 -2" fill="none" stroke="#ffe8a6" />
          </g>
        );
      })}
    </g>
  );
}
function Pocket({
  page,
  slider,
  item,
  tucked,
  active,
  showFold,
}: {
  page: Page;
  slider: number;
  item: Treasure | null;
  tucked: Bag['tucked'];
  active: boolean;
  showFold: boolean;
}) {
  const key = useId(),
    top = edge(page, slider, -1),
    bottom = edge(page, slider, 1),
    mouth = 'M' + top.join(' L') + ' L' + bottom.reverse().join(' L') + 'Z';
  const ring = seam(page, slider),
    f = snag(page),
    fold = line(
      page,
      f,
      tucked === 'up' ? -48 : tucked === 'down' ? 46 : gap(slider, f) * 0.32,
    );
  const center = item ? line(page, item.at, item.inset) : null;
  return (
    <g data-pocket-patch={page}>
      <image
        href={patches[page]}
        x="48"
        y="46"
        width="504"
        height="242"
        preserveAspectRatio="none"
      />
      <defs>
        <clipPath id={key}>
          <path d={mouth} />
        </clipPath>
      </defs>
      <path
        data-pocket-mouth=""
        d={mouth}
        fill={page === 0 ? '#372c42' : '#43283b'}
        stroke="#27323a"
        strokeWidth="3.3"
      />
      {center && item && (
        <image
          data-pocket-stored={item.toy}
          data-at={item.at}
          data-inset={item.inset}
          href={toys[item.toy]}
          x={center.x - 22}
          y={center.y - 22}
          width="44"
          height="44"
          clipPath={'url(#' + key + ')'}
          pointerEvents="none"
        />
      )}
      {([-1, 1] as const).map((side) => (
        <g key={side} pointerEvents="none">
          <path
            d={
              'M' +
              points
                .map((t) => coord(line(page, t, side * (gap(slider, t) + 6))))
                .join(' L')
            }
            fill="none"
            stroke="#554435"
            strokeWidth="8"
          />
          <Teeth page={page} slider={slider} side={side} />
        </g>
      ))}
      {showFold && (
        <g
          data-pocket-fold={tucked ?? 'loose'}
          transform={
            'translate(' + coord(fold) + ') rotate(' + seam(page, f).angle + ')'
          }
        >
          <ellipse
            className="leni-fold-hit"
            rx="43"
            ry="43"
            fill="transparent"
          />
          <path
            d={
              tucked
                ? 'M-14 3 Q-8 -8 16 -1 Q10 7 -14 3Z'
                : 'M-20 1 Q-10 -25 2 -12 L21 10 Q5 19 -20 1Z'
            }
            fill="#d0a6b0"
            stroke="#795069"
            strokeWidth="2.5"
          />
          <path
            d={tucked ? 'M-8 1Q0 -2 10 0' : 'M-14 0Q-2 -10 8 6'}
            fill="none"
            stroke="#ffe1ca"
            strokeWidth="2.5"
          />
        </g>
      )}
      <g
        data-pocket-slider=""
        data-at={slider}
        transform={'translate(' + coord(ring) + ') rotate(' + ring.angle + ')'}
      >
        <path
          d="M-10 -9 Q0 -15 12 -10 L9 6 1 12 -9 7Z"
          fill="#d4a147"
          stroke="#56392d"
          strokeWidth="2.7"
        />
        <path
          d="M2 3l2 10"
          stroke="#513830"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <ellipse
          cx="5"
          cy="21"
          rx="11"
          ry="13"
          fill="none"
          stroke="#513830"
          strokeWidth="8"
        />
        <ellipse
          cx="5"
          cy="20"
          rx="11"
          ry="13"
          fill="none"
          stroke="#eac16e"
          strokeWidth="5.5"
        />
        {active && (
          <rect
            className="leni-ring-hit"
            x="-34"
            y="-20"
            width="82"
            height="80"
            rx="16"
            fill="transparent"
          />
        )}
      </g>
    </g>
  );
}
export function PocketArt({
  s,
  floating,
}: {
  s: Bag;
  floating: { toy: Toy; p: P } | null;
}) {
  const overview = s.phase === 'lookout' && s.view === null,
    page = display(s),
    saved = s.phase === 'lookout' ? s.kept[page] : null;
  if (overview)
    return (
      <>
        {s.kept.map((v, i) => (
          <g
            key={v.page}
            data-pocket-case={v.page}
            transform={'translate(' + (i === 0 ? 2 : 300) + ' 154) scale(.5)'}
          >
            <rect
              x="34"
              y="40"
              width="534"
              height="262"
              rx="30"
              fill="transparent"
            />
            <Pocket
              page={v.page}
              slider={s.open[v.page]}
              item={v}
              tucked={v.tucked}
              active={false}
              showFold={false}
            />
          </g>
        ))}
      </>
    );
  const spot = line(page, s.spot),
    shift = s.phase === 'lookout' ? 54 : 0,
    full = s.phase === 'pack';
  return (
    <>
      <g transform={'translate(0 ' + shift + ')'}>
        <Pocket
          page={page}
          slider={position(s)}
          item={saved ?? s.item}
          tucked={saved?.tucked ?? s.tucked}
          active={!full}
          showFold={s.phase === 'zip'}
        />
        {full && (
          <g
            pointerEvents="none"
            fill="none"
            stroke="#ffe49c"
            strokeWidth="2.8"
            strokeDasharray="3 5"
          >
            <ellipse cx={spot.x} cy={spot.y} rx="17" ry="13" />
            <path
              d={
                'M' +
                (s.chosen === 'star' ? 218 : 382) +
                ' 283 Q300 267 ' +
                (spot.x + 6) +
                ' ' +
                (spot.y + 21)
              }
            />
          </g>
        )}
        {full && (
          <path
            data-pocket-target=""
            d={
              'M' +
              edge(page, 0, -1).join(' L') +
              ' L' +
              edge(page, 0, 1).reverse().join(' L') +
              'Z'
            }
            fill="transparent"
          />
        )}
      </g>
      {full &&
        (['star', 'moon'] as const)
          .filter((toy) => !s.kept.some((v) => v.toy === toy))
          .map((toy) => {
            const p = tray(toy);
            return (
              <g key={toy} data-pocket-toy={toy}>
                <ellipse
                  className="leni-toy-hit"
                  cx={p.x}
                  cy={p.y}
                  rx="47"
                  ry="39"
                  fill="transparent"
                />
                <ellipse
                  cx={p.x}
                  cy={p.y}
                  rx="45"
                  ry="33"
                  fill={s.chosen === toy ? '#584855' : '#786047'}
                  fillOpacity=".91"
                  stroke={s.chosen === toy ? '#ffe9a8' : '#d99d55'}
                  strokeWidth="3"
                />
                {floating?.toy !== toy && (
                  <image
                    href={toys[toy]}
                    x={p.x - 30}
                    y={p.y - 27}
                    width="60"
                    height="54"
                  />
                )}
              </g>
            );
          })}
      {floating && (
        <image
          pointerEvents="none"
          href={toys[floating.toy]}
          x={floating.p.x - 30}
          y={floating.p.y - 27}
          width="60"
          height="54"
        />
      )}
    </>
  );
}
