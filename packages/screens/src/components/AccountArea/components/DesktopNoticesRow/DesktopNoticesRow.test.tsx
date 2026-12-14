import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DesktopNoticesRow } from './DesktopNoticesRow';

describe('DesktopNoticesRow', () => {
  it('shows whether this computer puts notices up', () => {
    render(<DesktopNoticesRow isOn onToggle={vi.fn()} />);

    expect(screen.getByRole('switch', { name: 'Desktop notifications' })).toBeChecked();
  });

  it('says when its switch is pressed', async () => {
    const onToggle = vi.fn();

    render(<DesktopNoticesRow isOn={false} onToggle={onToggle} />);

    await userEvent.click(screen.getByRole('switch', { name: 'Desktop notifications' }));

    expect(onToggle).toHaveBeenCalledOnce();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DesktopNoticesRow.displayName).toBe('DesktopNoticesRow');
  });
});
