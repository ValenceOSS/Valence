/** The house bounce curve and its length, read from the page's tokens, with the curve mirrored for closing. */
const bounce = () => {
  const cs = getComputedStyle(document.documentElement);
  const ease = cs.getPropertyValue('--bounce-ease').trim();
  const [x1 = 0.34, y1 = 1.56, x2 = 0.64, y2 = 1] = (ease.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  const dur = Number.parseFloat(cs.getPropertyValue('--bounce-dur')) * 1000 || 450;
  const flip = (n: number) => Math.round((1 - n) * 1000) / 1000;
  return {
    ease,
    mirrored: `cubic-bezier(${flip(x2)}, ${flip(y2)}, ${flip(x1)}, ${flip(y1)})`,
    dur,
  };
};

export { bounce };
