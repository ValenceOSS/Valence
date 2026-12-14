import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { SessionUser } from '@ValenceContracts/schemas/Session';
import { SignInRows } from './SignInRows';

const USER: SessionUser = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Dan',
  username: 'dan',
  email: 'dan@valence.local',
  emailVerified: true,
};

describe('SignInRows', () => {
  it('shows the username and email the account signs in with, with nothing to change them', () => {
    render(<SignInRows user={USER} />);

    expect(screen.getByText('dan')).toBeInTheDocument();
    expect(screen.getByText('dan@valence.local')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('leaves out a detail the account does not have', () => {
    render(<SignInRows user={{ ...USER, email: null }} />);

    expect(screen.getByText('Username')).toBeInTheDocument();
    expect(screen.queryByText('Email')).not.toBeInTheDocument();
  });

  it('names itself for React DevTools', () => {
    expect(SignInRows.displayName).toBe('SignInRows');
  });
});
