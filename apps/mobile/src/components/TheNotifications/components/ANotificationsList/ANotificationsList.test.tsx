import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { render, userEvent } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchNotifications } from '@ValenceClient/notifications/fetchNotifications';
import { useWatchingMay } from '@ValenceClient/profiles/useWatchingMay';
import { ANotificationsList } from './ANotificationsList';

jest.mock('@ValenceClient/notifications/fetchNotifications', () => ({
  ...jest.requireActual<object>('@ValenceClient/notifications/fetchNotifications'),
  fetchNotifications: jest.fn(),
  markNotificationsRead: jest.fn(() => Promise.resolve(true)),
  clearNotifications: jest.fn(() => Promise.resolve(0)),
}));

jest.mock('@ValenceClient/profiles/useWatchingMay', () => ({
  useWatchingMay: jest.fn(() => true),
}));

const AN_INVITATION = {
  id: '00000000-0000-4000-8000-0000000000d2',
  event: 'party.invited' as const,
  title: verbatimMessage('Sam asked you to a watch party'),
  body: verbatimMessage('Arrival'),
  link: '/watch/3fa85f64-5717-4562-b3fc-2c963f66afa6?party=p-1',
  picture: null,
  createdAt: '2026-09-23T10:00:00.000Z',
  readAt: null,
};

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(useWatchingMay).mockReturnValue(true);
});

describe('ANotificationsList', () => {
  it('lists what the server has said, and opens what one is about', async () => {
    jest.mocked(fetchNotifications).mockResolvedValue({
      notifications: [
        {
          id: '00000000-0000-4000-8000-0000000000d1',
          event: 'media.added',
          title: verbatimMessage('Dune is here'),
          body: verbatimMessage('Added to Books.'),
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

  it('joins the party an invitation asks them into', async () => {
    jest.mocked(fetchNotifications).mockResolvedValue({
      notifications: [AN_INVITATION],
      unread: 1,
    });
    const onJoin = jest.fn();
    const drawn = await render(
      <ANotificationsList onOpen={jest.fn()} onJoin={onJoin} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    await userEvent.press(
      await drawn.findByRole('button', { name: /^Sam asked you to a watch party/u }),
    );

    expect(onJoin).toHaveBeenCalled();
  });

  it('leaves invitations to a party out for a profile the owner keeps from them', async () => {
    jest.mocked(useWatchingMay).mockReturnValue(false);
    jest.mocked(fetchNotifications).mockResolvedValue({
      notifications: [AN_INVITATION],
      unread: 1,
    });
    const drawn = await render(
      <ANotificationsList onOpen={jest.fn()} onJoin={jest.fn()} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    expect(await drawn.findByText('No new notifications')).toBeTruthy();
    expect(drawn.queryByText('Sam asked you to a watch party')).toBeNull();
    expect(useWatchingMay).toHaveBeenCalledWith('mayJoinParties');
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
