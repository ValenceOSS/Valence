import { BUTTON_EXAMPLES } from "@ValenceLanding/components/UiLibraryPage/examples/BUTTON_EXAMPLES";
import { DATA_EXAMPLES } from "@ValenceLanding/components/UiLibraryPage/examples/DATA_EXAMPLES";
import { FEEDBACK_EXAMPLES } from "@ValenceLanding/components/UiLibraryPage/examples/FEEDBACK_EXAMPLES";
import { INPUT_EXAMPLES } from "@ValenceLanding/components/UiLibraryPage/examples/INPUT_EXAMPLES";
import { LAYOUT_EXAMPLES } from "@ValenceLanding/components/UiLibraryPage/examples/LAYOUT_EXAMPLES";
import { MEDIA_EXAMPLES } from "@ValenceLanding/components/UiLibraryPage/examples/MEDIA_EXAMPLES";
import { MENU_EXAMPLES } from "@ValenceLanding/components/UiLibraryPage/examples/MENU_EXAMPLES";
import { MOTION_EXAMPLES } from "@ValenceLanding/components/UiLibraryPage/examples/MOTION_EXAMPLES";
import type { UiExampleGroup } from "@ValenceLanding/components/UiLibraryPage/examples/UiExample.types";

const UI_EXAMPLE_GROUPS: readonly UiExampleGroup[] = [
  { name: "Buttons", examples: BUTTON_EXAMPLES },
  { name: "Inputs", examples: INPUT_EXAMPLES },
  { name: "Menus and dialogs", examples: MENU_EXAMPLES },
  { name: "Feedback", examples: FEEDBACK_EXAMPLES },
  { name: "Layout", examples: LAYOUT_EXAMPLES },
  { name: "Data", examples: DATA_EXAMPLES },
  { name: "Media", examples: MEDIA_EXAMPLES },
  { name: "Motion", examples: MOTION_EXAMPLES },
];

export { UI_EXAMPLE_GROUPS };
