import { z } from 'zod';
import { sendToServer } from '@ValenceClient/admin/sendToServer';
import type { NotificationPreference } from '@ValenceContracts/schemas/Notification';

/**
 * Keeps on the server whether this account is told about one kind of news, in the app and by push.
 *
 * @param preference - The kind, and where it is to be said.
 * @returns Whether the server kept it.
 */
const chooseNotificationPreference = async (preference: NotificationPreference): Promise<boolean> =>
  (
    await sendToServer(
      '/api/notifications/preferences',
      { method: 'PUT', body: preference },
      z.null(),
    )
  ).kind === 'answered';

export { chooseNotificationPreference };
