import { GONE_FROM_THE_LIBRARY } from "@ValenceContracts/constants/GONE_FROM_THE_LIBRARY";
import type { MediaRequest, RequestItem } from "@ValenceContracts/schemas/MediaRequest";

/**
 * Whether a request, or one thing it waits for, is marked failed only because what it had in the
 * library has left it, as when its files were deleted from the disk, rather than because fetching
 * it went wrong.
 *
 * @param standing - The request, or the film, episode or album.
 * @returns Whether it was here and is gone.
 */
const isGoneFromTheLibrary = ({
  state,
  problem,
}: Pick<MediaRequest | RequestItem, "state" | "problem">): boolean =>
  state === "failed" && problem?.code === GONE_FROM_THE_LIBRARY.code;

export { isGoneFromTheLibrary };
