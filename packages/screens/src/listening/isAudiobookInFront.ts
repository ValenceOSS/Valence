import type { FrontPlayer } from "@ValenceScreens/listening/frontPlayer";

/**
 * Whether the foot of the page belongs to the audiobook rather than the music: there has to be a
 * book open, and then it is the book's unless the music was started after it and has something to
 * show. Only one bar is drawn at a time, so the two never stack.
 *
 * @param hasBook - Whether an audiobook is open.
 * @param isMusicIdle - Whether the music has nothing to show.
 * @param front - Which player was started last.
 * @returns Whether the audiobook's bar is the one to draw.
 */
const isAudiobookInFront = (hasBook: boolean, isMusicIdle: boolean, front: FrontPlayer): boolean =>
  hasBook && (isMusicIdle || front !== "music");

export { isAudiobookInFront };
