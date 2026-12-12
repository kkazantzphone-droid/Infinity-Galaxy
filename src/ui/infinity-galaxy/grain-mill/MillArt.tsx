import {
  actual,
  bed,
  bowl,
  clearance,
  colour,
  hub,
  knob,
  mouth,
  outline,
  pockets,
  scaleY,
  working,
  type Batch,
  type Particle,
  type Seed,
  type State,
} from './milling';
export function Paints() {
  return (
    <defs>
      <linearGradient id="thea-granite" x2=".2" y2="1">
        <stop stopColor="#c8c0aa" />
        <stop offset=".5" stopColor="#a49e8c" />
        <stop offset="1" stopColor="#777969" />
      </linearGradient>
      <linearGradient id="thea-grit" x2="1" y2="1">
        <stop stopColor="#b6b5a4" />
        <stop offset=".6" stopColor="#979d8d" />
        <stop offset="1" stopColor="#7e8379" />
      </linearGradient>
      <linearGradient id="thea-timber" x2=".1" y2="1">
        <stop stopColor="#dda46c" />
        <stop offset=".6" stopColor="#b37948" />
        <stop offset="1" stopColor="#825739" />
      </linearGradient>
      <linearGradient id="thea-brass" x2=".5" y2="1">
        <stop stopColor="#ffdc83" />
        <stop offset=".55" stopColor="#d2a95b" />
        <stop offset="1" stopColor="#916c37" />
      </linearGradient>
      <pattern
        id="thea-stone-dust"
        width="17"
        height="13"
        patternUnits="userSpaceOnUse"
      >
        <circle cx="3" cy="3" r="1.1" fill="#625f5a" />
        <circle cx="8" cy="10" r=".8" fill="#e1dfc7" />
        <path d="m12 4 2-1" stroke="#636861" strokeWidth="1.4" />
      </pattern>
    </defs>
  );
}
export function Bit({
  p,
  seed,
  x,
  y,
  scale = 1,
}: {
  p: Particle;
  seed: Seed;
  x: number;
  y: number;
  scale?: number;
}) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}
      data-mill-grain={p.id}
      data-size={p.size}
      data-level={p.level}
      data-seed={seed}
    >
      <polygon
        data-mill-fragment=""
        points={outline(p)}
        fill={colour(seed, p)}
        stroke={p.level > 2 ? '#a48160' : '#805b3b'}
        strokeWidth={Math.min(0.6, p.size * 0.06)}
        strokeLinejoin="round"
      />
      {p.level === 0 && (
        <path
          d={
            'M-' +
            p.size * 0.32 +
            ' ' +
            p.size * 0.09 +
            'Q0 ' +
            -p.size * 0.25 +
            ' ' +
            p.size * 0.35 +
            ' ' +
            -p.size * 0.11
          }
          stroke={seed === 'gold' ? '#f7d384' : '#efa68c'}
          strokeWidth=".95"
          fill="none"
        />
      )}
    </g>
  );
}
export function Sample({
  batch,
  id,
  x,
  y,
  scale = 1,
}: {
  batch: Batch;
  id: string;
  x: number;
  y: number;
  scale?: number;
}) {
  return (
    <g
      data-mill-sample={id}
      data-seed={batch.seed}
      data-passes={batch.passes}
      data-gaps={batch.gaps.join(',')}
      transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}
    >
      {pockets(batch).map((v) => (
        <Bit key={v.p.id} p={v.p} seed={batch.seed} x={v.x} y={v.y} />
      ))}
    </g>
  );
}
export function Bag({ seed, x }: { seed: Seed; x: number }) {
  return (
    <g data-mill-bag={seed} transform={'translate(' + x + ' 330)'}>
      <ellipse cy="15" rx="32" ry="5" fill="#675240" opacity=".3" />
      <path
        d="M-20-10q-13 12-10 23 23 12 54 1 4-12-9-24z"
        fill={seed === 'gold' ? '#d7ad78' : '#c59876'}
        stroke="#806448"
        strokeWidth="2"
      />
      <ellipse
        cy="-9"
        rx="21"
        ry="8"
        fill="#ad8153"
        stroke="#806344"
        strokeWidth="2"
      />
      {[-12, -5, 2, 9, 15].map((v, i) => (
        <ellipse
          key={v}
          cx={v}
          cy={-9 + (i % 2) * 3}
          rx="6"
          ry="3"
          transform={'rotate(-18 ' + v + ' -9)'}
          fill={seed === 'gold' ? '#e7b864' : '#b96c57'}
          stroke="#896543"
          strokeWidth="1"
        />
      ))}
      <path
        d="M-18 2q2 5 1 9m36-8q-3 5-2 10"
        fill="none"
        stroke="#ab815a"
        strokeWidth="2"
      />
      <rect x="-33" y="-25" width="66" height="46" fill="transparent" />
    </g>
  );
}
export function Machine({
  s,
  carrying,
  first,
  recover,
  feed,
}: {
  s: State;
  carrying: boolean;
  first: boolean;
  recover: boolean;
  feed: boolean;
}) {
  const g = actual(s),
    h = hub(g),
    k = knob(s.angle, g),
    upper =
      'M245 ' +
      h.y +
      'Q352 ' +
      (h.y + 48) +
      ' 459 ' +
      h.y +
      'L451 ' +
      (bed - g) +
      'H385L265 231H245Z',
    work = working(s);
  return (
    <g>
      <ellipse
        cx="354"
        cy="313"
        rx="122"
        ry="11"
        fill="#776345"
        opacity=".32"
      />
      <path
        d="M243 265l7 49 17 2 4-43h150l5 43 16-2 9-51z"
        fill="url(#thea-timber)"
        stroke="#71513c"
        strokeWidth="3"
      />
      <path
        d="M247 269q101 25 201-1v9q-112 27-198 0z"
        fill="#aa744b"
        stroke="#7d583d"
        strokeWidth="2"
      />
      <path
        d="M242 247h212v16q-15 17-100 18-88 0-112-17Z"
        fill="url(#thea-granite)"
        stroke="#62675c"
        strokeWidth="2"
      />
      <path
        d="M245 247h208"
        data-mill-bed=""
        stroke="#4f5447"
        strokeWidth="1.5"
      />
      <path
        d="M443 246h11l44 23 17-1-18 8-54-26z"
        fill="url(#thea-timber)"
        stroke="#896341"
        strokeWidth="1.8"
      />
      <path
        d="M243 247h212v15q-16 17-100 18-89 0-112-16Z"
        fill="url(#thea-stone-dust)"
        opacity=".55"
      />
      <g data-mill-runner="" data-angle={s.angle} data-actual-gap={g}>
        <path
          d={upper}
          fill="url(#thea-granite)"
          stroke="#62675c"
          strokeWidth="2"
        />
        <path d={upper} fill="url(#thea-stone-dust)" opacity=".62" />
        <path
          data-mill-ceiling=""
          d={'M245 231H265L385 ' + (bed - clearance(385, g)) + 'H451'}
          stroke="#494f42"
          strokeWidth="1.8"
          fill="none"
        />
        <ellipse
          cx={h.x}
          cy={h.y}
          rx="106"
          ry="28"
          fill="url(#thea-grit)"
          stroke="#66695e"
          strokeWidth="2.7"
        />
        <g
          transform={
            'translate(' +
            h.x +
            ' ' +
            h.y +
            ') scale(1 ' +
            21 / 82 +
            ') rotate(' +
            s.angle +
            ')'
          }
          data-mill-furrows=""
        >
          <circle r="99" fill="url(#thea-stone-dust)" opacity=".6" />
          {Array.from({ length: 11 }, (_, i) => (
            <g key={i} transform={'rotate(' + (i * 360) / 11 + ')'}>
              <path
                d="M12-6Q51-14 91-25m-60 12q24-2 52-5m-38 10q20-2 37-1"
                stroke="#717568"
                strokeWidth="4.3"
                fill="none"
              />
              <path
                d="M13-2Q54-9 90-20"
                stroke="#d7d4be"
                strokeWidth="2.4"
                fill="none"
              />
            </g>
          ))}
          <circle r="14" fill="#565b50" stroke="#d0cbb4" strokeWidth="4" />
        </g>
        <path
          d={'M' + h.x + ' ' + h.y + 'L' + k.x + ' ' + k.y}
          fill="none"
          stroke="#926332"
          strokeWidth="6"
        />
        <path
          d={'M' + h.x + ' ' + (h.y - 1) + 'L' + k.x + ' ' + (k.y - 1)}
          stroke="#e5b878"
          strokeWidth="2"
          fill="none"
        />
        <circle cx={h.x} cy={h.y} r="5" fill="#b3955c" stroke="#6b603f" />
        <circle
          cx={k.x}
          cy={k.y}
          r="10"
          fill="url(#thea-timber)"
          stroke="#704b31"
          strokeWidth="2.4"
          data-mill-knob=""
        />
        <circle cx={k.x - 2} cy={k.y - 3} r="2.8" fill="#f3cf86" />
        <ellipse
          data-mill-grip="stone"
          cx={h.x}
          cy={h.y}
          rx="110"
          ry="34"
          fill="transparent"
        />
      </g>
      <path
        d="M220 207l25 5 18 20-10 6-14-18-20-5Z"
        fill="url(#thea-timber)"
        stroke="#7b573b"
        strokeWidth="2"
      />
      <ellipse
        data-mill-mouth=""
        cx={mouth.x}
        cy={mouth.y}
        rx="10"
        ry="4.5"
        fill="#574c38"
        stroke="#c09a5e"
        strokeWidth="2"
      />
      <g data-mill-grip="gap">
        <path
          d="M165 145h14l4 98h-22z"
          fill="url(#thea-timber)"
          stroke="#84603b"
          strokeWidth="2"
        />
        <path
          d="M171 158v72"
          stroke="#644e37"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {[2, 7.5, 15].map((v) => (
          <path
            key={v}
            d={'M180 ' + scaleY(v) + 'h9'}
            stroke="#f6db95"
            strokeWidth="3"
          />
        ))}
        <path
          d={'M171 ' + scaleY(s.gap) + 'q19 1 27 16l46 14'}
          stroke="#9e824e"
          strokeWidth="4"
          fill="none"
        />
        <circle
          data-mill-gap-grip=""
          cx="171"
          cy={scaleY(s.gap)}
          r="11"
          fill="url(#thea-brass)"
          stroke="#715135"
          strokeWidth="2.5"
        />
        <circle cx="168" cy={scaleY(s.gap) - 3} r="2.6" fill="#fff1b1" />
        <rect x="150" y="146" width="42" height="100" fill="transparent" />
      </g>
      <path
        d="M468 303q4 24 46 26 39-2 44-27"
        fill="url(#thea-timber)"
        stroke="#815f43"
        strokeWidth="2.1"
      />
      <ellipse
        cx={bowl.x}
        cy={bowl.y}
        rx="45"
        ry="13"
        fill="#e6c694"
        stroke="#997343"
        strokeWidth="2.2"
      />
      {s.mode === 'mill' && (
        <g data-mill-sample="work" data-seed={s.batch.seed}>
          {work.map((v) => (
            <Bit
              key={v.p.id}
              p={v.p}
              seed={s.batch.seed}
              x={v.x}
              y={v.y}
              scale={v.scale}
            />
          ))}
        </g>
      )}
      {s.mode === 'output' && !carrying && (
        <Sample id="output" batch={s.batch} x={bowl.x} y={bowl.y} scale={1.7} />
      )}
      <Bag x={139} seed="gold" />
      <Bag x={212} seed="red" />
      {first && (
        <g
          pointerEvents="none"
          data-mill-cue="turn"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {['#4a473b', '#ffdd75'].map((col, i) => (
            <path
              key={col}
              d={
                'M' +
                k.x +
                ' ' +
                (k.y - 2) +
                'Q454 ' +
                (h.y - 2) +
                ' 424 ' +
                (h.y + 12) +
                'm5-9-7 10 14-1'
              }
              stroke={col}
              strokeWidth={i ? 3.5 : 7.5}
            />
          ))}
        </g>
      )}
      {recover && (
        <g
          pointerEvents="none"
          data-mill-cue="gap"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {['#57462f', '#ffe58c'].map((col, i) => (
            <path
              key={col}
              d={'M171 ' + scaleY(s.gap) + 'q-4 18 0 34m-8-8 8 9 6-10'}
              stroke={col}
              strokeWidth={i ? 3 : 7}
            />
          ))}
        </g>
      )}
      {feed && (
        <g pointerEvents="none" data-mill-cue="refeed">
          <path
            d="M481 294q-36-26-66-12"
            fill="none"
            stroke="#fff0aa"
            strokeWidth="3"
            strokeDasharray="4 5"
          />
        </g>
      )}
    </g>
  );
}
