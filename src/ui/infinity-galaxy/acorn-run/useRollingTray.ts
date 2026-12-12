import { useEffect, useRef, useState } from 'react';
import { advance, flat, lean, pulse, start } from './rolling';
import type { Ball, Friend, Point } from './rolling';

export function useRollingTray(motion: boolean, visited: Friend | null) {
  const [ball, setBall] = useState(start),
    [tilt, setTilt] = useState(flat),
    [running, setRunning] = useState(false);
  const live = useRef(ball),
    force = useRef(flat),
    frame = useRef(0);
  const grip = useRef<{ at: Point; time: number; lastTilt: Point } | null>(
    null,
  );
  function paint(value: Ball) {
    live.current = value;
    setBall(value);
  }
  function point(value: Point) {
    force.current = value;
    setTilt(value);
  }
  function stop() {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    setRunning(false);
    point(flat);
  }
  useEffect(() => {
    // A changed device preference can interrupt a held tilt or an animated pulse.
    const settle = requestAnimationFrame(() => {
      if (!frame.current && !grip.current) {
        force.current = flat;
        setTilt(flat);
        setRunning(false);
      }
    });
    return () => {
      cancelAnimationFrame(settle);
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      grip.current = null;
    };
  }, [motion, visited]);
  function reset() {
    grip.current = null;
    stop();
    paint(start());
  }
  function clock(draw: (dt: number) => boolean) {
    cancelAnimationFrame(frame.current);
    setRunning(true);
    let time = performance.now();
    const update = (now: number) => {
      const dt = Math.max(0.001, Math.min(0.045, (now - time) / 1000));
      time = now;
      if (draw(dt)) frame.current = requestAnimationFrame(update);
      else stop();
    };
    frame.current = requestAnimationFrame(update);
  }
  function nudge(direction: Point) {
    if (live.current.goal) return;
    const origin = live.current;
    grip.current = null;
    stop();
    if (!motion) {
      paint(pulse(origin, direction, visited));
      return;
    }
    let spent = 0;
    clock((dt) => {
      const end = Math.min(1.5, spent + dt * 3.35);
      const inclined = Math.max(0, Math.min(0.32, end) - Math.min(0.32, spent));
      const coasting = end - spent - inclined;
      let next = advance(live.current, direction, inclined, visited);
      if (coasting > 0) next = advance(next, flat, coasting, visited);
      point(end < 0.32 ? direction : flat);
      paint(next);
      spent = end;
      return !next.goal && end < 1.5;
    });
  }
  function grab(at: Point) {
    if (live.current.goal) return;
    stop();
    grip.current = { at, time: performance.now(), lastTilt: flat };
    if (motion)
      clock((dt) => {
        const next = advance(live.current, force.current, dt, visited);
        paint(next);
        return (
          !next.goal && (!!grip.current || Math.hypot(next.vx, next.vy) > 0)
        );
      });
  }
  function steer(at: Point) {
    const holding = grip.current;
    if (!holding || live.current.goal) return;
    const tilt = lean((at.x - holding.at.x) / 55, (at.y - holding.at.y) / 55);
    if (Math.hypot(tilt.x, tilt.y) > 0.12) holding.lastTilt = tilt;
    point(tilt);
  }
  function release(cancel = false) {
    const holding = grip.current;
    if (!holding) return;
    grip.current = null;
    point(flat);
    if (live.current.goal || cancel) return;
    if (
      (!motion || performance.now() - holding.time < 150) &&
      Math.hypot(holding.lastTilt.x, holding.lastTilt.y) > 0.12
    )
      nudge(holding.lastTilt);
  }
  return { ball, tilt, running, reset, nudge, grab, steer, release };
}
