import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FeedRowPage } from './FeedRowPage';

describe('FeedRowPage', () => {
  it('draws a read and an unread notification', () => {
    render(<FeedRowPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Dune: Part Two is here/u })).toHaveAttribute(
      'data-unread',
    );
    expect(screen.getByRole('button', { name: /Your request was approved/u })).not.toHaveAttribute(
      'data-unread',
    );
  });
});
