import { dye, finishedRows, type Knit } from './stitches';
export function Fabric({
  work,
  x,
  y,
  width,
  height,
  turn = 0,
}: {
  work: Knit;
  x: number;
  y: number;
  width: number;
  height: number;
  turn?: number;
}) {
  const rows = finishedRows(work),
    dx = width / (rows.length + 0.12),
    r = height / 2;
  return (
    <g
      data-knit-fabric=""
      data-knit-yarns={rows.map((row) => row[0]?.yarn).join(',')}
      transform={'translate(' + x + ' ' + y + ')'}
    >
      {rows.map((row, i) => {
        const a = i * dx,
          b = (i + 1) * dx,
          colour = dye[row[0]?.yarn ?? 'pool'];
        return (
          <path
            key={i}
            d={`M${a} ${-r * 0.9}Q${a + dx * 0.55} ${-r * 1.12} ${b} ${-r * 0.88}Q${b + dx * 0.18} 0 ${b} ${r * 0.9}Q${a + dx * 0.5} ${r * 1.1} ${a} ${r * 0.9}Q${a - dx * 0.18} 0 ${a} ${-r * 0.9}`}
            fill={colour}
            stroke="#67472f"
            strokeWidth="1.3"
          />
        );
      })}
      {rows
        .flatMap((row, i) =>
          row.map((st) => ({
            st,
            i,
            theta: (st.peg * Math.PI) / 2 + 0.24 + turn,
          })),
        )
        .sort((a, b) => Math.cos(a.theta) - Math.cos(b.theta))
        .map(({ st, i, theta }) => {
          const cx = (i + 0.45) * dx,
            cy = Math.sin(theta) * r * 0.69,
            side = Math.cos(theta),
            h = (0.22 + Math.abs(side) * 0.23) * r;
          const path = `M${cx - dx * 0.43} ${cy - h}C${cx - dx * 0.08} ${cy - h * 1.25} ${cx + dx * 0.25} ${cy - h * 0.86} ${cx + dx * 0.43} ${cy}C${cx + dx * 0.22} ${cy + h * 0.98} ${cx - dx * 0.06} ${cy + h * 1.1} ${cx - dx * 0.39} ${cy + h}Q${cx - dx * 0.57} ${cy} ${cx - dx * 0.43} ${cy - h}`;
          return (
            <g
              key={st.id}
              data-knit-stitch={st.id}
              data-parent={st.parent ?? ''}
              data-yarn={st.yarn}
            >
              <path
                d={path}
                fill="none"
                stroke="#573c3a"
                strokeOpacity={0.65}
                strokeWidth={Math.max(3, r * 0.2)}
                strokeLinejoin="round"
              />
              <path
                d={path}
                fill="none"
                stroke={dye[st.yarn]}
                strokeWidth={Math.max(2, r * 0.14)}
              />
              <path
                d={path}
                fill="none"
                stroke="#ffe8be"
                strokeOpacity={side > 0 ? 0.68 : 0.33}
                strokeWidth={Math.max(0.7, r * 0.045)}
                strokeDasharray="2 3"
              />
            </g>
          );
        })}
    </g>
  );
}
