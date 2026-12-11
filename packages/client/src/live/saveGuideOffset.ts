import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import { LiveGuideOffsetAnswerSchema } from '@ValenceContracts/schemas/LiveGuideOffset';
import type { LiveGuideOffsetScope } from '@ValenceContracts/schemas/LiveGuideOffset';

/**
 * Moves a channel's guide earlier or later, for that channel alone, every channel of its source, or
 * every channel reading the same guide, so what it says is on lines up with what is.
 *
 * @param channelId - The channel asked from.
 * @param scope - How far the correction reaches.
 * @param minutes - How many minutes to move it by in all, nought to take the correction away.
 * @returns How far the channel's guide is moved now, or nothing where it could not be kept.
 */
const saveGuideOffset = async (
  channelId: string,
  scope: LiveGuideOffsetScope,
  minutes: number,
): Promise<number | null> => {
  const response = await fetch(`/api/live/channels/${encodeURIComponent(channelId)}/guide-offset`, {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ scope, minutes }),
  }).catch(() => null);

  if (response === null || !response.ok) {
    return null;
  }

  const read = LiveGuideOffsetAnswerSchema.safeParse(
    await response
      .json()
      .then((value) => JsonValueSchema.parse(value))
      .catch(() => null),
  );

  return read.success ? read.data.minutes : null;
};

export { saveGuideOffset };
