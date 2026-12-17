const bounce = () => {
  const cs = getComputedStyle(document.documentElement);
  const ease = cs.getPropertyValue('--bounce-ease').trim();
  const [x1 = 0.34, y1 = 1.56, x2 = 0.64, y2 = 1] = (ease.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  const dur = Number.parseFloat(cs.getPropertyValue('--bounce-dur')) * 1000 || 450;
  return { ease, mirrored: `cubic-bezier(${1 - x2}, ${1 - y2}, ${1 - x1}, ${1 - y1})`, dur };
};

export { bounce };
