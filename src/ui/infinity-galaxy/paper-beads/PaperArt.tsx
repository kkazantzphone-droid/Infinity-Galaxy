import {
  wound,
  loose,
  span,
  stock,
  core,
  thickness,
  lengthAt,
  remaining,
  type Paper,
  type Panel,
} from './paper';
function Layers({ patches, rolled }: { patches: Panel[]; rolled: boolean }) {
  return (
    <>
      {patches.map((p, i) => (
        <g
          key={i}
          data-bead-patch={rolled ? 'wound' : 'loose'}
          data-from={p.start}
          data-to={p.end}
          data-layer={p.layer}
        >
          <path
            d={p.path}
            fill={p.fill}
            stroke={p.fill}
            strokeWidth=".29"
            strokeLinejoin="round"
          />
          <path d={p.edge} fill="#ffdf91" />
          {p.motif && <path d={p.motif} fill="#fff3d4" />}
        </g>
      ))}
    </>
  );
}
export function Roll({ p, id }: { p: Paper; id: string }) {
  const patches = wound(p);
  const radius = core + thickness * Math.ceil(p.turns);
  const clip = 'bead-cut-' + id,
    light = 'bead-light-' + id;
  return (
    <g
      data-bead-wrap={id}
      data-turns={p.turns}
      data-length={lengthAt(p.turns)}
      data-shape={p.shape}
      data-flip={p.flip}
      data-edge={p.edge}
      data-colour={p.colour}
    >
      <Layers patches={patches} rolled />
      {patches.length > 0 && (
        <g aria-hidden="true" pointerEvents="none">
          <defs>
            <clipPath id={clip}>
              {patches.map((piece, i) => (
                <path key={i} d={piece.path} />
              ))}
            </clipPath>
            <linearGradient
              id={light}
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="0"
              y1={-radius}
              y2={radius}
            >
              <stop stopColor="#522b36" stopOpacity=".43" />
              <stop offset=".18" stopColor="#ffe0ad" stopOpacity=".12" />
              <stop offset=".3" stopColor="#fff5db" stopOpacity=".38" />
              <stop offset=".48" stopColor="#fff1d2" stopOpacity=".03" />
              <stop offset=".67" stopColor="#693842" stopOpacity=".12" />
              <stop offset="1" stopColor="#43253a" stopOpacity=".48" />
            </linearGradient>
          </defs>
          <rect
            x="-63"
            y={-radius}
            width="126"
            height={radius * 2}
            fill={'url(#' + light + ')'}
            clipPath={'url(#' + clip + ')'}
          />
        </g>
      )}
    </g>
  );
}
export function Sheet({ p }: { p: Paper }) {
  const length = lengthAt(p.turns),
    end = remaining(p.turns) * 0.207,
    [a, b] = span(p, length),
    [d, e] = span(p, stock);
  return (
    <g data-bead-paper="" data-remaining={remaining(p.turns)}>
      <Layers patches={loose(p)} rolled={false} />
      {end > 0 && (
        <path
          d={
            'M' +
            a +
            ' 0L' +
            d +
            ' ' +
            end +
            'L' +
            e +
            ' ' +
            end +
            'L' +
            b +
            ' 0'
          }
          stroke="#443532"
          strokeWidth="1.25"
          fill="none"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}
export function Swatch({ p }: { p: Paper }) {
  const [l, r] = span(p, stock),
    ink = p.colour === 'berry' ? '#d34472' : '#338eb0';
  return (
    <svg viewBox="-67 -6 134 147" aria-hidden="true">
      <path
        d={'M-62 0H62L' + r + ' 132H' + l + 'Z'}
        fill={ink}
        stroke="#56392d"
        strokeWidth="5"
      />
      <path
        d={
          'M' + (p.edge ? 48 : -48) + ' 1L' + (p.edge ? r - 3 : l + 3) + ' 130'
        }
        stroke="#ffe0a2"
        strokeWidth="8"
      />
    </svg>
  );
}
export function Arrow() {
  return (
    <g
      data-bead-cue=""
      pointerEvents="none"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {['#49321f', '#fff2a1'].map((col, i) => (
        <path
          key={col}
          stroke={col}
          strokeWidth={i ? 4.5 : 9}
          d="M553 150Q554 177 532 190L524 193M526 181L522 195L538 194"
        />
      ))}
    </g>
  );
}
