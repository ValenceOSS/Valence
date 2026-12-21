import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PhotoGrid } from './PhotoGrid';

const GROUPS = [
  {
    id: 'sat',
    title: 'Saturday 14 June',
    place: 'Lisbon',
    month: 'June',
    year: '2025',
    photos: [{ id: 'a', src: '/a.webp', width: 640, height: 427, alt: 'Raspberries' }],
  },
];

describe('PhotoGrid', () => {
  it('names the library it scrolls through', () => {
    render(<PhotoGrid groups={GROUPS} label="Library" />);
    expect(screen.getByRole('region', { name: 'Library' })).toBeInTheDocument();
  });

  it('floats up a bar of actions once photos are ticked', () => {
    render(
      <PhotoGrid
        groups={GROUPS}
        selected={new Set(['a'])}
        onSelectedChange={() => undefined}
        actions={<button type="button">Share</button>}
      />,
    );
    expect(screen.getByRole('toolbar', { name: '1 selected' })).toBeInTheDocument();
  });
});
