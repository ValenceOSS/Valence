import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NOTIFICATION_EVENTS } from '@ValenceContracts/schemas/Notification';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import type * as Notifications from '@ValenceClient/notifications/fetchNotifications';
import { NotificationKinds } from './NotificationKinds';

const { settingsMock, chooseMock, mayRequestMock, isOwnerMock } = vi.hoisted(() => ({
  settingsMock: vi.fn(),
  chooseMock: vi.fn(),
  mayRequestMock: vi.fn(() => true),
  isOwnerMock: vi.fn(() => true),
}));

vi.mock('@ValenceClient/notifications/fetchNotifications', async (importOriginal) => ({
  ...(await importOriginal<typeof Notifications>()),
  fetchNotificationSettings: settingsMock,
}));

vi.mock('@ValenceClient/notifications/chooseNotificationPreference', () => ({
  chooseNotificationPreference: chooseMock,
}));

vi.mock('@ValenceClient/requests/useMayRequest', () => ({ useMayRequest: mayRequestMock }));

vi.mock('@ValenceClient/query/profileQueries', () => ({
  profileQueries: {
    watching: () => ({
      queryKey: ['profiles', 'watching'],
      queryFn: () => Promise.resolve({ isOwner: isOwnerMock() }),
    }),
  },
}));

beforeEach(() => {
  settingsMock.mockResolvedValue({
    preferences: NOTIFICATION_EVENTS.map((event) => ({
      event,
      inApp: event !== 'plugins.message',
      push: event !== 'plugins.message',
    })),
    pushPublicKey: '',
    wakesPhones: false,
  });
  chooseMock.mockReset();
  chooseMock.mockResolvedValue(true);
  mayRequestMock.mockReturnValue(true);
  isOwnerMock.mockReturnValue(true);
});

describe('NotificationKinds', () => {
  it('lists each kind of notification with whether it is on', async () => {
    renderInAShell(<NotificationKinds />);

    expect(await screen.findByRole('switch', { name: 'New in the library' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'From plugins' })).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Wrong PINs' })).toBeInTheDocument();
  });

  it('leaves out requests for whoever may not request, and wrong PINs for all but the owner', async () => {
    mayRequestMock.mockReturnValue(false);
    isOwnerMock.mockReturnValue(false);

    renderInAShell(<NotificationKinds />);

    await screen.findByRole('switch', { name: 'New in the library' });

    expect(screen.queryByRole('switch', { name: 'Requests ready' })).not.toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: 'Albums to request' })).not.toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: 'Wrong PINs' })).not.toBeInTheDocument();
  });

  it('turns one off everywhere at once', async () => {
    renderInAShell(<NotificationKinds />);

    await userEvent.click(await screen.findByRole('switch', { name: 'Downloads ready' }));

    expect(chooseMock).toHaveBeenCalledWith({
      event: 'downloads.ready',
      inApp: false,
      push: false,
    });
    expect(screen.getByRole('switch', { name: 'Downloads ready' })).not.toBeChecked();
  });

  it('puts the switch back where the server would not keep it', async () => {
    chooseMock.mockResolvedValue(false);

    renderInAShell(<NotificationKinds />);

    await userEvent.click(await screen.findByRole('switch', { name: 'Downloads ready' }));

    await waitFor(() => {
      expect(screen.getByRole('switch', { name: 'Downloads ready' })).toBeChecked();
    });
  });

  it('puts back only the switch whose save failed, keeping one changed after it', async () => {
    let refuse: (isKept: boolean) => void = () => undefined;

    chooseMock
      .mockReturnValueOnce(
        new Promise<boolean>((resolve) => {
          refuse = resolve;
        }),
      )
      .mockResolvedValueOnce(true);

    renderInAShell(<NotificationKinds />);

    await userEvent.click(await screen.findByRole('switch', { name: 'Downloads ready' }));
    await userEvent.click(screen.getByRole('switch', { name: 'New in the library' }));
    refuse(false);

    await waitFor(() => {
      expect(screen.getByRole('switch', { name: 'Downloads ready' })).toBeChecked();
    });
    expect(screen.getByRole('switch', { name: 'New in the library' })).not.toBeChecked();
  });

  it('shows the switches dimmed and fixed where what they choose among is off', async () => {
    renderInAShell(<NotificationKinds isDimmed />);

    expect(await screen.findByRole('switch', { name: 'New in the library' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(NotificationKinds.displayName).toBe('NotificationKinds');
  });
});
