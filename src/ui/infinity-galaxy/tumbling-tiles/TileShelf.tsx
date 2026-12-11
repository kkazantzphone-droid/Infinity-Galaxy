import {
  bridge,
  gate,
  motif,
  screenX,
  seeds,
  shelfY,
  width,
  type Frame,
  type Shelf,
  type Tumble,
} from './fall';
import daisy from './daisy.webp';
import star from './star.webp';
import leaf from './leaf.webp';
import poppy from './poppy.webp';
const faces = { daisy, star, leaf };
export function Face({ index }: { index: number }) {
  return <img src={faces[motif(index)]} alt="" draggable={false} />;
}
function Gate({ shelf, up }: { shelf: Shelf; up: boolean }) {
  return (
    <g
      transform={
        'translate(' +
        screenX(shelf, gate) +
        ' ' +
        shelfY +
        ') scale(' +
        (shelf === 'sun' ? 1 : -1) +
        ' 1)'
      }
      data-tiles-flag={up ? 'up' : 'down'}
    >
      <path
        d="M1 0v-48a21 21 0 0 1 42 0v48h-8v-47a13 13 0 0 0-26 0V0Z"
        fill="#b87250"
        stroke="#67464b"
        strokeWidth="2"
      />
      <path d="M4 -45v39m35-39v39" stroke="#eaa66c" strokeWidth="2" />
      <path
        d="M22-65v-49"
        stroke="#614657"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <g
        transform={
          up ? 'translate(22 -114)' : 'translate(22 -69) scale(.43 .5)'
        }
      >
        <path
          d="M0 0q13-5 25 0l11 1-9 10 5 9q-13-4-32-1Z"
          fill={shelf === 'sun' ? '#f7bf5e' : '#749ed2'}
          stroke="#67516a"
          strokeWidth="1.5"
        />
        {shelf === 'sun' ? (
          <circle cx="13" cy="8" r="4.3" fill="#fff3ba" />
        ) : (
          <path d="M13 3a5 5 0 1 0 4 9 6 6 0 0 1-4-9Z" fill="#fff0b0" />
        )}
      </g>
    </g>
  );
}
export function TileShelf({
  shelf,
  positions,
  frame,
  selected,
  guide,
  arranging,
  keepsake,
}: {
  shelf: Shelf;
  positions: number[];
  frame: Frame | undefined;
  selected: number;
  guide: boolean;
  arranging: boolean;
  keepsake?: Tumble;
}) {
  const cfg = seeds[shelf],
    dir = shelf === 'sun' ? 1 : -1;
  return (
    <g
      data-tiles-keepsake={keepsake ? shelf : undefined}
      data-positions={keepsake ? positions.join(',') : undefined}
    >
      <path
        d="M27 280q278 3 566 0v8q-270 4-566 0Z"
        fill="#b9764e"
        stroke="#85593d"
        strokeWidth="2"
      />
      <path
        d="M28 278q281 2 563 0"
        fill="none"
        stroke="#f8d49d"
        strokeWidth="3"
      />
      <Gate shelf={shelf} up={!!frame?.flag} />
      {arranging && (
        <g
          aria-hidden="true"
          transform={
            'translate(' +
            screenX(shelf, positions[0] ?? 76) +
            ' ' +
            (shelfY - (cfg.heights[0] ?? 48) - 10) +
            ') scale(' +
            dir +
            ' 1)'
          }
        >
          <path
            d="M-5-3q10-6 21 5m-8 0 9 2-1-8"
            fill="none"
            stroke="#fff1b9"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M-5-3q10-6 21 5m-8 0 9 2-1-8"
            fill="none"
            stroke="#385d69"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
      {keepsake && (
        <g data-tiles-track={shelf} data-hits={keepsake.hits.join(',')} />
      )}
      {arranging && guide && (
        <path
          data-tiles-chalk=""
          d={
            'M' +
            (screenX(shelf, bridge(shelf, positions, selected)) - 10) +
            ' ' +
            (shelfY - 4) +
            'v-9m4 10h13m3-1v-9'
          }
          stroke="#f7ffed"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {positions.map((u, i) => {
        const x = screenX(shelf, u),
          h = cfg.heights[i] ?? 50;
        const a = frame?.angles[i] ?? 0,
          deg = (a * 180) / Math.PI;
        const loose = cfg.loose.includes(i);
        return (
          <g key={i}>
            {arranging && loose && (
              <g
                data-tiles-cue={i === selected ? 'selected' : 'loose'}
                transform={'translate(' + x + ' ' + (shelfY - h - 13) + ')'}
              >
                <rect
                  x="-20"
                  y="-10"
                  width="40"
                  height="19"
                  rx="9"
                  fill="#174858"
                  stroke={i === selected ? '#fff1c1' : '#93ad9e'}
                  strokeWidth="2"
                />
                <path
                  d="M-12 0h24m-19-4-5 4 5 4m14-8 5 4-5 4"
                  stroke="#ffedb3"
                  strokeWidth="2.4"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}
            <g
              data-tiles-piece={i}
              data-distance={u}
              data-angle={a}
              data-height={h}
              data-selected={arranging && i === selected ? 'true' : undefined}
              transform={
                'translate(' +
                (x + (dir * width) / 2) +
                ' ' +
                shelfY +
                ') scale(' +
                dir +
                ' 1) rotate(' +
                deg +
                ')'
              }
            >
              {arranging && i === selected && (
                <rect
                  x={-width - 3}
                  y={-h - 3}
                  width={width + 6}
                  height={h + 5}
                  rx="4"
                  fill="#fff8d8"
                  stroke="#2b6f76"
                  strokeWidth="2"
                />
              )}
              <image
                x={-width}
                y={-h}
                width={width}
                height={h}
                href={faces[motif(i)]}
                preserveAspectRatio="none"
              />
            </g>
          </g>
        );
      })}
      {!keepsake && (
        <image
          href={poppy}
          x="2"
          y={shelfY - 47}
          width="56"
          height="46"
          transform={dir === 1 ? undefined : 'translate(620 0) scale(-1 1)'}
        />
      )}
    </g>
  );
}
