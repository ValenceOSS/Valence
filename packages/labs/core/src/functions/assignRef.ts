import type { Ref } from 'react';

/** Hands an element to a ref, whether it is a callback ref or an object ref. */
const assignRef = <T>(ref: Ref<T> | undefined, value: T | null) => {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
};

export { assignRef };
