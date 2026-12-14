import { sayVerbatim } from '@ValenceI18n/sayVerbatim';
import { render, userEvent } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchNotifications } from '@ValenceClient/notifications/fetchNotifications';
import { ANotificationsList } from './ANotificationsList';

jest.mock('@ValenceClient/notifications/fetchNotifications', () => ({
  ...jest.requireActual<object>('@ValenceClient/notifications/fetchNotifications'),
  fetchNotifications: jest.fn(),
  markNotificationsRead: jest.fn(() => Promise.resolve(true)),
  clearNotifications: jest.fn(() => Promise.resolve(0)),
}));

beforeEach(() => {
  installPlatform(aFakePlatform());
});

describe('ANotificationsList', () => {
  it('lists what the server has said, and opens what one is about', async () => {
    jest.mocked(fetchNotifications).mockResolvedValue({
      notifications: [
        {
          id: '00000000-0000-4000-8000-0000000000d1',
          event: 'media.added',
          title: sayVerbatim('Dune is here'),
          body: sayVerbatim('Added to Books.'),
          link: '/?book=dune',
          picture: null,
          createdAt: '2026-09-23T10:00:00.000Z',
          readAt: null,
        },
      ],
      unread: 1,
    });
    const onOpen = jest.fn();
    const drawn = await render(
      <ANotificationsList onOpen={onOpen} onJoin={jest.fn()} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    await userEvent.press(await drawn.findByRole('button', { name: 'Dune is here' }));

    expect(onOpen).toHaveBeenCalled();
  });

  it('says there is nothing new where there is nothing', async () => {
    jest.mocked(fetchNotifications).mockResolvedValue({ notifications: [], unread: 0 });

    const drawn = await render(
      <ANotificationsList onOpen={jest.fn()} onJoin={jest.fn()} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    expect(await drawn.findByText('No new notifications')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ANotificationsList.displayName).toBe('ANotificationsList');
  });
});
