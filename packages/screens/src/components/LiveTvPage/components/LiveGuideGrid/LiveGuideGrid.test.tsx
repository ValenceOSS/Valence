import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { aLiveChannel } from '@ValenceClient/testing/aLiveChannel';
import { LiveGuideGrid } from '@ValenceScreens/components/LiveTvPage/components/LiveGuideGrid/LiveGuideGrid';

const HOUR_MS = 60 * 60 * 1000;

const KEPT = aLiveChannel({
  id: '00000000-0000-4000-8000-00000000c001',
  name: 'News 24',
  archiveDays: 3,
});

const LIVE_ONLY = aLiveChannel({ id: '00000000-0000-4000-8000-00000000c002', name: 'Film Four' });

describe('LiveGuideGrid', () => {
  it('offers a way to the earlier programmes of a channel that keeps them, without playing it', () => {
    const now = Date.now();
    const onChoose = vi.fn();
    const onCatchUp = vi.fn();

    render(
      <LiveGuideGrid
        channels={[KEPT, LIVE_ONLY]}
        programmes={[]}
        from={now}
        until={now + 2 * HOUR_MS}
        now={now}
        chosenId={null}
        onChoose={onChoose}
        onToggleFavourite={vi.fn()}
        onCatchUp={onCatchUp}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'News 24 – Catch up' }));

    expect(onCatchUp).toHaveBeenCalledWith(KEPT.id);
    expect(onChoose).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Film Four – Catch up' })).not.toBeInTheDocument();
  });
});
