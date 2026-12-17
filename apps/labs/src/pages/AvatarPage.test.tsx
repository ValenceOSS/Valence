import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AvatarPage } from './AvatarPage';

describe('AvatarPage', () => {
  it('draws its sections', () => {
    render(<AvatarPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
