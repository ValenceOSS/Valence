import type { PostProcessorModule } from "i18next";
import { STOP_MARK } from "@ValenceI18n/STOP_MARK";

const MARKED_STOP = new RegExp(`${STOP_MARK}\\.?`, "gu");

const STOPS: PostProcessorModule = {
  type: "postProcessor",
  name: "stops",
  process: (value) => value.replace(MARKED_STOP, ""),
};

export { STOPS };
