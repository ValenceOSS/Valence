import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { render, userEvent } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchNotifications } from '@ValenceClient/notifications/fetchNotifications';
import { TheNotifications } from './TheNotifications';

jest.mock('@ValenceClient/notifications/fetchNotifications', () => ({
  ...jest.requireActual<object>('@ValenceClient/notifications/fetchNotifications'),
  fetchNotifications: jest.fn(),
  markNotificationsRead: jest.fn(() => Promise.resolve(true)),
  clearNotifications: jest.fn(() => Promise.resolve(0)),
}));

beforeEach(() => {
  installPlatform(aFakePlatform());
});

describe('TheNotifications', () => {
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
      <TheNotifications onOpen={onOpen} onJoin={jest.fn()} onBack={jest.fn()} />,
      {
        wrapper: CacheScope,
      },
    );

    await userEvent.press(await drawn.findByRole('button', { name: 'Dune is here' }));

    expect(onOpen).toHaveBeenCalledWith({ kind: 'book', bookId: 'dune' });
  });

  it('joins the watch party an invitation asks them into', async () => {
    jest.mocked(fetchNotifications).mockResolvedValue({
      notifications: [
        {
          id: '00000000-0000-4000-8000-0000000000d2',
          event: 'party.invited',
          title: verbatimMessage('Jo asked you to watch Dune'),
          body: verbatimMessage('Join them.'),
          link: '/watch/dune?party=p-1',
          picture: null,
          createdAt: '2026-09-23T10:00:00.000Z',
          readAt: null,
        },
      ],
      unread: 1,
    });
    const onOpen = jest.fn();
    const onJoin = jest.fn();
    const drawn = await render(
      <TheNotifications onOpen={onOpen} onJoin={onJoin} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    await userEvent.press(await drawn.findByRole('button', { name: 'Jo asked you to watch Dune' }));

    expect(onJoin).toHaveBeenCalledWith({ kind: 'watch', partyId: 'p-1', mediaId: 'dune' });
    expect(onOpen).not.toHaveBeenCalled();
  });
});
