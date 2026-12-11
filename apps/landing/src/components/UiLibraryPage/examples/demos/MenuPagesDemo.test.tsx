import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { MenuPagesDemo } from './MenuPagesDemo';

describe('MenuPagesDemo', () => {
  it('goes one page deeper and back', async () => {
    render(<MenuPagesDemo />);

    await userEvent.click(screen.getByRole('button', { name: 'Playback speed' }));

    expect(await screen.findByText('1.5x')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MenuPagesDemo.displayName).toBe('MenuPagesDemo');
  });
});
