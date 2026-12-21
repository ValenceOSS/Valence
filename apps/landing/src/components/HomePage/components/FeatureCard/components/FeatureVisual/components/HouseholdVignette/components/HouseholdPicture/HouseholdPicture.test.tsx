import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HouseholdPicture } from './HouseholdPicture';

describe('HouseholdPicture', () => {
  it('titles the faces by whose account they are on', () => {
    render(<HouseholdPicture />);

    expect(screen.getByText('Maya’s profiles')).toBeInTheDocument();
  });

  it('marks the face kept behind a PIN, as the app does', () => {
    render(<HouseholdPicture />);

    expect(screen.getAllByLabelText('Has a PIN')).toHaveLength(1);
    expect(screen.getByText('M')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HouseholdPicture.displayName).toBe('HouseholdPicture');
  });
});
