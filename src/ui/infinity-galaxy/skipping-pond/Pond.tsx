import {
  dial,
  knob,
  path,
  sample,
  shells,
  water,
  type Lane,
  type Run,
  type Skin,
} from './water';
export function Pebble({
  skin,
  x,
  y,
  angle = 0,
  icon = false,
}: {
  skin: Skin;
  x: number;
  y: number;
  angle?: number;
  icon?: boolean;
}) {
  return (
    <g
      data-skip-pebble={icon ? undefined : skin}
      data-x={x}
      data-y={y}
      transform={`translate(${x} ${y}) rotate(${-angle})`}
    >
      <path
        d="M-21 1Q-19-7-8-8Q8-11 20-4Q25 1 17 6Q1 12-15 7Q-21 6-21 1Z"
        fill={skin === 'slate' ? '#47799c' : '#cc853c'}
        stroke="#19363e"
        strokeWidth="2.8"
      />
      <path
        d="M-14-2Q-4-7 11-5M-10 5Q-4 3 2-5"
        fill="none"
        stroke={skin === 'slate' ? '#b9eeeb' : '#ffe6a1'}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </g>
  );
}
export function Shell({
  kind,
  x,
  y,
  angle = 0,
  lit = false,
  icon = false,
}: {
  kind: Lane;
  x: number;
  y: number;
  angle?: number;
  lit?: boolean;
  icon?: boolean;
}) {
  return (
    <g
      transform={`translate(${x} ${y})`}
      data-skip-shell={icon ? undefined : kind}
      data-angle={angle}
    >
      {lit && (
        <g fill="none" stroke="#fff4a8" strokeWidth="3" strokeLinecap="round">
          <path d="M-24-36l-6-4m43-8 2-7m8 18 7-5" />
          <path d="M21-46v-11l7-1v6" stroke="#531f37" strokeWidth="5" />
          <path d="M21-46v-11l7-1v6" />
          <ellipse cx="18" cy="-45" rx="4" ry="3" fill="#fff19a" />
        </g>
      )}
      <path
        d="M-23-4Q-9-10 1-3Q11-11 24-4Q13 4-6 2Z"
        fill="#387a69"
        stroke="#163e45"
        strokeWidth="2"
      />
      <path
        d="M-15-5Q-18-39-2-42Q13-44 15-6"
        fill="none"
        stroke="#633830"
        strokeWidth="5"
      />
      <path
        d="M-15-5Q-18-39-2-42Q13-44 15-6"
        fill="none"
        stroke="#f4c778"
        strokeWidth="2.5"
      />
      <g transform={`translate(0 -40) rotate(${angle})`}>
        <path d="M0 0v8m0 16v5" stroke="#512e33" strokeWidth="2.5" />
        {kind === 'scallop' ? (
          <>
            <path
              d="M0 26Q-4 25-11 18Q-17 10-10 9Q-10 4-5 6Q-2 0 2 6Q7 2 10 8Q18 7 15 13Q12 21 3 26Z"
              fill="#f3b84b"
              stroke="#71432b"
              strokeWidth="2"
            />
            <path
              d="M0 23l-8-12m9 12L0 8m2 15 7-13"
              stroke="#a56a38"
              strokeWidth="1.7"
            />
          </>
        ) : (
          <>
            <path
              d="M-10 26Q-18 17-11 9Q-5 0 6 6Q17 10 11 22Q7 26 1 24l-8 6Z"
              fill="#f29479"
              stroke="#693f48"
              strokeWidth="2.2"
            />
            <path
              d="M-5 18Q-10 11-2 9Q7 6 9 14Q10 22 3 22Q-3 22-4 17Q-5 12 0 12Q4 12 3 16"
              stroke="#96415b"
              strokeWidth="2.2"
              fill="none"
            />
          </>
        )}
        <ellipse
          cx="0"
          cy="30"
          rx="2.8"
          ry="3.5"
          fill="#ffdf91"
          stroke="#66483d"
        />
      </g>
    </g>
  );
}
export function HandTarget({
  x,
  y,
  kind,
}: {
  x: number;
  y: number;
  kind: 'sweep' | 'pitch';
}) {
  return (
    <foreignObject x={x - 47} y={y - 47} width="94" height="94">
      <div
        className="skipping-handle"
        data-skip-grip={kind}
        style={{ width: '100%', height: '100%' }}
      />
    </foreignObject>
  );
}
export function PitchDial({ pitch }: { pitch: number }) {
  const k = knob(pitch);
  return (
    <g>
      <path
        d="M144 358Q142 309 182 294Q216 283 243 308L249 359Z"
        fill="#213f47"
        stroke="#dcc78a"
        strokeWidth="3"
      />
      <path
        d="M204 298Q231 305 233 340"
        fill="none"
        stroke="#ece0a4"
        strokeDasharray="2 6"
        strokeWidth="3"
      />
      <path
        d={`M${dial.x} ${dial.y}L${k.x} ${k.y}`}
        stroke="#af7942"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <circle cx={dial.x} cy={dial.y} r="5" fill="#fff0bc" />
      <g transform={`translate(${k.x} ${k.y}) rotate(${-pitch})`}>
        <ellipse
          rx="15"
          ry="7"
          fill="#acdbda"
          stroke="#183640"
          strokeWidth="2.4"
        />
        <path d="M-9-1q8-2 13-1" fill="none" stroke="white" strokeWidth="2" />
      </g>
      <HandTarget kind="pitch" x={k.x} y={k.y} />
    </g>
  );
}
export function Trail({
  run,
  time,
  id,
}: {
  run: Run;
  time: number;
  id: Lane | 'work';
}) {
  const { settings, contacts } = run;
  const shell = shells[settings.lane];
  const p = sample(run, time);
  const reached = run.ring !== null && time >= run.ring,
    elapsed = reached ? time - (run.ring ?? 0) : 0;
  const angle = reached
    ? 25 * Math.sin(elapsed * 17) * Math.exp(-elapsed * 3)
    : 0;
  const endHop = run.last,
    endTime = endHop.start + endHop.duration;
  const ink = settings.skin === 'slate' ? '#b3f3ff' : '#ffdc84';
  const d = path(run, time);
  return (
    <g
      data-skip-show={id}
      data-length={settings.length}
      data-pitch={settings.pitch}
      data-skin={settings.skin}
      data-time={time}
      data-hit={run.struck}
      data-ring={run.ring ?? ''}
    >
      <path
        d={d}
        fill="none"
        stroke="#1b4858"
        opacity=".8"
        strokeWidth="4.3"
        strokeLinecap="round"
      />
      <path
        data-skip-trace=""
        d={d}
        fill="none"
        stroke={ink}
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      {contacts.map((c, i) => {
        if (c.time > time + 0.000001) return null;
        const t = Math.max(0, time - c.time),
          r = 55 * t;
        return (
          <g key={i}>
            <ellipse
              data-skip-contact={i}
              data-time={c.time}
              cx={c.x}
              cy={water}
              rx="6"
              ry="2.3"
              stroke="#185065"
              fill={ink}
              strokeWidth="1.4"
            />
            {r <= (i === 0 ? 8 : shell.reach) && (
              <g fill="none" stroke="#f3ffff" strokeWidth="2.2">
                <ellipse
                  data-skip-ripple={i}
                  cx={c.x}
                  cy={water}
                  rx={r}
                  ry={r * 0.21}
                />
                <path
                  d={`M${c.x - 3} ${water - 2}q-6 -15 -10 -12m15 12q4 -12 8 -13`}
                  opacity={1 - t / 0.53}
                />
              </g>
            )}
          </g>
        );
      })}
      <Shell
        kind={settings.lane}
        x={shell.x}
        y={water}
        angle={angle}
        lit={reached}
      />
      {time <= endTime && (
        <g
          transform={`translate(${p.x} ${p.y}) scale(.47) translate(${-p.x} ${-p.y})`}
        >
          <Pebble skin={settings.skin} x={p.x} y={p.y} angle={settings.pitch} />
        </g>
      )}
      {contacts.length === 1 && time > endTime && (
        <g
          transform={`translate(${p.x} ${water})`}
          fill="#bcf2fa"
          stroke="#347181"
          strokeWidth="1.6"
        >
          <path d="M-12 0q1-12-5-17 12 5 15 14 2-18 9-21-3 12-2 19 6-9 12-10-4 5-6 15Z" />
          <circle cx="-9" cy="-23" r="2.3" />
        </g>
      )}
    </g>
  );
}
export function Cue() {
  return (
    <g
      data-skip-cue=""
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      pointerEvents="none"
    >
      <path
        d="M149 222Q164 223 181 226l-6-7m6 7-8 5"
        stroke="#204550"
        strokeWidth="7"
      />
      <path
        d="M149 222Q164 223 181 226l-6-7m6 7-8 5"
        stroke="#ffe293"
        strokeWidth="3.4"
      />
    </g>
  );
}
