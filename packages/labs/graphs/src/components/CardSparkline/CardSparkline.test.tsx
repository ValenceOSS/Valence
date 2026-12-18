import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CardSparkline } from './CardSparkline';

describe('CardSparkline', () => {
  it('draws recent readings, named', () => {
    render(<CardSparkline label="Recent readings" points={[1, 2, 3]} />);
    expect(screen.getByRole('img', { name: 'Recent readings' })).toBeInTheDocument();
  });
});
