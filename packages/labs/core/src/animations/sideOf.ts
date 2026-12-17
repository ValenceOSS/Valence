type Side = 'top' | 'bottom' | 'left' | 'right';

/** Which side of its trigger a popup opened on. */
const sideOf = (m: DOMRect, r: DOMRect): Side => {
  if (m.top >= r.bottom - 2) return 'bottom';
  if (m.bottom <= r.top + 2) return 'top';
  if (m.left >= r.right - 8) return 'right';
  return 'left';
};

export { sideOf };
