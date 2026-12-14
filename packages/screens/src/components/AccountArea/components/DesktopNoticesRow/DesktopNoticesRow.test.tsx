import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  areDeviceNoticesOn,
  chooseDeviceNotices,
} from '@ValenceClient/notifications/deviceNotices';
import { DesktopNoticesRow } from './DesktopNoticesRow';

describe('DesktopNoticesRow', () => {
  it('turns this computer’s notices on the moment its switch is pressed', async () => {
    const user = userEvent.setup();

    render(<DesktopNoticesRow />);

    const notices = screen.getByRole('switch', { name: 'Desktop notifications' });

    expect(notices).not.toBeChecked();

    await user.click(notices);

    expect(areDeviceNoticesOn()).toBe(true);
    expect(notices).toBeChecked();
  });

  it('turns them off again where they were on', async () => {
    const user = userEvent.setup();

    chooseDeviceNotices(true);
    render(<DesktopNoticesRow />);

    const notices = screen.getByRole('switch', { name: 'Desktop notifications' });

    expect(notices).toBeChecked();

    await user.click(notices);

    expect(areDeviceNoticesOn()).toBe(false);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DesktopNoticesRow.displayName).toBe('DesktopNoticesRow');
  });
});
