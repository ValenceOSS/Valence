import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ButtonContainer } from './ButtonContainer';

describe('ButtonContainer', () => {
  it('draws what it holds as it is', () => {
    render(<ButtonContainer>Play</ButtonContainer>);
    expect(screen.getByText('Play')).toBeInTheDocument();
  });
});
