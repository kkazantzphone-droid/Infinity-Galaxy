import { pigment, relief, type P, type Sheet, type Species } from './field';
import { leaves } from './materials';
export function Ink({ sheet }: { sheet: Sheet }) {
  const traces = new Map<
    string,
    { color: string; alpha: number; width: number; d: string[] }
  >();
  const ridges = relief[sheet.leaf];
  sheet.marks.forEach((m, i) => {
    if (m.plum + m.teal < 0.035) return;
    // Group adjacent grains by pigment and pressure; repeated passes build a deeper mark.
    const blend = {
      plum: Math.round(m.plum * 8) / 8,
      teal: Math.round(m.teal * 8) / 8,
    };
    const color = pigment(blend);
    if (color === 'none') return;
    const alpha = Math.min(1, Math.ceil((m.plum + m.teal) * 5) / 5);
    const r = ridges[i];
    if (!r) return;
    const key = color + '-' + alpha + (r.margin ? '-edge' : '-vein');
    const entry = traces.get(key) ?? {
      color,
      alpha: r.margin ? alpha * 0.74 : alpha,
      width: r.margin ? 2.1 : 2.8,
      d: [],
    };
    traces.set(key, entry);
    entry.d.push(
      'M' +
        r.a.x.toFixed(1) +
        ' ' +
        r.a.y.toFixed(1) +
        'L' +
        r.b.x.toFixed(1) +
        ' ' +
        r.b.y.toFixed(1),
    );
  });
  return (
    <g data-leaf-ink={sheet.leaf}>
      {Array.from(traces, ([key, t]) => (
        <path
          key={key}
          data-leaf-pigment={t.color}
          data-leaf-relief={t.width === 2.1 ? 'margin' : 'vein'}
          d={t.d.join(' ')}
          stroke={t.color}
          opacity={t.alpha}
          strokeWidth={t.width}
          strokeLinecap="round"
          fill="none"
        />
      ))}
    </g>
  );
}
export function FlatWax({ sheet }: { sheet: Sheet }) {
  return (
    <g data-leaf-wax-tracks="" pointerEvents="none">
      {sheet.flats.map((line, i) => (
        <path
          key={i}
          d={line.d}
          stroke={line.wax === 'plum' ? '#96416d' : '#147979'}
          strokeWidth={line.side ? 27 : 4}
          opacity={line.side ? 0.029 : 0.09}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ))}
    </g>
  );
}
export function Leaf({
  leaf,
  centre,
  width = 200,
}: {
  leaf: Species;
  centre: P;
  width?: number;
}) {
  const height = width * 0.85;
  return (
    <image
      href={leaves[leaf]}
      x={centre.x - width / 2}
      y={centre.y - height / 2}
      width={width}
      height={height}
      preserveAspectRatio="none"
      pointerEvents="none"
    />
  );
}
export function BookPage({
  sheet,
  index,
  large,
}: {
  sheet: Sheet;
  index: number;
  large: boolean;
}) {
  const x = large ? 301 : index === 0 ? 153 : 443,
    y = 205;
  const scale = large ? 1.54 : 0.97;
  const offsetX = large ? 0 : (sheet.centre.x - 285) * 0.22,
    offsetY = (sheet.centre.y - 216) * 0.15;
  const clip = 'iris-print-' + sheet.leaf;
  return (
    <g data-leaf-page={sheet.leaf} transform={'translate(' + x + ' ' + y + ')'}>
      {large && (
        <rect
          x="-198"
          y="-158"
          width="396"
          height="312"
          rx="14"
          fill="#fae8c1"
          stroke="#ad8054"
          strokeWidth="2.2"
        />
      )}
      <defs>
        <clipPath id={clip}>
          <rect
            x={large ? -188 : -105}
            y={large ? -145 : -115}
            width={large ? 376 : 210}
            height={large ? 279 : 218}
            rx="10"
          />
        </clipPath>
      </defs>
      <g clipPath={'url(#' + clip + ')'}>
        <g
          transform={
            'translate(' +
            offsetX +
            ' ' +
            offsetY +
            ') scale(' +
            scale +
            ') translate(-100 -85)'
          }
        >
          <g
            transform={
              'translate(' +
              (100 - sheet.centre.x) +
              ' ' +
              (85 - sheet.centre.y) +
              ')'
            }
          >
            <FlatWax sheet={sheet} />
          </g>
          <Ink sheet={sheet} />
        </g>
      </g>
      <g transform={'translate(0 ' + (large ? 126 : 101) + ')'}>
        <image
          href={leaves[sheet.leaf]}
          x="-18"
          y="-13"
          width="34"
          height="28"
        />
        <path d="M-26 16h52" stroke="#a78253" fill="none" />
      </g>
      <rect
        x={large ? -197 : -109}
        y={large ? -158 : -126}
        width={large ? 394 : 218}
        height={large ? 311 : 260}
        rx="8"
        fill="transparent"
      />
    </g>
  );
}
