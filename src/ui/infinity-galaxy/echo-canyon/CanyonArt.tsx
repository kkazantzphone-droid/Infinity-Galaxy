import { useId } from 'react';
import {
  homeOf,
  ledges,
  posts,
  range,
  shelves,
  stations,
  traces,
  type Bird,
  type EchoState,
  type Post,
} from './ranges';
import atlas from './birds.webp';
const inks: Record<Post, string> = {
  arch: '#ffda80',
  pine: '#a4edd1',
  shell: '#ffc5e4',
};
const marks: Record<Post, string | undefined> = {
  arch: undefined,
  pine: '9 5',
  shell: '2 5',
};
export function Horn({ post }: { post: Post }) {
  return (
    <g
      stroke="#594d48"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2"
    >
      <path d="M-9 13Q-7 9 -3 8l2 -13 7 3 -2 12 6 3Z" fill="#aa8050" />
      <path d="M-13 3Q-2 2 6 -8l2 -4 7 12 -5 -1Q2 6 -10 8Z" fill="#e9b668" />
      <path
        d="M8 -12q3 -2 8 4t0 9Q11 -2 8 -12Z"
        fill="#725a4e"
        stroke="#f1d298"
      />
      <path d="M-15 2q-3 5 1 7l4-1 -2-7Z" fill="#b68e59" />
      <g transform="translate(-1 13)">
        <rect
          x="-12"
          y="-2"
          width="24"
          height="14"
          rx="4"
          fill="#4a554f"
          stroke="#c3a97a"
        />
        {post === 'arch' ? (
          <path
            d="M-6 8V6a6 6 0 0 1 12 0v2"
            fill="none"
            stroke={inks[post]}
            strokeWidth="3.3"
          />
        ) : post === 'pine' ? (
          <path d="m0 0-5 5h3l-4 4H6L2 5h3Z" fill={inks[post]} stroke="none" />
        ) : (
          <path
            d="M-6 8q-4 -8 3 -8q8 -1 8 6q0 5-6 3q-3 -2 0 -4l2 1"
            fill="none"
            stroke={inks[post]}
            strokeWidth="2.1"
          />
        )}
      </g>
    </g>
  );
}
export function BirdImage({
  bird,
  size,
  perched = false,
}: {
  bird: Bird;
  size: number;
  perched?: boolean;
}) {
  const i = bird === 'swallow' ? 0 : 1;
  return (
    <svg
      x={-size * (perched ? (bird === 'swallow' ? 0.67 : 0.42) : 0.5)}
      y={-size * (perched ? (bird === 'swallow' ? 0.72 : 0.78) : 0.81)}
      width={size}
      height={size}
      viewBox={i * 280 + ' 0 280 280'}
      overflow="hidden"
      aria-hidden="true"
    >
      <image href={atlas} width="560" height="280" preserveAspectRatio="none" />
    </svg>
  );
}
export function CanyonArt({ s, singer }: { s: EchoState; singer: number }) {
  const mist = useId(),
    end = s.phase === 'chorus',
    first =
      !s.heard.swallow.length &&
      !s.heard.finch.length &&
      !s.found.length &&
      s.phase === 'listen' &&
      s.result === 'start';
  const active = s.found[singer % s.found.length],
    audible = !end && s.phase !== 'ready';
  return (
    <>
      <defs>
        <linearGradient id={mist + '-cliff'} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor={end ? '#a48179' : '#9e8d83'} />
          <stop
            offset=".38"
            stopColor={end ? '#aa898d' : '#ac9b94'}
            stopOpacity=".76"
          />
          <stop offset="1" stopColor="#9b91ab" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={mist + '-shade'} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#675965" stopOpacity=".75" />
          <stop offset="1" stopColor="#8b829a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={mist + '-fade'}>
          <stop offset="0" stopColor="black" />
          <stop offset=".22" stopColor="black" />
          <stop offset=".28" stopColor="white" />
          <stop offset="1" stopColor="white" />
        </linearGradient>
        <mask id={mist}>
          <rect width="600" height="400" fill={'url(#' + mist + '-fade)'} />
        </mask>
      </defs>
      {ledges.map((id, i) => {
        const p = shelves[id];
        return (
          <g
            key={id}
            data-echo-ledge={id}
            transform={'translate(' + p.x + ' ' + p.y + ')'}
          >
            <g
              transform={
                'scale(' +
                (i % 2 === 0 ? 1 : -1) +
                ' ' +
                (0.86 + (i % 3) * 0.1) +
                ')'
              }
            >
              <path
                d="M-20 1-16 21-20 35-18 46-31 70-40 83 34 85 26 63 17 51 18 32 13 19 21 3Z"
                fill={'url(#' + mist + '-cliff)'}
              />
              <path
                d="m-4 5 1 11-7 12 4 9-10 26-9 12 13-38-2-9 6-10Z M12 4 6 24l5 8-7 17 11-10-1-8 5-10Z"
                fill={'url(#' + mist + '-shade)'}
              />
            </g>
            <path
              d="M-24 0q1 -6 11 -7l11 -2 13 3 13 1 -2 8-11 7-14 3-10 -5-10 -2Z"
              fill={end ? '#a98178' : '#a28a7e'}
              stroke="#70626b"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="m-23 0 9 2 10 -2 14 2 12 -3 -12 -3-9 2-11 -3Z"
              fill={end ? '#dfb99b' : '#d9c6ab'}
            />
            <path
              d="m-10 4 5 3 6 -2m8 -1-3 6"
              fill="none"
              stroke="#69616a"
              strokeWidth="1.5"
            />
            <circle r="3.2" fill="#fff1cd" stroke="#756755" strokeWidth="1.2" />
            {i % 2 === 0 ? (
              <path
                d="M-14 -4q-5 -7-8 -7m8 7q-2 -10 1 -14"
                fill="none"
                stroke="#869581"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M11 -5q2 -9 6 -10m-3 8q6 -3 8 -2"
                fill="none"
                stroke="#929276"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}
            {s.selected === id && s.heard[s.bird].length > 0 && audible && (
              <path
                d="m-17 13 -4 2m4 -2q18 8 34 0l4 2"
                fill="none"
                stroke="#fff1b3"
                strokeWidth="2.9"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
      {audible && (
        <g mask={'url(#' + mist + ')'} fill="none">
          {traces(s, s.bird).map(({ post, r }) => {
            const p = stations[post];
            return (
              <g key={post}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={r}
                  stroke="#414553"
                  strokeWidth="5.1"
                  opacity=".8"
                />
                <circle
                  data-echo-ring={post}
                  cx={p.x}
                  cy={p.y}
                  r={r}
                  stroke={inks[post]}
                  strokeWidth="2.9"
                  strokeDasharray={marks[post]}
                  strokeLinecap="round"
                />
              </g>
            );
          })}
          {s.phase === 'echo' && s.last && (
            <g>
              <circle
                cx={stations[s.last].x}
                cy={stations[s.last].y}
                r={range(s.last, homeOf(s, s.bird)) * s.progress}
                stroke="#434453"
                strokeWidth="6.8"
              />
              <circle
                data-echo-wave=""
                cx={stations[s.last].x}
                cy={stations[s.last].y}
                r={range(s.last, homeOf(s, s.bird)) * s.progress}
                stroke={inks[s.last]}
                strokeWidth="3.9"
                strokeDasharray={marks[s.last]}
                strokeLinecap="round"
              />
            </g>
          )}
        </g>
      )}
      {audible &&
        posts.map((post) => {
          const p = stations[post];
          return (
            <g
              key={post}
              data-echo-post={post}
              transform={'translate(' + p.x + ' ' + p.y + ')'}
            >
              <circle cy="1" r="15" fill="#405656" opacity=".7" />
              <path
                d="M-17 19-16 32-20 49-27 64 25 65 19 51 15 37 19 20Z"
                fill={'url(#' + mist + '-cliff)'}
              />
              <path
                d="M-18 19q13-7 35 0l-2 4-21 4-14-4Z"
                fill="#aa9685"
                stroke="#76666a"
                strokeWidth="1.7"
              />
              <Horn post={post} />
              <circle r="2" fill="#ffefb0" />
              {s.heard[s.bird].includes(post) && (
                <path
                  d="m12 13 3 4 6-8"
                  stroke="#fef0bf"
                  fill="none"
                  strokeWidth="3.3"
                  strokeLinecap="round"
                />
              )}
              {first && post === 'arch' && (
                <g
                  data-echo-cue="call"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path
                    d="m-20 1-15-9m4 -4 14 9-14 2"
                    stroke="#47454a"
                    strokeWidth="7.5"
                  />
                  <path
                    d="m-20 1-15-9m4 -4 14 9-14 2"
                    stroke="#ffe6aa"
                    strokeWidth="3.8"
                  />
                </g>
              )}
            </g>
          );
        })}
      {(s.result === 'empty' || s.result === 'mist') && s.visit && (
        <g
          data-echo-visit={s.visit}
          transform={
            'translate(' + shelves[s.visit].x + ' ' + shelves[s.visit].y + ')'
          }
        >
          {s.result === 'mist' ? (
            <path
              d="M-17 -6q-8-7 1-10q4-11 13-7q13-9 17 2q15 0 12 10q-1 6-12 5Z"
              fill="#e4dcda"
              opacity=".9"
              stroke="#aa9ca7"
              strokeWidth="1.6"
            />
          ) : (
            <path
              d="M-14 -4q13 6 26 -1M-10 -8q10-2 17 0"
              fill="none"
              stroke="#695045"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          )}
        </g>
      )}
      {end &&
        active &&
        traces(s, active).map(({ post, r }) => {
          const origin = stations[post],
            p = shelves[homeOf(s, active)],
            angle = Math.atan2(p.y - origin.y, p.x - origin.x),
            span = Math.min(0.48, 36 / r);
          const a = {
              x: origin.x + r * Math.cos(angle - span),
              y: origin.y + r * Math.sin(angle - span),
            },
            b = {
              x: origin.x + r * Math.cos(angle + span),
              y: origin.y + r * Math.sin(angle + span),
            };
          return (
            <path
              key={post}
              data-echo-memory={post}
              data-echo-for={active}
              data-echo-radius={r}
              d={`M${a.x} ${a.y} A${r} ${r} 0 0 1 ${b.x} ${b.y}`}
              fill="none"
              stroke={inks[post]}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeDasharray={marks[post]}
              opacity=".82"
            />
          );
        })}
      {s.found.map((id, i) => {
        const p = shelves[homeOf(s, id)];
        return (
          <g
            key={id}
            data-echo-found={id}
            data-echo-order={i}
            data-echo-home={homeOf(s, id)}
            transform={'translate(' + p.x + ' ' + p.y + ')'}
          >
            <BirdImage bird={id} size={end ? 68 : 58} perched />
            {end && active === id && (
              <g
                data-echo-song={id}
                fill="#ffdd87"
                stroke="#5b515d"
                strokeWidth="1.5"
                transform="translate(21 -44)"
              >
                <path d="M0 5V-10l11 -3v14a4 3 0 1 1-3-3v-6l-6 1v12a4 3 0 1 1-2-3Z" />
              </g>
            )}
          </g>
        );
      })}
    </>
  );
}
