import { describe, expect, it } from 'vitest';
import { NotificationSchema } from './Notification';

const NOTICE = {
  id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  event: 'media.added',
  title: { code: null, message: 'Something new to watch', values: {} },
  body: { code: null, message: '1 film', values: {} },
  link: '/?item=f1',
  createdAt: '2026-10-30T00:00:00.000Z',
  readAt: null,
};

describe('NotificationSchema', () => {
  it('reads the picture a notification is shown with', () => {
    expect(
      NotificationSchema.parse({ ...NOTICE, picture: { kind: 'album', albumId: 'a1' } }).picture,
    ).toEqual({ kind: 'album', albumId: 'a1' });
  });

  it('reads no picture from a server too old to send one', () => {
    expect(NotificationSchema.parse(NOTICE).picture).toBeNull();
  });

  it('reads a kind of picture it does not know as none, rather than refusing the notification', () => {
    expect(
      NotificationSchema.parse({ ...NOTICE, picture: { kind: 'artist', artistId: 'r1' } }).picture,
    ).toBeNull();
  });
});
