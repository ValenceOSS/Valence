import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NOTIFICATION_EVENTS } from '@ValenceContracts/schemas/Notification';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import type * as Notifications from '@ValenceClient/notifications/fetchNotifications';
import { areDeviceNoticesOn } from '@ValenceClient/notifications/deviceNotices';
import { DesktopNotificationsPanel } from './DesktopNotificationsPanel';

const { settingsMock } = vi.hoisted(() => ({ settingsMock: vi.fn() }));

vi.mock('@ValenceClient/notifications/fetchNotifications', async (importOriginal) => ({
  ...(await importOriginal<typeof Notifications>()),
  fetchNotificationSettings: settingsMock,
}));

beforeEach(() => {
  settingsMock.mockResolvedValue({
    preferences: NOTIFICATION_EVENTS.map((event) => ({ event, inApp: true, push: true })),
    pushPublicKey: '',
    wakesPhones: false,
  });
});

describe('DesktopNotificationsPanel', () => {
  it('dims the kinds while this computer shows no notices, and wakes them when it does', async () => {
    renderInAShell(<DesktopNotificationsPanel />);

    const kind = await screen.findByRole('switch', { name: 'New in the library' });
    const desktop = screen.getByRole('switch', { name: 'Desktop notifications' });

    expect(kind).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(desktop);

    expect(screen.getByRole('switch', { name: 'New in the library' })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(areDeviceNoticesOn()).toBe(true);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DesktopNotificationsPanel.displayName).toBe('DesktopNotificationsPanel');
  });
});
