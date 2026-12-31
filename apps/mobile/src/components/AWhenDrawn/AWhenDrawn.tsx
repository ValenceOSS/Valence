import { useEffect, useRef } from "react";
import type { AWhenDrawnProps } from "@ValenceMobile/components/AWhenDrawn/AWhenDrawn.types";

/**
 * Draws what it holds, and says so once when it first is — so a long list can ask for its next page
 * as it draws a row near its end, which a phone's list only does as it is scrolled there.
 *
 * @param onDrawn - Told the first time it is drawn.
 * @param children - What it draws.
 */
const AWhenDrawn = ({ onDrawn, children }: AWhenDrawnProps) => {
  const told = useRef(false);

  useEffect(() => {
    if (!told.current) {
      told.current = true;
      onDrawn();
    }
  }, [onDrawn]);

  return children;
};

AWhenDrawn.displayName = "AWhenDrawn";

export { AWhenDrawn };
