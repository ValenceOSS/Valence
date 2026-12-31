import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchPreRoll } from "@ValenceClient/playback/fetchPreRoll";
import type { PreRollMoment } from "@ValenceContracts/schemas/PreRoll";

type PreRollStep =
  | { kind: "asking" }
  | { kind: "none" }
  | { kind: "clip"; address: string; isSkippable: boolean; onDone: () => void };

/**
 * The clips that play around a title at one moment, one after another: asked of the server once the
 * moment is known, and played once — skipped or ended, they are not asked for again until another
 * title or moment has had its own.
 *
 * @param mediaId - The title, where one is.
 * @param moment - When this is, or nothing where no clip may play at all, such as in a watch party
 *   or when resuming part way through.
 * @returns What to do: wait for the answer, play a clip, or nothing.
 */
const usePreRoll = (mediaId: string | null, moment: PreRollMoment | null): PreRollStep => {
  const key = mediaId === null || moment === null ? null : `${moment}:${mediaId}`;
  const [reached, setReached] = useState<{ key: string; index: number } | null>(null);
  const index = reached !== null && reached.key === key ? reached.index : 0;
  const [finished, setFinished] = useState<string | null>(null);
  const isAsking = key !== null && finished !== key;
  const asked = useQuery({
    queryKey: ["preRoll", moment, mediaId],
    queryFn: () => (mediaId === null || moment === null ? [] : fetchPreRoll(mediaId, moment)),
    enabled: isAsking,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
    retry: false,
  });
  const clips = asked.data;
  const clip = clips?.[index];
  const isUsedUp = isAsking && clips !== undefined && clip === undefined;

  useEffect(() => {
    if (isUsedUp) {
      setFinished(key);
    }
  }, [isUsedUp, key]);

  const onDone = useCallback(() => {
    if (key !== null) {
      setReached({ key, index: index + 1 });
    }
  }, [key, index]);

  if (!isAsking) {
    return { kind: "none" };
  }

  if (asked.isPending) {
    return { kind: "asking" };
  }

  return clip === undefined
    ? { kind: "none" }
    : { kind: "clip", address: clip.address, isSkippable: clip.isSkippable, onDone };
};

export type { PreRollStep };

export { usePreRoll };
