import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StyledNamePage } from './StyledNamePage';

describe('StyledNamePage', () => {
  it('writes a name in each style', () => {
    render(<StyledNamePage />);

    expect(screen.getAllByText('One colour')[0]).toHaveStyle({ color: '#3ac2e8' });
    expect(screen.getAllByText('Gradient')[0]).toHaveStyle({ color: 'rgba(0, 0, 0, 0)' });
  });
});
