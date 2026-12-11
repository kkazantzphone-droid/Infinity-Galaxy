import {
  at,
  centres,
  edges,
  nodes,
  path,
  position,
  type Crumb,
  type Edge,
  type Garden,
  type Point,
  type Tool,
} from './trail';
export function Treat({ food }: { food: Crumb }) {
  return (
    <g data-crumb-shape={food}>
      {food === 'berry' ? (
        <>
          <path
            d="M-12-5Q-11-12-4-10L2-13q5 0 7 6 8 3 6 9-1 7-8 9l-12-2q-10-3-7-10Z"
            fill="#b84e63"
            stroke="#67313c"
            strokeWidth="2"
          />
          {[
            [-6, -4],
            [2, -7],
            [6, 0],
            [-4, 3],
            [2, 6],
          ].map(([x, y]) => (
            <ellipse
              key={x + ',' + y}
              cx={x}
              cy={y}
              rx="1.5"
              ry="1.1"
              fill="#ffe2c4"
            />
          ))}
        </>
      ) : (
        <>
          <path
            d="m-15 3 6-10 10-5 10 5 5 9-8 8-16 1z"
            fill="#f3bd63"
            stroke="#84542e"
            strokeWidth="2"
          />
          <path
            d="m-8 3 8-8m3 9 6-6m-11 9 6-6"
            stroke="#ac763c"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  );
}
export function HandTool({ kind }: { kind: Tool }) {
  return kind === 'mint' ? (
    <g data-crumb-tool-picture="mint">
      <path
        d="M0 0Q-1-26 30-28 32-7 0 0Z"
        fill="#80b86d"
        stroke="#315942"
        strokeWidth="2.6"
      />
      <path
        d="M-5 4 22-20m-10 11 1-10m4 6 7-1"
        fill="none"
        stroke="#3d714b"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  ) : (
    <g data-crumb-tool-picture="dew">
      <path
        d="M-8 2q-8-5-3-14 3-7 11-5 9-9 17-2 9 1 11 9 4 9-6 14-16 7-30-2Z"
        fill="#70bcc3"
        stroke="#34616c"
        strokeWidth="2.5"
      />
      <path
        d="M2-20q-8-8 1-17 8 10-1 17"
        fill="#c6f4f3"
        stroke="#487e89"
        strokeWidth="2"
      />
      <path
        d="m-3-8 4 1m5-4 3 1m3 7 4-2"
        stroke="#3d8995"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </g>
  );
}
function Scout({
  p,
  cargo,
}: {
  p: { x: number; y: number; angle: number };
  cargo: Crumb | null;
}) {
  return (
    <g
      transform={'translate(' + p.x + ' ' + p.y + ') rotate(' + p.angle + ')'}
      data-crumb-ant=""
      data-x={p.x}
      data-y={p.y}
      data-angle={p.angle}
    >
      <ellipse rx="15" ry="5" cy="5" fill="#67462f" opacity=".22" />
      {[-1, 1].map((n) => (
        <g
          key={n}
          transform={'scale(1 ' + n + ')'}
          fill="none"
          stroke="#462f25"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <path d="m-4 1-3 6-5 3m11-8 1 7-3 4m6-11 4 4 5 3" />
        </g>
      ))}
      <ellipse
        cx="-8"
        rx="8"
        ry="5.6"
        fill="#774331"
        stroke="#3e2d24"
        strokeWidth="1.4"
      />
      <ellipse
        cx="0"
        rx="4.8"
        ry="4"
        fill="#a96340"
        stroke="#583724"
        strokeWidth="1.2"
      />
      <circle
        cx="7.5"
        r="5.5"
        fill="#965a3b"
        stroke="#493124"
        strokeWidth="1.5"
      />
      <path
        d="m8-3 4-6 6-2m-5 10 5-3 4 1"
        stroke="#4d3428"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="10" cy="-2" r="1.4" fill="#fdf2d3" />
      {cargo && (
        <g data-crumb-cargo={cargo} transform="translate(15 -7) scale(.71)">
          <Treat food={cargo} />
        </g>
      )}
    </g>
  );
}
function Cue({ edge, kind }: { edge: Edge; kind: Tool }) {
  const a = at(edge, 0.13),
    b = at(edge, 0.73),
    angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  return (
    <g data-crumb-cue={kind} pointerEvents="none">
      <g transform={'translate(' + a.x + ' ' + a.y + ') rotate(' + angle + ')'}>
        {['#4d4836', '#ffdc7b'].map((stroke, i) => (
          <path
            key={stroke}
            d={'M0 0h' + Math.hypot(b.x - a.x, b.y - a.y) + 'm-8-7 9 7-9 7'}
            fill="none"
            stroke={stroke}
            strokeWidth={i ? 3.5 : 7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </g>
      <g transform={'translate(' + a.x + ' ' + a.y + ') scale(1.05)'}>
        <HandTool kind={kind} />
      </g>
    </g>
  );
}
export function TrailArt({
  s,
  selected,
  cue,
  tool,
  tip,
}: {
  s: Garden;
  selected: Edge;
  cue: { edge: Edge; kind: Tool } | null;
  tool: Tool;
  tip: Point | null;
}) {
  const t = s.trip,
    endpoint = t ? position(t) : { ...nodes.home, angle: 0 };
  return (
    <>
      {edges.map((edge) => {
        const a = at(edge, 0),
          b = at(edge, 1);
        return (
          <g key={edge} data-crumb-edge={edge}>
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="#8f704d"
              strokeWidth="16"
              strokeLinecap="round"
            />
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={s.picnic ? '#e1ba91' : '#dfbc89'}
              strokeWidth="12"
              strokeLinecap="round"
            />
            {!s.picnic &&
              centres.map((u, i) => {
                const p = at(edge, u),
                  v = s.scent[edge][i] ?? 0;
                return (
                  <circle
                    key={i}
                    data-crumb-scent={i}
                    data-strength={v}
                    cx={p.x}
                    cy={p.y}
                    r={1.35 + v * 2.35}
                    fill={v > 0.4 ? '#437c50' : '#a1855c'}
                    stroke={v > 0.4 ? '#d8e6ab' : 'none'}
                    strokeWidth=".95"
                  />
                );
              })}
          </g>
        );
      })}
      {s.picnic &&
        s.visits.map((v, i) => (
          <g
            key={v.food}
            data-crumb-record={v.food}
            data-edges={v.route.join(',')}
          >
            <path
              data-crumb-route=""
              d={path(v.route)}
              fill="none"
              stroke={v.food === 'berry' ? '#ad405c' : '#ac7928'}
              strokeWidth="4.6"
              strokeLinecap="round"
              strokeDasharray={i ? '2 10' : '6 6'}
              strokeDashoffset={i ? 4 : 0}
            />
          </g>
        ))}
      {(['gate', 'north', 'south', 'meeting'] as const).map((n) => (
        <circle
          key={n}
          cx={nodes[n].x}
          cy={nodes[n].y}
          r="5.1"
          fill="#f4d293"
          stroke="#997a54"
          strokeWidth="1.6"
        />
      ))}
      <g transform="translate(115 210)">
        <path
          d="M-36 11q5-24 20-30Q6-23 20 8l-1 4z"
          fill="#b18654"
          stroke="#7b5938"
          strokeWidth="2.7"
        />
        <path d="M-9 11Q-9-8 0-8q9 0 11 19z" fill="#5a4332" />
      </g>
      <g transform="translate(319 79)">
        <path
          d="m-12 8 3-15 13-4 11 11-4 9z"
          fill="#91958b"
          stroke="#555f56"
          strokeWidth="2.5"
        />
        <path d="m-7-2 6-5 8 4" fill="none" stroke="#cdd0bd" strokeWidth="2" />
      </g>
      <g transform="translate(321 338) rotate(12)">
        <path
          d="M-15 4q8-24 31-15-2 24-31 15"
          fill="#bf8d50"
          stroke="#8c643a"
          strokeWidth="2"
        />
        <path d="M-18 7 9-7" stroke="#805936" strokeWidth="2" />
      </g>
      {(['berry', 'oat'] as const).map((g) => {
        const taken =
          (s.visits.some((v) => v.food === g) && t?.replay !== g) ||
          t?.cargo === g;
        return (
          <g
            key={g}
            data-crumb-food={g}
            data-taken={taken}
            transform={'translate(' + nodes[g].x + ' ' + nodes[g].y + ')'}
          >
            <ellipse
              cx="2"
              cy="8"
              rx="22"
              ry="9"
              fill="#846749"
              opacity=".33"
            />
            <path
              d="M-21 4q11 17 42 0"
              fill="#a1ad68"
              stroke="#717840"
              strokeWidth="1.6"
            />
            {!taken && (
              <g transform="scale(1.24)">
                <Treat food={g} />
              </g>
            )}
            {taken && (
              <path
                d={
                  g === 'berry'
                    ? 'M-10 2q-4-7 2-10 4-2 7 0 7-5 12 1 4 5-1 10-10 10-20-1z'
                    : 'm-12 3 6-9 10-3 9 10-7 6-13-1z'
                }
                fill="none"
                stroke="#847658"
                strokeDasharray="3 3"
                strokeWidth="1.8"
              />
            )}
          </g>
        );
      })}
      {s.visits.map(
        (v, i) =>
          t?.replay !== v.food && (
            <g
              key={v.food}
              data-crumb-home={v.food}
              transform={'translate(' + (94 + i * 35) + ' 242) scale(1.02)'}
            >
              <Treat food={v.food} />
            </g>
          ),
      )}
      {!s.picnic && !t && !cue && !tip && (
        <g data-crumb-selection={selected} pointerEvents="none">
          {[0.32, 0.68].map((u) => {
            const p = at(selected, u);
            return (
              <circle
                key={u}
                cx={p.x}
                cy={p.y}
                r="8"
                fill="none"
                stroke="#fcefad"
                strokeWidth="2.3"
              />
            );
          })}
        </g>
      )}
      <Scout p={endpoint} cargo={t?.cargo ?? null} />
      {cue && !tip && !t && <Cue {...cue} />}
      {tip && (
        <g
          transform={'translate(' + tip.x + ' ' + tip.y + ')'}
          data-crumb-held={tool}
          pointerEvents="none"
        >
          <HandTool kind={tool} />
        </g>
      )}
    </>
  );
}
