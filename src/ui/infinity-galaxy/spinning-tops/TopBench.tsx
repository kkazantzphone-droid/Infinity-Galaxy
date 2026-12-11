import {
  lastFrame,
  lanterns,
  line,
  wreath,
  type Bed,
  type Frame,
  type Run,
  type Setup,
} from './spin';
export function Badge({ bed }: { bed: Bed }) {
  return bed === 'daisy' ? (
    <g stroke="#6c5841" strokeWidth="1.5">
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse
          key={a}
          cx="0"
          cy="-7.7"
          rx="4.3"
          ry="6.6"
          transform={'rotate(' + a + ')'}
          fill="#fff1cb"
        />
      ))}
      <circle r="4.4" fill="#eab74d" />
    </g>
  ) : (
    <g stroke="#60443c" strokeWidth="2" strokeLinejoin="round">
      <path d="M-4-10q0-9 8 0M-8-7h16l-2 15H-6Z" fill="#f3ae64" />
      <path d="M-8-8h16M-6 10H6" fill="none" stroke="#f8d49a" strokeWidth="3" />
      <path d="M0-3Q7 4 0 7Q-5 5 0-3" fill="#fff6ac" stroke="none" />
    </g>
  );
}
function GameMarks({
  bed,
  run,
  frame,
}: {
  bed: Bed;
  run: Run | null;
  frame: number;
}) {
  return bed === 'daisy' ? (
    <g
      data-top-wreath=""
      transform={'translate(' + wreath.x + ' ' + wreath.y + ')'}
    >
      <circle
        r={wreath.r}
        fill="#b9dd9e"
        fillOpacity=".08"
        stroke="#e6d695"
        strokeWidth="2.7"
        strokeDasharray="5 5"
      />
      {[0, 65, 123, 185, 235, 298].map((a) => (
        <g key={a} transform={'rotate(' + a + ') translate(0 -38) scale(.51)'}>
          <Badge bed="daisy" />
        </g>
      ))}
    </g>
  ) : (
    <g>
      {lanterns.map((p, i) => {
        const visit = run?.visits[i],
          lit = visit !== undefined && visit <= frame;
        return (
          <g
            key={i}
            data-top-visit={i}
            data-top-lit={lit}
            transform={'translate(' + p.x + ' ' + p.y + ')'}
          >
            <circle
              r="18"
              fill={lit ? '#ffcd68' : '#eec7a3'}
              fillOpacity={lit ? '.42' : '.1'}
              stroke={lit ? '#ffe9a1' : '#d7b892'}
              strokeWidth={lit ? 3 : 2}
              strokeDasharray={lit ? undefined : '3 4'}
            />
            <path
              d="M0 0h19v-26q0-6-5-6"
              fill="none"
              stroke="#6b4c39"
              strokeWidth="3"
            />
            <g transform="translate(11 -23) scale(.7)" opacity={lit ? 1 : 0.76}>
              <Badge bed="lantern" />
            </g>
          </g>
        );
      })}
    </g>
  );
}
export function TopBench({
  bed,
  setup,
  run,
  frame,
  work = false,
  cue = false,
  small = false,
}: {
  bed: Bed;
  setup: Setup;
  run: Run | null;
  frame: number;
  work?: boolean;
  cue?: boolean;
  small?: boolean;
}) {
  const at: Frame = run?.frames[frame] ?? {
    ...setup,
    rotation: 0,
    tilt: 0,
    speed: 0,
  };
  const coral = bed === 'lantern',
    paint = coral ? '#c9634b' : '#458d85',
    dark = coral ? '#703b40' : '#27585c',
    edge = coral ? '#ffd19c' : '#d8e6ab';
  const r = 3 + 40 * setup.bead,
    cord = 58 + 90 * setup.pull;
  return (
    <>
      <GameMarks bed={bed} run={run} frame={frame} />
      {run && (
        <>
          <path
            d={line(run.frames, frame)}
            fill="none"
            stroke="#3c372f"
            strokeWidth="5.6"
            strokeLinejoin="round"
          />
          <path
            data-top-trail=""
            d={line(run.frames, frame)}
            fill="none"
            stroke={coral ? '#ffa77c' : '#c6ebbf'}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      <g
        data-top-tip=""
        data-top-frame={frame}
        data-top-speed={at.speed}
        transform={'translate(' + at.x + ' ' + at.y + ')'}
      >
        <ellipse cx="0" cy="1" rx="20" ry="4.8" fill="#152e30" opacity=".42" />
        <g data-top-shaft="" transform={'rotate(' + at.tilt + ')'}>
          <path
            d="M-43-29C-41-12-15-6-3-3L0 0 4-3C19-8 39-14 43-29Z"
            fill={paint}
            stroke={dark}
            strokeWidth="2.7"
          />
          <path
            d="M-32-16Q0-3 32-16"
            fill="none"
            stroke={edge}
            strokeWidth="4.2"
          />
          <g
            data-top-rotation=""
            transform={
              'translate(0 -29) scale(1 .40) rotate(' + at.rotation + ')'
            }
          >
            <circle r="43" fill={paint} stroke={dark} strokeWidth="3.6" />
            <circle r="36" fill="none" stroke={edge} strokeWidth="2" />
            {[55, 145, 235, 325].map((a) => (
              <path
                key={a}
                transform={'rotate(' + a + ')'}
                d={
                  coral ? 'M0-12l5-12-6-6-4 9Z' : 'M0-14q-10-10 0-16 11 8 0 16'
                }
                fill={edge}
              />
            ))}
            <path
              d="M2 0H43"
              stroke={dark}
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path d="M2 0H42" stroke="#ebcc91" strokeWidth="3" />
            <g data-top-bead="" transform={'translate(' + r + ' 0)'}>
              <g transform={'rotate(' + -at.rotation + ') scale(1 2.5)'}>
                <circle
                  r="7.5"
                  fill="#efb44b"
                  stroke="#513e36"
                  strokeWidth="2.6"
                />
                <circle cx="-1.8" cy="-2" r="2.8" fill="#ffefb9" />
              </g>
            </g>
          </g>
          <path
            d="M-5-30l.8-11q4-5 8.4 0L5-30Q0-26-5-30"
            fill="#cca979"
            stroke={dark}
            strokeWidth="2"
          />
          <path
            d="M-3.1-3.5L0 0l3.2-3.5"
            fill="#f4deaa"
            stroke="#493f3b"
            strokeWidth="1.3"
          />
          {work && (
            <g data-top-cord="">
              {[0, 1, 2].map((turn) => (
                <path
                  key={turn}
                  data-top-wrap={turn}
                  d="M-26-16Q-2-2 26-15"
                  transform={'translate(0 ' + (turn * 2.6 - 4.5) + ')'}
                  pathLength="1"
                  strokeDasharray="1"
                  strokeDashoffset={Math.min(
                    1,
                    Math.max(0, setup.pull * 3 - turn),
                  )}
                  fill="none"
                  stroke="#f5dcad"
                  strokeWidth="1.7"
                />
              ))}
              <path
                d={
                  'M-23-14Q-5-6 18-11Q32-13 28-17Q19-22 8-16Q2-8 26-4Q42 2 ' +
                  (cord - 6) +
                  ' 4'
                }
                fill="none"
                stroke="#463b35"
                strokeWidth="5"
              />
              <path
                d={
                  'M-23-14Q-5-6 18-11Q32-13 28-17Q19-22 8-16Q2-8 26-4Q42 2 ' +
                  (cord - 6) +
                  ' 4'
                }
                fill="none"
                stroke="#f9dda6"
                strokeWidth="2.8"
              />
              <g data-top-cord-end="" transform={'translate(' + cord + ' 4)'}>
                <ellipse
                  rx="9"
                  ry="12"
                  fill="#916c48"
                  stroke="#f5d992"
                  strokeWidth="3.3"
                />
                <ellipse rx="4" ry="7" fill="#304e50" />
              </g>
            </g>
          )}
        </g>
        {!small && <circle data-top-contact="" r="2" fill="#fff1c5" />}
      </g>
      {work && cue && (
        <g
          data-top-cue="pull"
          transform={
            'translate(' + (setup.x + cord + 10) + ' ' + (setup.y + 4) + ')'
          }
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          <path
            d="M0 0Q15-7 32-5l-8-6m8 6-7 7"
            stroke="#303e43"
            strokeWidth="7"
          />
          <path
            d="M0 0Q15-7 32-5l-8-6m8 6-7 7"
            stroke="#ffe0a2"
            strokeWidth="3"
          />
        </g>
      )}
      {run && frame === lastFrame && (
        <circle
          cx={at.x}
          cy={at.y}
          r="5.4"
          stroke={edge}
          fill="none"
          strokeWidth="1.7"
        />
      )}
    </>
  );
}
