import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TickRail } from './TickRail';

const sections = [
  { id: 'general', title: 'General' },
  { id: 'playback', title: 'Playback' },
];

describe('TickRail', () => {
  it('marks the section in view and jumps to another', async () => {
    const onSelect = vi.fn();
    render(
      <TickRail label="On this page" sections={sections} current="general" onSelect={onSelect} />,
    );
    expect(screen.getByRole('navigation', { name: 'On this page' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'General' })).toHaveAttribute(
      'aria-current',
      'location',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Playback' }));
    expect(onSelect).toHaveBeenCalledWith('playback');
  });
});
