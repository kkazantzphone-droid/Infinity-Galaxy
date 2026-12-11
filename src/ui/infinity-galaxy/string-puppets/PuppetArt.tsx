import type { Beat, Joint, P, Play, Scene } from './cords';
import { hole, joints, linkage, ring, sample, side } from './cords';
import { bodies, shape } from './figures';
import woodenRing from './ring.webp';
const points = (...p: P[]) => p.map(({ x, y }) => x + ',' + y).join(' ');
function bow(a: P, b: P, extra: number, sign: number): P {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    d = Math.hypot(dx, dy);
  const bend = Math.sqrt(Math.max(0, (d + extra) ** 2 - d * d)) * 0.5;
  return {
    x: (a.x + b.x) / 2 - ((sign * dy) / Math.max(1, d)) * bend,
    y: (a.y + b.y) / 2 + ((sign * dx) / Math.max(1, d)) * bend,
  };
}
type Props = {
  scene: Scene;
  beat: Beat;
  active?: Joint;
  end?: P | undefined;
  live?: boolean;
};
export function Puppet({ scene, beat, active, end, live = false }: Props) {
  const { pull, ties } = beat,
    r = ring(pull);
  return (
    <g
      data-puppet-doll={scene}
      data-puppet-pull={pull}
      data-puppet-ties={ties.join('')}
    >
      <path d="M225 5V34" stroke="#705432" strokeWidth="2.8" fill="none" />
      <image
        href={bodies[scene]}
        x={scene === 0 ? 187 : 189}
        y="32"
        width={scene === 0 ? 76 : 72}
        height="131"
        pointerEvents="none"
      />
      {joints.map((j) => {
        const arm = j < 2,
          mirror = side(j),
          q = linkage(scene, j, ties[j], pull),
          form = shape[scene][arm ? 0 : 1];
        const p = q.pivot,
          t = q.pulley,
          e = q.eye;
        const tip = live && end && active === j ? end : q.end;
        const sag = bow(t, tip, q.loose, mirror);
        return (
          <g
            key={j}
            data-puppet-link={j}
            data-lift={q.angle.toFixed(5)}
            data-slack={q.loose.toFixed(5)}
            data-cord={q.length.toFixed(5)}
            data-tight={q.tight}
          >
            <line
              x1={e.x}
              y1={e.y}
              x2={t.x}
              y2={t.y}
              stroke="#785333"
              strokeWidth="1.7"
              strokeDasharray={ties[j] ? undefined : '3 2'}
              data-puppet-vertical=""
            />
            <g
              transform={
                'translate(' +
                p.x +
                ' ' +
                p.y +
                ') scale(' +
                mirror +
                ' 1) rotate(' +
                -q.angle +
                ')'
              }
              data-puppet-part={j}
            >
              <image
                href={form.art}
                x={-form.w * form.px}
                y={-form.h * form.py}
                width={form.w}
                height={form.h}
                pointerEvents="none"
              />
              {live && (
                <ellipse
                  cx="9"
                  cy="27"
                  rx="18"
                  ry="30"
                  fill="transparent"
                  data-puppet-limb={j}
                />
              )}
            </g>
            <circle
              cx={t.x}
              cy={t.y}
              r="5"
              fill="#b68b49"
              stroke="#63492b"
              strokeWidth="1.6"
            />
            <polyline
              data-puppet-free-span=""
              points={points(t, sag, tip)}
              fill="none"
              stroke={ties[j] ? '#70442e' : '#c94c2e'}
              strokeWidth={ties[j] ? 1.7 : 2.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
            {[1, 2].map((n) => {
              const h = hole(scene, j, n === 1 ? 1 : 2, q.angle);
              return (
                <g
                  key={n}
                  data-puppet-peg={j + '-' + n}
                  transform={'translate(' + h.x + ' ' + h.y + ')'}
                >
                  <circle
                    r={active === j ? 4.5 : 3}
                    fill={ties[j] === n ? '#b04431' : '#ffce60'}
                    stroke="#6b4c26"
                    strokeWidth="1.2"
                  />
                  {active === j && live && (
                    <circle data-puppet-hole={n} r="6.4" fill="transparent" />
                  )}
                </g>
              );
            })}
            {!ties[j] && (
              <g
                transform={'translate(' + tip.x + ' ' + tip.y + ')'}
                data-puppet-loop={j}
              >
                {live && active === j && !end && (
                  <path
                    d={
                      'M' +
                      mirror * 7 +
                      ' -5q' +
                      mirror * 15 +
                      ' -16 ' +
                      -mirror * 5 +
                      ' -19m' +
                      mirror * 6 +
                      ' -4-8 4 7 4'
                    }
                    fill="none"
                    stroke="#ffda71"
                    strokeWidth="2.7"
                    strokeLinecap="round"
                  />
                )}
                <ellipse
                  rx="7"
                  ry="10"
                  fill="#ffe4a599"
                  stroke="#a34129"
                  strokeWidth="3"
                />
                {live && (
                  <circle r="20" fill="transparent" data-puppet-loop-grip={j} />
                )}
              </g>
            )}
          </g>
        );
      })}
      <rect
        x="143"
        y={218 + pull}
        width="164"
        height="6"
        rx="3"
        fill="#a96c38"
        stroke="#704c2d"
        strokeWidth="1.2"
      />
      <path
        d={'M225 ' + (223 + pull) + 'v16'}
        fill="none"
        stroke="#7e4c2b"
        strokeWidth="3"
      />
      <image
        data-puppet-ring-art=""
        href={woodenRing}
        x={r.x - 19}
        y={r.y - 19}
        width="38"
        height="38"
        pointerEvents="none"
      />
      {live && (
        <circle
          data-puppet-ring=""
          cx={r.x}
          cy={r.y}
          r="35"
          fill="transparent"
        />
      )}
    </g>
  );
}
export function PuppetArt({
  s,
  end,
  zoom,
}: {
  s: Play;
  end?: P | undefined;
  zoom: boolean;
}) {
  if (s.phase === 'bench')
    return (
      <Puppet
        scene={s.scene}
        beat={{ pull: s.pull, ties: s.ties }}
        active={s.joint}
        end={end}
        live
      />
    );
  return (
    <>
      {s.kept.map((show, i) => {
        if (zoom && i !== s.selected) return null;
        const time =
          s.selected === i
            ? s.at
            : show.beats.reduce(
                (index, b, n, all) =>
                  b.pull > (all[index]?.pull ?? 0) ? n : index,
                0,
              );
        const m = zoom
          ? 'translate(0 3)'
          : i === 0
            ? 'translate(-14 49) scale(.58)'
            : 'translate(171 49) scale(.58)';
        return (
          <g key={i} transform={m} data-puppet-kept={i}>
            <Puppet scene={show.scene} beat={sample(show, time)} />
            <rect
              data-puppet-select={i}
              x="132"
              y="26"
              width="187"
              height="264"
              fill="transparent"
            />
          </g>
        );
      })}
    </>
  );
}
