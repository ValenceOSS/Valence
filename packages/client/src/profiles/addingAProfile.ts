import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();

let isAsked = false;

/**
 * Says whether somebody has asked, from outside the account's profiles, to add a profile, so the
 * profiles open on the way to add one.
 *
 * @param next - Whether they have.
 */
const setAddingAProfile = (next: boolean): void => {
  isAsked = next;

  for (const listener of listeners) {
    listener();
  }
};

/**
 * Follows whether somebody has asked, from outside the account's profiles, to add a profile.
 *
 * @returns Whether they have, and it has not yet been answered.
 */
const useAddingAProfile = (): boolean =>
  useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);

      return () => {
        listeners.delete(onChange);
      };
    },
    () => isAsked,
  );

export { setAddingAProfile, useAddingAProfile };
