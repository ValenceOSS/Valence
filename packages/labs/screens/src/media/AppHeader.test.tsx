import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppHeader } from '@ValenceLabs/screens/media/AppHeader';
import { HOME } from '@ValenceLabs/screens/testing/HOME';

describe('AppHeader', () => {
  it('holds the places, the quick actions and the profile', () => {
    render(
      <AppHeader
        place="home"
        href={HOME.href}
        profile={HOME.profile}
        downloading={2}
        unread={14}
      />,
    );
    expect(screen.getByRole('navigation', { name: 'Places' })).toBeInTheDocument();
    expect(screen.getByRole('toolbar', { name: 'Quick actions' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sam/u })).toBeInTheDocument();
  });
});
