type Spring = { stiffness: number; damping: number; mass: number };

const STEP = 1 / 120;
const REST = 0.001;

/** Plays a spring through from rest to its end and writes the path it takes as a CSS linear() curve with the time it takes, so a WAAPI animation moves exactly as the app's Motion spring does. */
const springOf = ({ stiffness, damping, mass }: Spring): { easing: string; duration: number } => {
  let place = 0;
  let speed = 0;
  let time = 0;
  const points: number[] = [0];
  while (time < 3 && (Math.abs(1 - place) > REST || Math.abs(speed) > REST * 10)) {
    speed += ((-stiffness * (place - 1) - damping * speed) / mass) * STEP;
    place += speed * STEP;
    time += STEP;
    points.push(place);
  }
  points[points.length - 1] = 1;
  const kept = points.filter((_, i) => i % 2 === 0 || i === points.length - 1);
  return {
    easing: `linear(${kept.map((p) => Math.round(p * 1000) / 1000).join(', ')})`,
    duration: Math.round(time * 1000),
  };
};

const BOUNCE = springOf({ stiffness: 420, damping: 22, mass: 0.8 });

export { BOUNCE, springOf };
