import { z } from 'zod';
import { MessageSchema } from '@ValenceI18n/MessageSchema';

const NOTIFICATION_EVENTS = [
  'media.added',
  'party.invited',
  'sharing.withdrawn',
  'requests.available',
  'downloads.ready',
  'requests.albumsFound',
  'plugins.message',
  'profiles.pinLocked',
] as const;

const NotificationEventSchema = z.enum(NOTIFICATION_EVENTS);

type NotificationEvent = (typeof NOTIFICATION_EVENTS)[number];

const NotificationPictureSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('title'), mediaId: z.string() }),
  z.object({ kind: z.literal('album'), albumId: z.string() }),
  z.object({ kind: z.literal('book'), bookId: z.string() }),
]);

type NotificationPicture = z.infer<typeof NotificationPictureSchema>;

const NotificationSchema = z.object({
  id: z.string().uuid(),
  event: NotificationEventSchema,
  title: MessageSchema,
  body: MessageSchema,
  link: z.string().nullable(),
  picture: NotificationPictureSchema.nullable().default(null).catch(null),
  createdAt: z.string().datetime(),
  readAt: z.string().datetime().nullable(),
});

type Notification = z.infer<typeof NotificationSchema>;

const NotificationPreferenceSchema = z.object({
  event: NotificationEventSchema,
  inApp: z.boolean(),
  push: z.boolean(),
});

type NotificationPreference = z.infer<typeof NotificationPreferenceSchema>;

const DEFAULT_NOTIFICATION_PREFERENCE = { inApp: true, push: true } as const;

const PhonePushSchema = z.object({
  platform: z.enum(['apple', 'android']),
  token: z
    .string()
    .min(16)
    .max(512)
    .regex(/^[A-Za-z0-9_:.-]+$/),
  environment: z.enum(['production', 'sandbox']).default('production'),
});

type PhonePush = z.infer<typeof PhonePushSchema>;

const PushDeliverySchema = z.object({
  event: NotificationEventSchema,
  title: MessageSchema,
  body: MessageSchema,
  link: z.string().nullable(),
});

type PushDelivery = z.infer<typeof PushDeliverySchema>;

export {
  DEFAULT_NOTIFICATION_PREFERENCE,
  NOTIFICATION_EVENTS,
  NotificationEventSchema,
  NotificationPreferenceSchema,
  NotificationSchema,
  PhonePushSchema,
  PushDeliverySchema,
  NotificationPictureSchema,
};

export type {
  Notification,
  NotificationEvent,
  NotificationPicture,
  NotificationPreference,
  PhonePush,
  PushDelivery,
};
