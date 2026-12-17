import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { AvatarGroup } from './AvatarGroup';

describe('AvatarGroup', () => {
  it('reads a row of faces as one group', () => {
    render(
      <AvatarGroup label="Watching now">
        <Avatar name="Ada" />
        <Avatar name="Grace" />
      </AvatarGroup>,
    );
    const group = screen.getByRole('group', { name: 'Watching now' });
    expect(group).toContainElement(screen.getByText('A'));
    expect(group).toContainElement(screen.getByText('G'));
  });
});
