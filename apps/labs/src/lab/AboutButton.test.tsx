import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AboutButton } from './AboutButton';

describe('AboutButton', () => {
  it('is named for what it explains', () => {
    render(<AboutButton what="memory" />);
    expect(screen.getByRole('button', { name: 'About memory' })).toBeInTheDocument();
  });
});
