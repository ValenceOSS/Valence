import { accelerationOptions } from "@ValenceScreens/components/AdminArea/accelerationOptions";
import { t } from "@ValenceI18n/t";

type Acceleration = {
  label: string;
  tone: "quiet" | "warning" | "danger";
  detail: string;
};

/**
 * What a backend is called, by the name people know it by rather than its identifier.
 *
 * @param id - The backend's identifier, such as `videotoolbox`.
 * @returns Its name, or the identifier where it has none.
 */
const nameOf = (id: string): string =>
  accelerationOptions.find((option) => option.id === id)?.label ?? id;

/**
 * Says what the next transcode will actually use, and how much to worry about it. The interesting
 * case is an encoder forced by hand that the machine never proved it has: every transcode silently
 * falls back to software, which is the sort of thing that shows up as unexplained load rather than
 * as an error.
 *
 * @param forced - The encoder chosen by hand, or an empty string for automatic.
 * @param probed - The encoders this machine proved it can use.
 * @returns What to call it, how alarming it is, and what it means in practice.
 */
const describeAcceleration = (forced: string, probed: string[]): Acceleration => {
  if (forced === "none") {
    return {
      label: t("screens.adminArea.describeAcceleration.softwareOnlyForced"),
      tone: "warning",
      detail: t("screens.adminArea.describeAcceleration.hardwareEncodingIsTurnedOffSo"),
    };
  }

  if (forced !== "") {
    const name = nameOf(forced);
    const isUnverified = !probed.includes(forced);

    return {
      label: t("screens.adminArea.describeAcceleration.nameForced", { name }),
      tone: isUnverified ? "danger" : "quiet",
      detail: isUnverified
        ? t("screens.adminArea.describeAcceleration.thisMachineNeverProvedItCan", { name })
        : t("screens.adminArea.describeAcceleration.nameWasChosenRatherThanLeft", { name }),
    };
  }

  if (probed.length === 0) {
    return {
      label: t("common.softwareOnly"),
      tone: "quiet",
      detail: t("screens.adminArea.describeAcceleration.thisMachineProvedNoHardwareEncoder"),
    };
  }

  const names = probed.map((id) => nameOf(id));

  return {
    label: t("screens.adminArea.describeAcceleration.valueAutomatic", {
      value: names.join(", "),
    }),
    tone: "quiet",
    detail: t("screens.adminArea.describeAcceleration.valenceUsesWhicheverBackendTheMachine", {
      value: names.join(" and "),
    }),
  };
};

export type { Acceleration };

export { describeAcceleration };
