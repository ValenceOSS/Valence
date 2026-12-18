import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PreviewCardStill } from './PreviewCardStill';

describe('PreviewCardStill', () => {
  it('shows a still with words over it', () => {
    render(
      <PreviewCardStill src="/heat.jpg" alt="Heat">
        Now playing
      </PreviewCardStill>,
    );
    expect(screen.getByRole('img', { name: 'Heat' })).toHaveAttribute('src', '/heat.jpg');
    expect(screen.getByText('Now playing')).toBeInTheDocument();
  });
});
