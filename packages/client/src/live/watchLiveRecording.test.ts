import { describe, expect, it, vi } from 'vitest';
import { watchLiveRecording } from '@ValenceClient/live/watchLiveRecording';
import { LiveStreamSchema } from '@ValenceContracts/schemas/LiveTv';

const sendToLiveTv = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/live/sendToLiveTv', () => ({ sendToLiveTv }));

describe('watchLiveRecording', () => {
  it('asks for the programme from its start to its end on the channel it names', async () => {
    sendToLiveTv.mockResolvedValue({ value: null, refusal: null });

    await watchLiveRecording('a channel/1', {
      startsAt: '2026-12-04T10:00:00.000Z',
      endsAt: '2026-12-04T11:00:00.000Z',
    });

    expect(sendToLiveTv).toHaveBeenCalledWith(
      '/channels/a%20channel%2F1/recordings/watch',
      'POST',
      LiveStreamSchema,
      {
        startsAt: '2026-12-04T10:00:00.000Z',
        endsAt: '2026-12-04T11:00:00.000Z',
        leaving: null,
      },
    );
  });
});
