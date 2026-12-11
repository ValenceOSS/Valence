import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MusicPanelEdge } from './MusicPanelEdge';

describe('MusicPanelEdge', () => {
  it('opens the side panel from the arrow at the edge', async () => {
    const onOpen = vi.fn();

    render(<MusicPanelEdge label="Open Lyrics" onOpen={onOpen} />);

    await userEvent.click(screen.getByRole('button', { name: 'Open Lyrics' }));

    expect(onOpen).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MusicPanelEdge.displayName).toBe('MusicPanelEdge');
  });
});
