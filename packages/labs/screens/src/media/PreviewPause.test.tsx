import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { PreviewPause } from '@ValenceLabs/screens/media/PreviewPause';

describe('PreviewPause', () => {
  it('pauses the preview and plays it again', async () => {
    render(<PreviewPause />);
    await userEvent.click(screen.getByRole('button', { name: 'Pause preview' }));
    await userEvent.click(screen.getByRole('button', { name: 'Play preview' }));
    expect(screen.getByRole('button', { name: 'Pause preview' })).toBeInTheDocument();
  });
});
