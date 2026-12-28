import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FaceTileRing } from './FaceTileRing';

describe('FaceTileRing', () => {
  it('holds the face it is given', () => {
    render(
      <FaceTileRing>
        <span>Amara</span>
      </FaceTileRing>,
    );

    expect(screen.getByText('Amara').closest('[data-slot="face-tile-ring"]')).not.toBeNull();
  });

  it('lights its band on the face being pointed at', () => {
    render(
      <FaceTileRing isLit>
        <span>Amara</span>
      </FaceTileRing>,
    );

    expect(screen.getByText('Amara').closest('[data-slot="face-tile-ring"]')).toHaveAttribute(
      'data-lit',
    );
  });
});
