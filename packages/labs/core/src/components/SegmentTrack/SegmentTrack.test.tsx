import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SegmentTrack } from './SegmentTrack';

describe('SegmentTrack', () => {
  it('names the row it holds', () => {
    render(
      <SegmentTrack label="Order">
        <span>Recently added</span>
      </SegmentTrack>,
    );
    expect(screen.getByRole('group', { name: 'Order' })).toHaveTextContent('Recently added');
  });
});
