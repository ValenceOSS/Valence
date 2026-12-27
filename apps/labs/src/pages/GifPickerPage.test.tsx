import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { GifPickerPage } from './GifPickerPage';

describe('GifPickerPage', () => {
  it('opens a category and chooses a GIF from it', async () => {
    render(<GifPickerPage />);

    await userEvent.click(screen.getByRole('button', { name: 'Dune' }));
    await userEvent.click(screen.getByRole('button', { name: 'Dune' }));

    expect(screen.getByText('Chosen: Dune')).toBeInTheDocument();
  });
});
