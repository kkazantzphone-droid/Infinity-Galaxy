import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import {
  skin,
  belly,
  table,
  plate,
  guests,
  ingredients,
  basket,
  cook,
} from './art';
import {
  foods,
  rack,
  rim,
  wrapper,
  halfPinch,
  ready,
  servings,
  automaticSpot,
  type Parcel,
  type Point,
  type Food,
} from './seams';
type Input = (e: PointerEvent<SVGSVGElement>) => void;
type Props = {
  parcel: Parcel;
  folding: number;
  held: { piece: string; at: Point } | null;
  ending: boolean;
  label: string;
  onDown: Input;
  onMove: Input;
  onUp: Input;
  onCancel: Input;
};
function edge(w: Parcel, f: number) {
  return Array.from({ length: 101 }, (_, i) => {
    const a = rim(w, i / 100, f);
    return (i ? 'L' : 'M') + a.x.toFixed(2) + ' ' + a.y.toFixed(2);
  }).join(' ');
}
export function Worktop({
  parcel: w,
  folding,
  held,
  ending,
  label,
  onDown,
  onMove,
  onUp,
  onCancel,
}: Props) {
  const uid = useId().replace(/:/g, ''),
    ref = useRef<SVGSVGElement>(null),
    [grip, size] = useState(27);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const adjust = () => {
      const m = el.getScreenCTM();
      if (m) size(Math.max(25, 22.2 / m.a));
    };
    adjust();
    const ob = new ResizeObserver(adjust);
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  const { x, y, rx, ry } = wrapper(w.stage),
    full = ready(w),
    far = `M${x - rx} ${y}A${rx} ${ry} 0 0 1 ${x + rx} ${y}`,
    near = edge(w, folding),
    pivot =
      held?.piece === 'parcel'
        ? { x: held.at.x - x, y: held.at.y - (y - ry * 0.42) }
        : { x: 0, y: 0 };
  const food = (
    k: Food,
    center: Point,
    span: number,
    role: string = 'resting',
  ) => (
    <image
      data-dough-ingredient={role}
      data-food={k}
      href={ingredients[k]}
      x={center.x - span / 2}
      y={center.y - span * 0.4}
      width={span}
      height={span * 0.8}
    />
  );
  const shade = Math.abs(Math.cos(Math.PI * folding)),
    open = folding < 0.5,
    depth = Math.max(2, Math.abs(rim(w, 0.5, folding).y - y));
  return (
    <svg
      ref={ref}
      data-dough-scene=""
      viewBox="0 0 540 310"
      aria-label={label}
      role="group"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      onLostPointerCapture={onCancel}
    >
      <title>{label}</title>
      <defs>
        <clipPath id={uid + 'back'}>
          <path d={far + 'Z'} />
        </clipPath>
        <clipPath id={uid + 'front'}>
          <path d={near + 'Z'} />
        </clipPath>
      </defs>
      <image href={table} width="540" height="310" preserveAspectRatio="none" />
      <image
        href={ending ? basket : plate}
        data-dough-base={ending ? 'basket' : 'plate'}
        x={ending ? 42 : 40}
        y={ending ? 32 : 78}
        width={ending ? 375 : 372}
        height={ending ? 261 : 224}
        preserveAspectRatio="none"
      />
      <image
        data-dough-guest=""
        href={guests[w.stage]}
        x={ending ? 403 : 9}
        y={ending ? 37 : 11}
        width={ending ? 115 : 88}
        height={ending ? 120 : 84}
      />
      {ending && <image href={cook} x="393" y="152" width="137" height="132" />}
      {!ending && w.folded && (
        <image
          data-dough-basket=""
          href={basket}
          x="407"
          y="110"
          width="117"
          height="115"
        />
      )}
      <g data-dough-parcel="" transform={`translate(${pivot.x} ${pivot.y})`}>
        <g pointerEvents="none">
          <path
            d={far + 'Z'}
            fill="#f1d89c"
            stroke="#997141"
            strokeWidth="2.6"
          />
          <image
            href={skin}
            x={x - rx}
            y={y - ry}
            width={rx * 2}
            height={ry * 2}
            preserveAspectRatio="none"
            clipPath={'url(#' + uid + 'back)'}
          />
          <path
            data-dough-far-rim=""
            d={far}
            fill="none"
            stroke="#96713e"
            strokeWidth={folding > 0.73 ? 4 : 2}
          />
          {!w.portions.length && !ending && (
            <ellipse
              cx={x}
              cy={y - ry * 0.34}
              rx="42"
              ry="17"
              fill="#af8937"
              fillOpacity=".15"
              stroke="#967748"
              strokeDasharray="4 5"
              strokeWidth="2.3"
            />
          )}
          {w.portions.map((p) =>
            held?.piece === p.kind ? null : (
              <g
                key={p.kind}
                data-dough-portion={p.kind}
                data-x={p.x}
                data-y={p.y}
              >
                {food(p.kind, p, 46)}
              </g>
            ),
          )}
          <path
            d={near + 'Z'}
            fill="#f8dfa3"
            stroke="#a27e4f"
            strokeWidth="2"
          />
          {open ? (
            <image
              href={skin}
              x={x - rx}
              y={y - depth}
              width={2 * rx}
              height={depth * 2}
              preserveAspectRatio="none"
              clipPath={'url(#' + uid + 'front)'}
            />
          ) : (
            <image
              href={belly}
              x={x - rx - 2}
              y={y - depth - 4}
              width={2 * rx + 4}
              height={depth + 7}
              preserveAspectRatio="none"
              clipPath={'url(#' + uid + 'front)'}
            />
          )}
          <path d={near + 'Z'} fill="#9b6749" opacity={(1 - shade) * 0.27} />
          <path
            data-dough-near-rim=""
            d={near}
            fill="none"
            stroke="#9e754c"
            strokeWidth="4.3"
          />
          <path d={near} fill="none" stroke="#ffedba" strokeWidth="2.2" />
          {folding > 0.8 &&
            w.pinches.map((q, i) => {
              const p = rim(w, q, 1),
                t = q * Math.PI,
                dx = Math.cos(t) * 15,
                dy = Math.sin(t) * 18;
              return (
                <g
                  key={i}
                  data-dough-pleat={q}
                  transform={`translate(${p.x} ${p.y})`}
                >
                  <path
                    d={`M-8 0 Q ${dx - 6} ${dy + 4} ${dx + 2} ${dy + 7} Q ${dx + 4} ${dy * 0.5} 6 0 Q 1 -3 -8 0`}
                    fill="#ecd19d"
                    stroke="#ab7f56"
                    strokeWidth="1.5"
                  />
                  <path
                    d={`M-5 0Q ${dx - 4} ${dy + 1} ${dx + 1} ${dy + 4}`}
                    stroke="#fff1cd"
                    fill="none"
                    strokeWidth="2.8"
                  />
                </g>
              );
            })}
        </g>
        {!ending && !w.folded && (
          <>
            <path
              d={`M${x - 13} ${y + ry - 7}q14 -11 26 0`}
              stroke="#885436"
              strokeWidth="4"
              fill="none"
            />
            <circle
              data-dough-grip="flap"
              cx={x}
              cy={rim(w, 0.5, folding).y}
              r={grip}
              fill="transparent"
            />
          </>
        )}
        {!ending &&
          !w.folded &&
          w.portions.map((p) => (
            <ellipse
              key={p.kind}
              data-dough-grip={p.kind}
              data-on-wrapper=""
              cx={p.x}
              cy={p.y}
              rx={grip}
              ry={grip}
              fill="transparent"
            />
          ))}
        {!ending && w.folded && !full && (
          <path
            data-dough-grip="rim"
            d={far}
            fill="none"
            stroke="transparent"
            strokeWidth={grip * 2}
          />
        )}
        {ending && (
          <path
            data-dough-grip="inspect"
            d={folding < 0.5 ? far + ' ' + near + 'Z' : far + 'Z'}
            fill="transparent"
            stroke="transparent"
            strokeWidth="7"
          />
        )}
        {!ending && w.folded && full && (
          <ellipse
            data-dough-grip="parcel"
            cx={x}
            cy={y - ry * 0.42}
            rx={rx * 0.82}
            ry={Math.max(grip, ry * 0.41)}
            fill="transparent"
          />
        )}
      </g>
      {!ending &&
        !w.folded &&
        foods.map((k) => {
          const p = rack[k],
            rest = held?.piece === k;
          return (
            <g key={k}>
              <ellipse
                cx={p.x}
                cy={p.y}
                rx="40"
                ry="31"
                fill="#74563c"
                opacity=".3"
              />
              {!rest && food(k, p, 63)}
              {!rest && k === 'pea' && !w.portions.length && (
                <g
                  pointerEvents="none"
                  transform={`translate(${p.x + 4} ${p.y + 3})`}
                >
                  <circle
                    data-dough-cue=""
                    r="12"
                    stroke="#67452b"
                    strokeWidth="5.6"
                    fill="none"
                  />
                  <circle r="12" stroke="#fff1b6" strokeWidth="3" fill="none" />
                  <path
                    d="M10 27L-3 5q-5-7-1-10t7 2l6 9q2-6 7-2 2-3 6 0 4 0 5 5l1 10-6 8z"
                    fill="#ffdfaa"
                    stroke="#795439"
                    strokeWidth="2.5"
                  />
                </g>
              )}
              <ellipse
                data-dough-grip={k}
                cx={p.x}
                cy={p.y}
                rx={Math.max(39, grip)}
                ry={Math.max(38, grip)}
                fill="transparent"
              />
            </g>
          );
        })}
      {!ending &&
        held &&
        foods.includes(held.piece as Food) &&
        (() => {
          const to = automaticSpot(w, held.piece as Food);
          return (
            <g pointerEvents="none" data-dough-target="">
              <path
                d={`M${held.at.x} ${held.at.y}L${to.x} ${to.y}`}
                fill="none"
                stroke="#66543a"
                strokeWidth="3"
                strokeDasharray="4 7"
              />
              <ellipse
                cx={to.x}
                cy={to.y}
                rx="25"
                ry="18"
                fill="none"
                stroke="#866638"
                strokeWidth="3"
              />
            </g>
          );
        })()}
      {!ending &&
        !w.folded &&
        held &&
        foods.includes(held.piece as Food) &&
        food(held.piece as Food, held.at, 55, 'carried')}
      {!ending && w.folded && !full && (
        <g pointerEvents="none">
          {Array.from({ length: 17 }, (_, j) => {
            const q = (j + 1) / 18,
              p = rim(w, q, 1);
            if (w.pinches.some((s) => Math.abs(s - q) <= halfPinch(w.stage)))
              return null;
            return (
              <circle key={j} cx={p.x} cy={p.y - 2} r="2" fill="#76553b" />
            );
          })}
        </g>
      )}
      {!ending && !w.folded && w.portions.length === servings(w.stage) && (
        <path
          pointerEvents="none"
          d={`M${x} ${rim(w, 0.5, folding).y - 4}v-20l-7 8m7-8 7 8`}
          fill="none"
          stroke="#725335"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
