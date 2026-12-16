import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FaceRing } from './FaceRing';

describe('FaceRing', () => {
  it('holds a face inside its ring, at the size it is given', () => {
    render(
      <FaceRing className="size-28">
        <span>Sam</span>
      </FaceRing>,
    );

    const ring = screen.getByText('Sam').parentElement;

    expect(ring).toHaveClass('rounded-full', 'size-28');
  });
});
