import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { BrandGlyph } from "@ValenceLabs/core/components/BrandGlyph/BrandGlyph";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import { namesOfSignedInDevice } from "@ValenceClient/account/namesOfSignedInDevice";
import { nameTheAddress } from "@ValenceClient/format/nameTheAddress";
import { WORDMARKS, marksOfDevice } from "@ValenceScreens/devices/marksOfDevice";
import type { DeviceIdentityProps } from "@ValenceScreens/components/DeviceIdentity/DeviceIdentity.types";
import { t } from "@ValenceI18n/t";

/**
 * Says which device a sign-in is: the mark of its system in a tile, its name, whether it is this
 * one, and on one line under it what it reaches Valence through and from where, the server's own
 * machine called localhost. Every list of where an account is signed in names its devices this way.
 *
 * @param device - The sign-in.
 * @param size - How large the tile and the name are drawn.
 * @param hasMark - Whether to mark this device as this one, left off where something else says so.
 */
const DeviceIdentity = ({ device, size = "sm", hasMark = true }: DeviceIdentityProps) => {
  const { device: name, client } = namesOfSignedInDevice(device);
  const { deviceGlyph, systemMark, clientGlyph, clientMark } = marksOfDevice(device.identity);
  const glyph = size === "md" ? 20 : 16;

  return (
    <span className="flex min-w-0 items-center gap-3">
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-wash text-muted",
          size === "md" ? "size-10 rounded-lg" : "size-8 rounded-sm",
        )}
      >
        {systemMark === null || WORDMARKS.has(systemMark) ? (
          <Icon of={deviceGlyph} size={glyph} />
        ) : (
          <BrandGlyph of={systemMark} size={glyph} />
        )}
      </span>

      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "min-w-0 truncate font-medium text-text",
              size === "md" ? "text-[0.9375rem]" : "",
            )}
            title={device.userAgent ?? undefined}
          >
            {name}
          </span>

          {device.isCurrent && hasMark ? (
            <Badge size="sm" tone="accent">
              {t("common.thisDevice")}
            </Badge>
          ) : null}
        </span>

        {client === null && device.address === null ? null : (
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
            {client === null ? null : clientMark === null ? (
              <Icon of={clientGlyph} size={13} className="shrink-0" />
            ) : (
              <BrandGlyph of={clientMark} size={12} />
            )}
            <span className="truncate">
              {[client, device.address === null ? null : nameTheAddress(device.address)]
                .filter((part) => part !== null)
                .join(" · ")}
            </span>
          </span>
        )}
      </span>
    </span>
  );
};

DeviceIdentity.displayName = "DeviceIdentity";

export { DeviceIdentity };
