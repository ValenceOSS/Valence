import { requireOptionalNativeModule } from "expo";
import { forgetThisPhone } from "@ValenceClient/notifications/forgetThisPhone";
import { thisPhonesPushAddress } from "@ValenceMobile/push/thisPhonesPushAddress";
import type { NativeNotificationService } from "@ValenceMobile/push/NativeNotificationService.types";

/**
 * Stops this phone being woken: the server forgets it, and the notification service extension
 * forgets the sign-in it read with. Done before signing out, while the server still knows who is
 * asking. Finding the phone's address can take a while, by which time somebody leaving for another
 * server may be signed in there, so nothing more is done once it is no longer wanted.
 *
 * @param isStillWanted - Whether to go on, asked once the phone's address is known and again once
 *   the server has been told, since either can take a while.
 */
const stopWakingThisPhone = async (isStillWanted: () => boolean = () => true): Promise<void> => {
  const address = await thisPhonesPushAddress();

  if (!isStillWanted()) {
    return;
  }

  if (address !== null) {
    await forgetThisPhone(address.token);
  }

  if (!isStillWanted()) {
    return;
  }

  requireOptionalNativeModule<NativeNotificationService>(
    "ValenceNotificationService",
  )?.forgetSignIn();
};

export { stopWakingThisPhone };
