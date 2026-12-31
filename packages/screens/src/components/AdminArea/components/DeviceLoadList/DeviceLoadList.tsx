import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { shortDeviceName } from "@ValenceScreens/admin/shortDeviceName";
import { t } from "@ValenceI18n/t";
import { loadOfDevice } from "@ValenceScreens/components/AdminArea/components/DeviceLoadList/loadOfDevice";
import type { DeviceLoadListProps } from "@ValenceScreens/components/AdminArea/components/DeviceLoadList/DeviceLoadList.types";

/**
 * Every graphics device streams are spread across: how many streams each is encoding, out of how
 * many it can, and a bar of how busy it is.
 *
 * @param devices - The devices, most preferred first.
 */
const DeviceLoadList = ({ devices }: DeviceLoadListProps) => (
  <>
    <span className="block px-2.5 pt-1 pb-0.5 text-[13px] font-medium text-muted">
      {t("screens.adminArea.graphicsDevices")}
    </span>

    <ul className="flex flex-col">
      {devices.map((device) => (
        <li key={device.id} className="flex flex-col gap-1.5 rounded-md px-2.5 py-1.5">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate font-medium text-text">{shortDeviceName(device.name)}</span>

            <span className="shrink-0 text-xs tabular-nums text-muted">
              {device.capacity > 0
                ? t("screens.adminArea.deviceLoadList.streamsOfCapacity", {
                    streams: device.streams.toString(),
                    count: device.capacity,
                  })
                : t("screens.adminArea.deviceLoadList.streams", { count: device.streams })}
            </span>
          </span>

          <Progress label={device.name} value={loadOfDevice(device)} max={100} thin full />
        </li>
      ))}
    </ul>
  </>
);

DeviceLoadList.displayName = "DeviceLoadList";

export { DeviceLoadList };
