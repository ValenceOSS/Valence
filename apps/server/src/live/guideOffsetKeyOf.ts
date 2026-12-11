import type { LiveGuideOffsetScope } from '@ValenceContracts/schemas/LiveGuideOffset';

/**
 * What a correction to a channel's guide is kept under, for the scope it was asked for: the channel
 * alone, every channel of its source, or every channel of its source reading the same guide.
 *
 * @param channel - The channel the correction was asked for from.
 * @param scope - How far it reaches.
 * @returns The key, or nothing where the channel reads no guide and the scope is its guide.
 */
const guideOffsetKeyOf = (
  channel: { id: string; sourceId: string; guideId: string | null },
  scope: LiveGuideOffsetScope,
): string | null => {
  switch (scope) {
    case 'channel':
      return channel.id;
    case 'source':
      return channel.sourceId;
    case 'guide':
      return channel.guideId === null ? null : `${channel.sourceId}\n${channel.guideId}`;
  }
};

export { guideOffsetKeyOf };
