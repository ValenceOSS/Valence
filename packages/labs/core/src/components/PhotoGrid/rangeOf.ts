/** Every id from one to the other in the order given, whichever comes first. */
const rangeOf = (order: readonly string[], from: string, to: string): string[] => {
  const [a, b] = [order.indexOf(from), order.indexOf(to)];
  if (a === -1 || b === -1) return [to];
  return order.slice(Math.min(a, b), Math.max(a, b) + 1);
};

export { rangeOf };
