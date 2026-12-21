import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HouseholdVignette } from './HouseholdVignette';

describe('HouseholdVignette', () => {
  it('shows the faces of a signed-in account, titled by whose it is', () => {
    render(<HouseholdVignette />);

    expect(screen.getAllByText('Maya’s profiles')[0]).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HouseholdVignette.displayName).toBe('HouseholdVignette');
  });
});
