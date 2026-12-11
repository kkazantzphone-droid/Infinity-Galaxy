import {
  fiberPath,
  inks,
  lengths,
  pairedSections,
  px,
  width,
  type Rope,
  type Single,
  type Tag,
} from './yarn';
export function Badge({ tag }: { tag: Tag }) {
  return (
    <path
      d={
        tag === 'star'
          ? 'M0-10 3-3 10-3 5 2 6 10 0 6-7 10-5 2-11-3-3-3Z'
          : 'M0 9C-17-2-9-15 0-6 10-15 17-2 0 9Z'
      }
      fill={tag === 'star' ? '#ffcd70' : '#f0888c'}
      stroke="#603b30"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
  );
}
export function Supply({ colour }: { colour: Single['colour'] }) {
  const [ink, light] = inks[colour];
  return (
    <g transform="translate(354 58)" aria-hidden="true">
      <path
        d="M-42-9q-10-12 5-18 6-17 19-9 12-17 25-6 14-7 21 5 18-3 18 12 13 10-1 18L4 13h-8Z"
        fill={ink}
        stroke="#543e3a"
        strokeWidth="2.5"
      />
      {[-28, -13, 4, 21].map((x, i) => (
        <path
          key={x}
          transform={'translate(' + x + ' ' + (-15 + (i % 2) * 5) + ')'}
          d="M-7 4q-5-10 2-12 8-2 7 6-1 4-5 3"
          fill="none"
          stroke={light}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}
export function Fibres({
  s,
  slip,
  curl,
}: {
  s: Single;
  slip: boolean;
  curl: boolean;
}) {
  const [dark, light] = inks[s.colour];
  return (
    <g
      data-wool-single=""
      data-wool-turns={s.turns}
      data-wool-length={s.length}
      data-wool-width={width(s)}
      strokeLinecap="round"
      fill="none"
    >
      {[0, 1, 2].map((n) => (
        <g key={n}>
          <path
            data-wool-fiber={n}
            d={fiberPath(s, n, slip, curl)}
            stroke={dark}
            strokeWidth={width(s) * 0.42}
          />
          <path
            d={fiberPath(s, n, slip, curl)}
            stroke={light}
            strokeWidth={width(s) * 0.13}
          />
        </g>
      ))}
    </g>
  );
}
export function FinishedYarn({ rope, tag }: { rope: Rope; tag: Tag }) {
  const { length } = lengths(rope.singles, rope.turns);
  return (
    <g
      data-wool-yarn=""
      data-wool-turns={rope.turns}
      data-wool-length={length}
      fill="none"
      strokeLinecap="round"
    >
      {pairedSections(rope).map(({ n, path, spun }, i) => {
        const s = rope.singles[n === 0 ? 0 : 1],
          [ink, light] = inks[s.colour];
        return (
          <g key={i} data-wool-strand={n} data-wool-ink={ink}>
            <path d={path} stroke="#533e3c" strokeWidth={width(s) * 0.91} />
            <path
              data-wool-thread=""
              d={path}
              stroke={ink}
              strokeWidth={width(s) * 0.75}
            />
            <path
              data-wool-spun-fibre={n}
              data-wool-single-turns={s.turns}
              d={spun}
              stroke={light}
              strokeWidth="1.65"
              strokeDasharray={n === 1 ? '2 3' : undefined}
            />
          </g>
        );
      })}
      <g transform={'translate(0 ' + px(length) + ')'}>
        <g data-wool-fringe="">
          {Array.from({ length: 14 }, (_, i) => {
            const n = (i % 2) as 0 | 1,
              s = rope.singles[n],
              f = (i - 6.5) / 6.5,
              end = 19 + s.length * 0.21 + (1 - Math.abs(f)) * 8,
              x = f * (12 + width(s) * 0.6);
            const d =
              'M' +
              px(f * 3) +
              ' 0Q' +
              px(f * 6 + Math.sin((s.turns * Math.PI) / 2) * 2) +
              ' 10 ' +
              px(x) +
              ' ' +
              px(end);
            return (
              <g key={i}>
                <path
                  d={d}
                  stroke={inks[s.colour][0]}
                  strokeWidth={width(s) * 0.34}
                />
                <path
                  d={d}
                  stroke={inks[s.colour][1]}
                  strokeWidth="1"
                  strokeDasharray={n ? '2 3' : undefined}
                />
              </g>
            );
          })}
        </g>
        <ellipse
          cy="2"
          rx="8"
          ry="5"
          fill="#d2a65c"
          stroke="#705136"
          strokeWidth="2"
        />
        <g transform="translate(0 10) scale(.64)">
          <Badge tag={tag} />
        </g>
      </g>
    </g>
  );
}
export function Bobbin({ s, x, y }: { s: Single; x: number; y: number }) {
  return (
    <g
      data-wool-bobbin=""
      data-wool-bobbin-colour={s.colour}
      data-wool-bobbin-turns={s.turns}
      data-wool-bobbin-length={s.length}
      transform={'translate(' + x + ' ' + y + ')'}
    >
      <path
        d="M-21-19h42v6h-5V13h5v7h-42v-7h5v-26h-5Z"
        fill="#d9a570"
        stroke="#6b4c37"
        strokeWidth="2"
      />
      <rect
        x="-18"
        y="-13"
        width="36"
        height="27"
        rx="5"
        fill={inks[s.colour][0]}
      />
      {[-8, -2, 4, 10].map((k) => (
        <path
          key={k}
          d={
            'M-15 ' +
            (k - 2 * Math.sign(s.turns)) +
            'l30 ' +
            4 * Math.sign(s.turns)
          }
          stroke={inks[s.colour][1]}
          strokeWidth="2"
        />
      ))}
    </g>
  );
}
export function Whorl({ y, turns }: { y: number; turns: number }) {
  const a = turns * 2 * Math.PI;
  return (
    <g
      data-wool-wheel=""
      pointerEvents="none"
      data-wool-turns={turns}
      transform={'translate(354 ' + y + ')'}
    >
      <path
        d="M-3-49q-8-10 0-14 3-2 5 1M-3-48h6l2 78q-5 12-10 0Z"
        fill="#b87540"
        stroke="#593927"
        strokeWidth="2.7"
      />
      <ellipse
        cy="5"
        rx="50"
        ry="23"
        fill="#865633"
        stroke="#6c402d"
        strokeWidth="2.5"
      />
      <ellipse
        data-wool-rim=""
        rx="49"
        ry="23"
        fill="#dcaa63"
        stroke="#74472d"
        strokeWidth="2.5"
      />
      <ellipse
        rx="39"
        ry="17"
        fill="#bb8249"
        stroke="#edca83"
        strokeWidth="2"
      />
      {Array.from({ length: 6 }, (_, i) => {
        const q = a + (2 * Math.PI * i) / 6;
        return (
          <path
            key={i}
            data-wool-spoke={i}
            d={
              'M' +
              px(7 * Math.cos(q)) +
              ' ' +
              px(3 * Math.sin(q)) +
              'L' +
              px(41 * Math.cos(q)) +
              ' ' +
              px(19 * Math.sin(q))
            }
            stroke="#784b36"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        );
      })}
      <ellipse rx="7" ry="4" fill="#f3d281" />
      <g
        data-wool-knob=""
        transform={
          'translate(' + px(49 * Math.cos(a)) + ' ' + px(23 * Math.sin(a)) + ')'
        }
      >
        <circle r="7" fill="#ffdc8a" stroke="#664834" strokeWidth="2" />
        <circle cx="-2" cy="-2" r="2" fill="#fff1bc" />
      </g>
      <ellipse
        data-wool-grab="wheel"
        rx="62"
        ry="32"
        fill="transparent"
        pointerEvents="all"
      />
    </g>
  );
}
