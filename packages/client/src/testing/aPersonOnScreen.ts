import type { PersonOnScreen } from '@ValenceContracts/schemas/OnScreen';

/**
 * Somebody seen in a scene, numbered so several can be told apart.
 *
 * @param personId - Which person.
 * @param overrides - Anything about them that matters to the test.
 * @returns The person.
 */
const aPersonOnScreen = (
  personId: number,
  overrides: Partial<PersonOnScreen> = {},
): PersonOnScreen => ({
  personId,
  name: `Person ${personId.toString()}`,
  role: `Part ${personId.toString()}`,
  imageUrl: null,
  appearances: [{ startSeconds: 0, endSeconds: 60 }],
  ...overrides,
});

export { aPersonOnScreen };
