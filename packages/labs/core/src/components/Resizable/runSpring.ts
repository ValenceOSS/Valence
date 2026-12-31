import type { Spring, SpringRun } from "@ValenceLabs/core/components/Resizable/Resizable.types";

/** Moves a number to a target on a spring, frame by frame, carrying any velocity it already had, and says when it has come to rest. */
const runSpring = (
  from: number,
  to: number,
  spring: Spring,
  onFrame: (value: number) => void,
  velocity = 0,
): SpringRun => {
  const mass = spring.mass ?? 1;
  let value = from;
  let speed = velocity;
  let frame = 0;
  let last = performance.now();
  let finish: (rested: boolean) => void = () => undefined;
  const done = new Promise<boolean>((resolve) => {
    finish = resolve;
  });
  const step = (now: number) => {
    let left = Math.min(64, now - last) / 1000;
    last = now;
    while (left > 0) {
      const dt = Math.min(left, 1 / 240);
      speed += ((-spring.stiffness * (value - to) - spring.damping * speed) / mass) * dt;
      value += speed * dt;
      left -= dt;
    }
    if (Math.abs(speed) < 0.5 && Math.abs(value - to) < 0.3) {
      onFrame(to);
      finish(true);
      return;
    }
    onFrame(value);
    frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return {
    stop: () => {
      cancelAnimationFrame(frame);
      finish(false);
    },
    done,
  };
};

export { runSpring };
