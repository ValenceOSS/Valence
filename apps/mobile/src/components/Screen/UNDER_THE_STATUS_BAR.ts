import { Platform } from "react-native";
import { DRAWN_LARGER } from "@ValenceMobile/platform/DRAWN_LARGER";
import { SCREEN_EDGE_DRAWN } from "@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN";

const UNDER_THE_STATUS_BAR = Platform.OS === "android" ? 4 * DRAWN_LARGER : SCREEN_EDGE_DRAWN;

export { UNDER_THE_STATUS_BAR };
