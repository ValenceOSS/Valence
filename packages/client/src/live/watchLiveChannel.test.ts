import { describe, expect, it, vi } from 'vitest';
import { watchLiveChannel } from '@ValenceClient/live/watchLiveChannel';
import { LiveStreamSchema } from '@ValenceContracts/schemas/LiveTv';

const sendToLiveTv = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/live/sendToLiveTv', () => ({ sendToLiveTv }));

describe('watchLiveChannel', () => {
  it('asks for the channel it names, with nothing more where nothing played before', async () => {
    sendToLiveTv.mockResolvedValue({ value: null, refusal: null });

    await watchLiveChannel('a channel/1');

    expect(sendToLiveTv).toHaveBeenLastCalledWith(
      '/channels/a%20channel%2F1/watch',
      'POST',
      LiveStreamSchema,
      undefined,
    );
  });

  it('names what this player was playing before, so its stream can be handed over', async () => {
    sendToLiveTv.mockResolvedValue({ value: null, refusal: null });

    await watchLiveChannel('two', { channelId: 'one' });

    expect(sendToLiveTv).toHaveBeenLastCalledWith('/channels/two/watch', 'POST', LiveStreamSchema, {
      leaving: { channelId: 'one' },
    });
  });
});
