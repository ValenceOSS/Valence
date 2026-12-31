import { useEffect, useRef, useState } from "react";
import { ChevronDown as ChevronDownIcon, ChevronUp as ChevronUpIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { MOST_STREAMS_PER_DEVICE } from "@ValenceContracts/schemas/DevicePlacement";
import { nameOfAccel } from "@ValenceScreens/admin/nameOfAccel";
import { t } from "@ValenceI18n/t";
import { readMostStreams } from "@ValenceScreens/components/AdminArea/components/EncodingSettings/components/DevicePlacement/components/DeviceRow/readMostStreams";
import type { DeviceRowProps } from "@ValenceScreens/components/AdminArea/components/EncodingSettings/components/DevicePlacement/components/DeviceRow/DeviceRow.types";

const SAVES_AFTER_MS = 800;

/**
 * One graphics device streams may be placed on: what drives it, whether it is switched on, how
 * many streams it may take, and buttons to make it more or less preferred.
 *
 * @param device - The device, as found and as saved.
 * @param isFirst - Whether it is the most preferred, so it cannot move up.
 * @param isLast - Whether it is the least preferred, so it cannot move down.
 * @param onChange - Told what the device is now set to.
 * @param onMove - Told to move the device up or down the order.
 */
const DeviceRow = ({ device, isFirst, isLast, onChange, onMove }: DeviceRowProps) => {
  const [mostStreams, setMostStreams] = useState(device.maxStreams?.toString() ?? "");
  const saving = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMostStreams(device.maxStreams?.toString() ?? "");
  }, [device.maxStreams]);

  useEffect(
    () => () => {
      if (saving.current !== null) {
        clearTimeout(saving.current);
      }
    },
    [],
  );

  const encoders = device.probed
    ? t("screens.adminArea.devicePlacement.encodersChecked", { count: device.encoders.length })
    : t("screens.adminArea.devicePlacement.encodersNotChecked");

  return (
    <ListRow
      title={device.name}
      description={
        device.accels.length === 0
          ? encoders
          : t("screens.adminArea.devicePlacement.deviceSummary", {
              accels: device.accels.map((accel) => nameOfAccel(accel)).join(", "),
              encoders,
            })
      }
    >
      <span className="text-xs text-muted">
        {t("screens.adminArea.devicePlacement.mostStreams")}
      </span>

      <Input
        aria-label={t("screens.adminArea.devicePlacement.mostStreamsOn", { device: device.name })}
        type="number"
        inputMode="numeric"
        min={1}
        max={MOST_STREAMS_PER_DEVICE}
        size="sm"
        className="w-20"
        value={mostStreams}
        placeholder={device.capacity > 0 ? device.capacity.toString() : t("common.noLimit")}
        onValueChange={(typed) => {
          setMostStreams(typed);

          if (saving.current !== null) {
            clearTimeout(saving.current);
          }

          const read = readMostStreams(typed);

          if (read === undefined || read === device.maxStreams) {
            return;
          }

          saving.current = setTimeout(() => {
            saving.current = null;
            onChange({ id: device.id, isOn: device.isOn, maxStreams: read });
          }, SAVES_AFTER_MS);
        }}
      />

      <Button
        variant="ghost"
        size="sm"
        icon={ChevronUpIcon}
        label={t("screens.adminArea.devicePlacement.moveDeviceUp", { device: device.name })}
        disabled={isFirst}
        onClick={() => {
          onMove(-1);
        }}
      />

      <Button
        variant="ghost"
        size="sm"
        icon={ChevronDownIcon}
        label={t("screens.adminArea.devicePlacement.moveDeviceDown", { device: device.name })}
        disabled={isLast}
        onClick={() => {
          onMove(1);
        }}
      />

      <Switch
        label={t("screens.adminArea.devicePlacement.useDevice", { device: device.name })}
        hideLabel
        checked={device.isOn}
        onCheckedChange={() => {
          onChange({ id: device.id, isOn: !device.isOn, maxStreams: device.maxStreams });
        }}
      />
    </ListRow>
  );
};

DeviceRow.displayName = "DeviceRow";

export { DeviceRow };
