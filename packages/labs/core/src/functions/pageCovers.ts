const pageCovers: { count: number; listeners: Set<() => void> } = {
  count: 0,
  listeners: new Set(),
};

export { pageCovers };
