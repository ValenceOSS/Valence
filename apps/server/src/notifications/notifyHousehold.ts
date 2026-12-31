import { randomUUID } from "node:crypto";
import type { Message } from "@ValenceI18n/MessageSchema";
import { t } from "@ValenceI18n/t";
import { sendWebPush } from "@ValenceServer/notifications/sendWebPush";
import type {
  NotificationEvent,
  NotificationPicture,
} from "@ValenceContracts/schemas/Notification";
import type {
  NotificationRecipient,
  NotificationStore,
} from "@ValenceServer/notifications/NotificationStore";
import type { VapidKeys, WebPushSender } from "@ValenceServer/notifications/sendWebPush";
import type { PushDeliveries } from "@ValenceServer/notifications/createPushDeliveries";
import type { PushRelay } from "@ValenceServer/notifications/createPushRelay";
import { isPublicWebAddress } from "@ValenceServer/live/isPublicWebAddress";
import type { Resolve } from "@ValenceServer/live/isPublicWebAddress";

type NotifyHouseholdOptions = {
  store: NotificationStore;
  event: NotificationEvent;
  title: Message;
  body: Message;
  link: string | null;
  picture?: NotificationPicture | null;
  vapid: VapidKeys | null;
  phones?: { relay: PushRelay; deliveries: PushDeliveries };
  send?: WebPushSender;
  resolve?: Resolve;
  onProblem?: (reason: string) => void;
  announce?: (userIds: readonly string[]) => void;
  only?: readonly string[];
  except?: readonly string[];
  profilesOf?: ReadonlyMap<string, readonly string[]>;
};

/**
 * Tells the household something, by every means each person asked to be told by — in the app, by
 * push, or not at all. One thing that happened becomes as many deliveries as there are people
 * wanting to hear about it, and a transport failing for one person does not stop the others.
 *
 * `only` narrows it to particular people without narrowing anything else: what somebody asked to be
 * told about is still theirs to decide, so being named in an invitation is not a way around having
 * turned that kind of notification off.
 *
 * @param store Where notifications, preferences and browsers are kept.
 * @param event Which event this is, so preferences can be read against it.
 * @param title What the notification is called.
 * @param body The sentence the digest wrote.
 * @param link Where pressing it goes, where there is somewhere honest.
 * @param picture What it is shown with in the app: the title, album or book it is about.
 * @param vapid The push identity, or null where the server has none.
 * @param phones How to wake phones through the push relay, and where what each push says is kept for the phone to read; without it, phones are not woken.
 * @param send How to reach a push service, so a test need not.
 * @param resolve How a push service's name is resolved when its address is checked again before a push is sent.
 * @param onProblem Told when something could not be delivered.
 * @param announce Told who now has something waiting, so open tabs can hear about it at once.
 * @param only The people to tell, where this concerns some of the household rather than all of it. Preferences still decide how each of them hears it.
 * @param profilesOf Which profiles on an account it is for, where it concerns some of them rather than the whole account — whoever asked for something, say. Browser push still reaches the account's browsers, but a phone signed in as another profile is not woken.
 * @param except The people not to tell, where they hear of this another way.
 */
const notifyHousehold = async ({
  store,
  event,
  title,
  body,
  link,
  picture = null,
  vapid,
  phones,
  send,
  resolve,
  onProblem,
  announce,
  only,
  except = [],
  profilesOf,
}: NotifyHouseholdOptions): Promise<void> => {
  const meant = (userIds: readonly string[]): string[] =>
    userIds.filter(
      (userId) => (only === undefined || only.includes(userId)) && !except.includes(userId),
    );

  try {
    const wantInApp = meant(await store.listWanting(event, "inApp"));

    await store.notify(
      wantInApp.flatMap((userId): NotificationRecipient[] => {
        const profiles = profilesOf?.get(userId) ?? [];

        return profiles.length === 0
          ? [{ userId, profileId: null }]
          : profiles.map((profileId) => ({ userId, profileId }));
      }),
      { event, title, body, link, picture },
    );

    if (wantInApp.length > 0) {
      announce?.(wantInApp);
    }

    const wantPush =
      vapid === null && phones === undefined ? [] : meant(await store.listWanting(event, "push"));

    for (const userId of wantPush) {
      const profiles = profilesOf?.get(userId) ?? [];

      if (phones !== undefined) {
        for (const phone of await store.listPhones(userId)) {
          if (
            profiles.length > 0 &&
            phone.profileId !== null &&
            !profiles.includes(phone.profileId)
          ) {
            continue;
          }

          const deliveryId = randomUUID();

          phones.deliveries.keep(
            deliveryId,
            { userId, profileId: profiles.length > 0 ? phone.profileId : null },
            { event, title, body, link },
          );

          if ((await phones.relay.wake(phone, deliveryId)) === "gone") {
            await store.removePhone(userId, phone.token);
          }
        }
      }

      if (vapid !== null) {
        for (const endpoint of await store.listPushEndpoints(userId)) {
          if (!(await isPublicWebAddress(endpoint.endpoint, resolve))) {
            await store.removePushEndpoint(userId, endpoint.endpoint);

            continue;
          }

          const outcome = await sendWebPush(
            endpoint,
            { title: title.message, body: body.message, link, said: { title, body } },
            vapid,
            send,
          );

          if (outcome === "gone") {
            await store.removePushEndpoint(userId, endpoint.endpoint);
          }
        }
      }
    }
  } catch (error) {
    onProblem?.(
      error instanceof Error
        ? error.message
        : t("server.notifications.notifyHousehold.theHouseholdCouldNotBeTold"),
    );
  }
};

export { notifyHousehold };
