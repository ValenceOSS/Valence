import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HomeScreen } from './HomeScreen';

describe('HomeScreen', () => {
  it('draws the rails and holds what it is given', () => {
    render(<HomeScreen>Over the top</HomeScreen>);
    expect(screen.getByRole('region', { name: 'Recently added' })).toBeInTheDocument();
    expect(screen.getByText('Over the top')).toBeInTheDocument();
  });
});
