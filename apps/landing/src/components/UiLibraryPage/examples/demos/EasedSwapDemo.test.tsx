import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { EasedSwapDemo } from './EasedSwapDemo';

describe('EasedSwapDemo', () => {
  it('swaps the button for its form, and back', async () => {
    render(<EasedSwapDemo />);

    await userEvent.click(screen.getByRole('button', { name: 'Add somebody' }));

    expect(await screen.findByRole('textbox', { name: 'Name' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(await screen.findByRole('button', { name: 'Add somebody' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(EasedSwapDemo.displayName).toBe('EasedSwapDemo');
  });
});
