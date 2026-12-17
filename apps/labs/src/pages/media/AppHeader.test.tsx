import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppHeader } from './AppHeader';

describe('AppHeader', () => {
  it('holds the quick actions', () => {
    render(<AppHeader place="home" />);
    expect(screen.getByRole('toolbar', { name: 'Quick actions' })).toBeInTheDocument();
  });
});
