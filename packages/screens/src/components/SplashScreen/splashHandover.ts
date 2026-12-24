const splashHandover: { failing: number; waiting: number; listeners: Set<() => void> } = {
  failing: 0,
  waiting: 0,
  listeners: new Set(),
};

export { splashHandover };
