import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AlbumCard } from './AlbumCard';

describe('AlbumCard', () => {
  it('names the album and opens it', () => {
    const onOpen = vi.fn();
    render(
      <AlbumCard
        title="Lisbon"
        covers={['/a.webp', '/b.webp', '/c.webp']}
        detail="48 items"
        onOpen={onOpen}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Lisbon/ }));
    expect(screen.getByText('48 items')).toBeInTheDocument();
    expect(onOpen).toHaveBeenCalled();
  });
});
