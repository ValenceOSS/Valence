import type { DiskAnswers } from '@ValenceServer/sources/createDiskAnswers';

/**
 * Keeps one kind of answer on disk under a name of its own, so answers of different kinds given
 * the same key, such as a catalogue identifier, never take each other's place.
 *
 * @param prefix - What this kind of answer is called.
 * @param answers - Where answers are kept.
 * @returns Where this kind of answer is kept.
 */
const answersUnder = (prefix: string, answers: DiskAnswers): DiskAnswers => ({
  read: (key, livesForMs) => answers.read(`${prefix}:${key}`, livesForMs),
  write: (key, value) => answers.write(`${prefix}:${key}`, value),
  sweep: (olderThanMs) => answers.sweep(olderThanMs),
});

export { answersUnder };
