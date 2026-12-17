import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AvatarCount } from './AvatarCount';

describe('AvatarCount', () => {
  it('says how many more there are', () => {
    render(<AvatarCount count={4} label="4 more people" />);
    expect(screen.getByText('+4')).toBeInTheDocument();
    expect(screen.getByLabelText('4 more people')).toBeInTheDocument();
  });
});
