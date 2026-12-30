import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ChoiceTilePage } from './ChoiceTilePage';

describe('ChoiceTilePage', () => {
  it('draws the tiles, and takes the picture away from its corner', async () => {
    render(<ChoiceTilePage />);

    expect(screen.getByRole('button', { name: 'Choose GIF' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Remove picture' }));

    expect(screen.queryByRole('button', { name: 'Remove picture' })).not.toBeInTheDocument();
  });
});
