import { useEffect, useLayoutEffect, useRef } from 'react';

const STIFFNESS = 420;
const DAMPING = 28;
const MASS = 0.6;

/** Springs a 0 to 1 swell toward its target and calls draw on every frame it moves. */
const useSwell = (draw: (swell: number) => void) => {
  const state = useRef({ at: 0, speed: 0, target: 0, frame: 0, last: 0 });
  const drawRef = useRef(draw);
  useLayoutEffect(() => {
    drawRef.current = draw;
  });
  useEffect(() => () => cancelAnimationFrame(state.current.frame), []);
  const step = (now: number) => {
    const s = state.current;
    const dt = Math.min((now - s.last) / 1000, 1 / 30);
    s.last = now;
    s.speed += ((-STIFFNESS * (s.at - s.target) - DAMPING * s.speed) / MASS) * dt;
    s.at += s.speed * dt;
    const resting = Math.abs(s.at - s.target) < 0.001 && Math.abs(s.speed) < 0.001;
    if (resting) s.at = s.target;
    drawRef.current(s.at);
    s.frame = resting ? 0 : requestAnimationFrame(step);
  };
  const to = (target: number) => {
    const s = state.current;
    s.target = target;
    if (s.frame === 0) {
      s.last = performance.now();
      s.frame = requestAnimationFrame(step);
    }
  };
  return { to, now: () => state.current.at };
};

export { useSwell };
