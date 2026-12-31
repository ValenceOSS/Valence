import { useContext } from "react";
import { TabListContext } from "@ValenceLabs/core/components/Tabs/TabListContext";

/** Reads the look of the TabList a tab sits in. */
const useTabListLook = () => useContext(TabListContext);

export { useTabListLook };
