import { useScreenTimeNote } from "@ValenceClient/screenTime/useScreenTimeNote";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { ScreenTimeLeftProps } from "@ValenceScreens/components/ScreenTimeLeft/ScreenTimeLeft.types";

/**
 * A quiet note of how much screen time the profile watching has left today while it runs down, or
 * that it is up once what is playing ends; nothing for a profile without screen time.
 *
 * @param className - Classes for the note.
 */
const ScreenTimeLeft = ({ className }: ScreenTimeLeftProps) => {
  const said = useScreenTimeNote();

  return said === null ? null : (
    <p data-slot="screen-time-left" className={cn("text-sm tabular-nums", className)}>
      {said}
    </p>
  );
};

ScreenTimeLeft.displayName = "ScreenTimeLeft";

export { ScreenTimeLeft };
