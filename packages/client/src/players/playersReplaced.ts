const listeners = new Set<() => void>();

let isTelling = false;

const playersReplaced = {
  tell: (): void => {
    if (isTelling) {
      return;
    }

    isTelling = true;
    queueMicrotask(() => {
      isTelling = false;
      listeners.forEach((listener) => {
        listener();
      });
    });
  },
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  },
};

export { playersReplaced };
