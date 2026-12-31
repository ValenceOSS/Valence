import { useState } from "react";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { orderDevices } from "@ValenceContracts/functions/orderDevices";
import { WhenDevicesFullSchema } from "@ValenceContracts/schemas/DevicePlacement";
import type { HardwareDeviceSetting } from "@ValenceContracts/schemas/DevicePlacement";
import { saveDevicePlacement } from "@ValenceClient/admin/saveDevicePlacement";
import type { DevicePlacementChange } from "@ValenceClient/admin/saveDevicePlacement";
import { failureOfAnswer } from "@ValenceScreens/admin/failureOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { t } from "@ValenceI18n/t";
import { DeviceRow } from "@ValenceScreens/components/AdminArea/components/EncodingSettings/components/DevicePlacement/components/DeviceRow/DeviceRow";
import type { DevicePlacementProps } from "@ValenceScreens/components/AdminArea/components/EncodingSettings/components/DevicePlacement/DevicePlacement.types";

const WHEN_FULL_CHOICES = [
  {
    id: "software",
    label: t("screens.adminArea.devicePlacement.encodeInSoftware"),
  },
  {
    id: "preferred",
    label: t("screens.adminArea.devicePlacement.putItOnTheFirstDevice"),
  },
];

/**
 * The settings for spreading streams across more than one graphics device: whether to, which
 * devices in which order and how many streams each may take, and what happens once all are full.
 * With a single device there is nothing to spread, and it says so.
 *
 * @param overview - What the server reports about itself, or null before it has answered.
 * @param devices - The devices the media service found, most preferred first, or null before it
 *   has answered.
 * @param onSaved - Called once a change has been written.
 */
const DevicePlacement = ({ overview, devices, onSaved }: DevicePlacementProps) => {
  const [isSpread, setIsSpread] = useState(overview?.settings.spreadAcrossDevices ?? false);
  const [whenFull, setWhenFull] = useState(overview?.settings.whenDevicesFull ?? "software");
  const [chosen, setChosen] = useState<HardwareDeviceSetting[] | null>(null);

  if (devices === null || devices.length === 0) {
    return null;
  }

  if (devices.length === 1) {
    return (
      <ListRow
        title={t("screens.adminArea.graphicsDevices")}
        description={t("screens.adminArea.devicePlacement.onlyOneFound")}
      />
    );
  }

  const shown = chosen === null ? devices : orderDevices(devices, chosen);
  const settings = shown.map(({ id, isOn, maxStreams }) => ({ id, isOn, maxStreams }));

  const save = (change: DevicePlacementChange, undo: () => void) => {
    void saveDevicePlacement(change).then((saved) => {
      tellOutcome(
        t("screens.adminArea.devicePlacement.saved"),
        failureOfAnswer(saved, t("screens.adminArea.devicePlacement.couldNotBeSaved")),
      );

      if (saved) {
        onSaved?.();

        return;
      }

      undo();
    });
  };

  const changeDevices = (next: HardwareDeviceSetting[]) => {
    const before = chosen;

    setChosen(next);
    save({ hardwareDevices: next }, () => {
      setChosen(before);
    });
  };

  return (
    <>
      <ListRow
        title={t("screens.adminArea.devicePlacement.useMoreThanOne")}
        description={t("screens.adminArea.devicePlacement.useMoreThanOneDetail")}
      >
        <Switch
          label={t("screens.adminArea.devicePlacement.useMoreThanOne")}
          hideLabel
          checked={isSpread}
          onCheckedChange={() => {
            const next = !isSpread;

            setIsSpread(next);
            save({ spreadAcrossDevices: next }, () => {
              setIsSpread(!next);
            });
          }}
        />
      </ListRow>

      {isSpread ? (
        <>
          {shown.map((device, index) => (
            <DeviceRow
              key={device.id}
              device={device}
              isFirst={index === 0}
              isLast={index === shown.length - 1}
              onChange={(setting) => {
                changeDevices(settings.map((one) => (one.id === setting.id ? setting : one)));
              }}
              onMove={(by) => {
                const next = [...settings];
                const moving = next[index];
                const swapped = next[index + by];

                if (moving === undefined || swapped === undefined) {
                  return;
                }

                next[index] = swapped;
                next[index + by] = moving;
                changeDevices(next);
              }}
            />
          ))}

          <ListRow
            title={t("screens.adminArea.devicePlacement.whenEveryDeviceIsFull")}
            description={t("screens.adminArea.devicePlacement.whenEveryDeviceIsFullDetail")}
          >
            <Select
              aria-label={t("screens.adminArea.devicePlacement.whenEveryDeviceIsFull")}
              size="sm"
              value={whenFull}
              onValueChange={(id) => {
                const picked = WhenDevicesFullSchema.safeParse(id);

                if (!picked.success) {
                  return;
                }

                const before = whenFull;

                setWhenFull(picked.data);
                save({ whenDevicesFull: picked.data }, () => {
                  setWhenFull(before);
                });
              }}
              className="w-56 max-w-full"
            >
              {WHEN_FULL_CHOICES.map((choice) => (
                <SelectItem key={choice.id} value={choice.id}>
                  {choice.label}
                </SelectItem>
              ))}
            </Select>
          </ListRow>
        </>
      ) : null}
    </>
  );
};

DevicePlacement.displayName = "DevicePlacement";

export { DevicePlacement };
