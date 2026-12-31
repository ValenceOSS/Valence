import { useEffect, useState } from "react";
import { iconByName } from "@ValenceLabs/core/components/IconPicker/iconByName";
import { loadIcons } from "@ValenceLabs/core/components/IconPicker/loadIcons";

/** The Keyline icon by its name in words, loading the full set first when it isn't one of the hand-picked icons. */
const useIcon = (name: string | null) => {
  const [icon, setIcon] = useState(() => (name === null ? undefined : iconByName.get(name)));
  useEffect(() => {
    if (name === null) return;
    const known = iconByName.get(name);
    if (known !== undefined) {
      setIcon(() => known);
      return;
    }
    let live = true;
    void loadIcons().then(() => {
      if (live) setIcon(() => iconByName.get(name));
    });
    return () => {
      live = false;
    };
  }, [name]);
  return icon;
};

export { useIcon };
