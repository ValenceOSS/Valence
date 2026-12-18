import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ButtonSplit } from './ButtonSplit';

describe('ButtonSplit', () => {
  it('draws what it holds as it is', () => {
    render(<ButtonSplit label="Choose edition">1080p</ButtonSplit>);
    expect(screen.getByText('1080p')).toBeInTheDocument();
  });
});
