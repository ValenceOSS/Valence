/** Whether a popup covers its trigger rather than sitting beside it. */
const overlaps = (m: DOMRect, r: DOMRect) =>
  m.top < r.bottom - 2 && m.bottom > r.top + 2 && m.left < r.right && m.right > r.left;

export { overlaps };
