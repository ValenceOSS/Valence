import { QrCode } from "@ValenceLabs/core/components/QrCode/QrCode";
import { whereToTypeTheCode } from "@ValenceClient/session/whereToTypeTheCode";
import { WayInBackground } from "@ValenceScreens/components/WayInBackground/WayInBackground";
import type { FinishOnAnotherDeviceProps } from "@ValenceScreens/components/FinishOnAnotherDevice/FinishOnAnotherDevice.types";
import { t } from "@ValenceI18n/t";

/**
 * What a television shows instead of the setting-up form, which asks for a name and a picture and
 * is the last thing anybody wants to do with a remote.
 *
 * There is nothing to approve here and no code to read: whoever is signed in is signed in
 * everywhere, so opening Valence on a phone lands on the same three steps with a keyboard under
 * them. This screen is the waiting, and it ends by itself — the household is asked about again
 * while this is up, so finishing on the phone opens the television without anybody touching it.
 *
 * @param name - What this instance is called.
 * @param address - The address this server is reached at.
 */
const FinishOnAnotherDevice = ({ name, address }: FinishOnAnotherDeviceProps) => (
  <main className="relative isolate flex min-h-svh flex-col justify-end px-[clamp(2rem,6vw,7rem)] pt-16 pb-[clamp(3rem,10vh,7rem)]">
    <WayInBackground />

    <div className="flex w-full flex-wrap items-end justify-between gap-x-16 gap-y-10">
      <div className="flex max-w-2xl flex-col items-start gap-6">
        <h1 className="text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] font-semibold tracking-[-0.045em] text-text">
          {t("screens.finishOnAnotherDevice.finishSettingUpOnYourPhone")}
        </h1>

        <p className="max-w-lg text-lg text-muted">
          {t("screens.finishOnAnotherDevice.nameNeedsANameAndA", { name })}
        </p>

        <p className="text-lg text-muted">{whereToTypeTheCode(address)}</p>

        <p role="status" className="text-base text-muted">
          {t("screens.finishOnAnotherDevice.waitingForYouToFinish")}
        </p>
      </div>

      <QrCode value={address} label={t("common.openThisOnYourPhone")} size={220} />
    </div>
  </main>
);

FinishOnAnotherDevice.displayName = "FinishOnAnotherDevice";

export { FinishOnAnotherDevice };
