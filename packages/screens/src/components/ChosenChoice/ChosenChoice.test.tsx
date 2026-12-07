import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChosenChoice } from './ChosenChoice';

describe('ChosenChoice', () => {
  it('says what was chosen and what it is for', () => {
    render(<ChosenChoice label="Audible" about="Audiobooks as Audible sells them." lead={null} />);

    expect(screen.getByText('Audible')).toBeInTheDocument();
    expect(screen.getByText('Audiobooks as Audible sells them.')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ChosenChoice.displayName).toBe('ChosenChoice');
  });
});
