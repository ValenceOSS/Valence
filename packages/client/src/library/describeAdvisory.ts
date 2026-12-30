import type { Advisory } from "@ValenceContracts/schemas/Advisory";
import { t } from "@ValenceI18n/t";

const NAMES: Readonly<Record<Advisory, () => string>> = {
  violence: () => t("client.library.describeAdvisory.violence"),
  language: () => t("client.library.describeAdvisory.language"),
  sex: () => t("client.library.describeAdvisory.sex"),
  nudity: () => t("client.library.describeAdvisory.nudity"),
  drugs: () => t("client.library.describeAdvisory.drugs"),
  frightening: () => t("client.library.describeAdvisory.frightening"),
  discrimination: () => t("client.library.describeAdvisory.discrimination"),
};

/**
 * Names what a title contains, as a viewer reads it before choosing to watch.
 *
 * @param advisory - What it contains.
 * @returns What to call it.
 */
const describeAdvisory = (advisory: Advisory): string => NAMES[advisory]();

export { describeAdvisory };
