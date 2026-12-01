let raised: readonly string[] = [];

const listeners = new Set<() => void>();

const grownCards = {
  raise: (holders: readonly string[]): void => {
    raised = holders;
    listeners.forEach((listener) => {
      listener();
    });
  },
  isRaised: (holder: string): boolean => raised.includes(holder),
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  },
};

export { grownCards };
