import { IconTile } from "@ValenceScreens/components/IconTile/IconTile";
import { WORDMARKS, marksOfDevice } from "@ValenceScreens/devices/marksOfDevice";
import { nameTheAddress } from "@ValenceClient/format/nameTheAddress";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { LogOut as LogOutFilledIcon, PenLine as PenLineIcon } from "@keyline-icons/react/fill";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { saidWhen } from "@ValenceClient/format/saidWhen";
import { namesOfSignedInDevice } from "@ValenceClient/account/namesOfSignedInDevice";
import type { DeviceRowProps } from "@ValenceScreens/components/DeviceList/components/DeviceRow/DeviceRow.types";
import { t } from "@ValenceI18n/t";

/**
 * One place this account is signed in: which device it is, when it was last used — on a badge of
 * its own while it is in use — and when it signed in, then a button to rename it and one to sign it
 * out, where either may be done.
 *
 * @param device - The sign-in.
 * @param onRename - Told the device should be renamed, or nothing where it may not be, which leaves
 *   room for no more than signing it out.
 * @param onEnd - Told the device should be signed out, or nothing where it may not be.
 */
const DeviceRow = ({ device, onRename, onEnd }: DeviceRowProps) => {
  const { device: name, client } = namesOfSignedInDevice(device);
  const { deviceGlyph, systemMark } = marksOfDevice(device.identity);
  const lastActive = saidWhen(device.lastActiveAt ?? device.signedInAt);
  const signedIn = saidWhen(device.signedInAt);

  return (
    <ListRow
      title={name}
      media={
        <IconTile
          of={systemMark === null || WORDMARKS.has(systemMark) ? deviceGlyph : systemMark}
          colour={null}
        />
      }
      description={
        <span className="flex flex-col gap-0.5">
          {client === null && device.address === null ? null : (
            <span>
              {[client, device.address === null ? null : nameTheAddress(device.address)]
                .filter((part) => part !== null)
                .join(" · ")}
            </span>
          )}
          <span>
            {[
              device.isActiveNow || lastActive === null
                ? null
                : t("screens.accountArea.deviceList.lastActiveWhen", { when: lastActive }),
              signedIn === null
                ? null
                : t("screens.accountArea.deviceList.signedInWhen", { when: signedIn }),
            ]
              .filter((part) => part !== null)
              .join(" · ")}
          </span>
        </span>
      }
    >
      {device.isActiveNow ? (
        <Badge size="sm" tone="success">
          {t("screens.adminArea.overviewPanel.activeNow")}
        </Badge>
      ) : null}
      {onRename === null ? null : (
        <Button
          variant="ghost"
          size="sm"
          label={t("common.renameName", { name })}
          onClick={() => {
            onRename(device);
          }}
          icon={PenLineIcon}
        />
      )}
      {onEnd === null || device.isCurrent ? null : (
        <Button
          variant="ghost"
          size="sm"
          label={t("common.signOutNamed", { name })}
          onClick={() => {
            onEnd(device);
          }}
          icon={LogOutFilledIcon}
        />
      )}
    </ListRow>
  );
};

DeviceRow.displayName = "DeviceRow";

export { DeviceRow };
