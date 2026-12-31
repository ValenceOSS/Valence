import { MemoryStick as MemoryIcon } from "@keyline-icons/react/fill";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { ListNote } from "@ValenceLabs/core/components/ListNote/ListNote";
import { ListFact } from "@ValenceLabs/core/components/ListFact/ListFact";
import { FormattedBytes } from "@ValenceScreens/components/FormattedBytes/FormattedBytes";
import type { MemoryInfoProps } from "@ValenceScreens/components/AdminArea/components/MemoryInfo/MemoryInfo.types";
import { t } from "@ValenceI18n/t";

/**
 * What the memory is: how much there is, how many of its slots are used, each empty slot dimmed,
 * and each stick in it — its size, generation, speed and
 * maker — where the machine would say.
 *
 * @param hardware - What the machine is built from.
 */
const MemoryInfo = ({ hardware }: MemoryInfoProps) => {
  const { memory, surroundings } = hardware;

  return (
    <>
      <ListFact label={t("screens.adminArea.hardware.capacity")}>
        <FormattedBytes bytes={memory.totalBytes} />
      </ListFact>

      {memory.emptySlots.length === 0 ? null : (
        <ListFact label={t("screens.adminArea.hardware.slots")}>
          {t("screens.adminArea.hardware.usedOfSlots", {
            used: memory.modules.length.toLocaleString(),
            total: (memory.modules.length + memory.emptySlots.length).toLocaleString(),
          })}
        </ListFact>
      )}

      {memory.modules.length + memory.emptySlots.length === 0 ? null : (
        <ul className="flex flex-col">
          {memory.modules.map((module, index) => {
            const name = [module.manufacturer, module.kind].filter((part) => part !== null);
            const details = [
              module.slot,
              module.speedMts === null
                ? null
                : t("screens.adminArea.hardware.megatransfers", {
                    speed: module.speedMts.toLocaleString(),
                  }),
            ].filter((part) => part !== null);

            return (
              <li
                key={`${module.slot ?? ""}-${index.toString()}`}
                className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5"
              >
                <Icon of={MemoryIcon} size={16} tone="muted" className="shrink-0" />

                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium text-text">
                    {name.length === 0 ? t("screens.adminArea.memory") : name.join(" ")}
                  </span>

                  {details.length === 0 ? null : (
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted">
                      {details.map((part, at) => (
                        <span key={part} className="inline-flex min-w-0 items-center gap-1.5">
                          {at === 0 ? null : (
                            <span aria-hidden className="size-1 shrink-0 rounded-full bg-current" />
                          )}
                          <span className="truncate">{part}</span>
                        </span>
                      ))}
                    </span>
                  )}
                </span>

                {module.sizeBytes === null ? null : (
                  <span className="shrink-0 font-medium tabular-nums text-text">
                    <FormattedBytes bytes={module.sizeBytes} />
                  </span>
                )}
              </li>
            );
          })}

          {memory.emptySlots.map((slot) => (
            <li
              key={slot}
              className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 opacity-50"
            >
              <Icon of={MemoryIcon} size={16} tone="muted" className="shrink-0" />

              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium text-muted">
                  {t("screens.adminArea.hardware.emptySlot")}
                </span>
                <span className="truncate text-xs text-muted">{slot}</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {memory.modules.length === 0 && surroundings === "container" ? (
        <ListNote>{t("screens.adminArea.hardware.sticksNeedPrivileges")}</ListNote>
      ) : null}

      {surroundings === "virtualMachine" ? (
        <ListNote>{t("screens.adminArea.hardware.insideAVirtualMachine")}</ListNote>
      ) : null}
    </>
  );
};

MemoryInfo.displayName = "MemoryInfo";

export { MemoryInfo };
