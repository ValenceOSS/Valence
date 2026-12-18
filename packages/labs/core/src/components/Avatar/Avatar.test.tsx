import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from './Avatar';

describe('Avatar', () => {
  it('shows initials until there is a picture', () => {
    render(<Avatar name="Ada Lovelace" />);
    expect(screen.getByText('AL')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toBeInTheDocument();
  });

  it('takes its own initials and colour', () => {
    render(<Avatar name="Server" initials="S1" colour="#ff0000" />);
    expect(screen.getByText('S1')).toBeInTheDocument();
  });

  it('says its status and count', () => {
    render(
      <Avatar name="Ada" status="online" statusLabel="Online" count={3} countLabel="3 unread" />,
    );
    expect(screen.getByRole('img', { name: 'Ada, Online, 3 unread' })).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });
});
