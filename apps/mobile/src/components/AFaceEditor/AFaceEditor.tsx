import { useState } from "react";
import { AFaceStudio } from "@ValenceMobile/components/AFaceEditor/components/AFaceStudio/AFaceStudio";
import type { AFaceEditorProps } from "@ValenceMobile/components/AFaceEditor/AFaceEditor.types";

/**
 * The profile picture editor, starting afresh from the profile's own picture each time it opens, and
 * staying as it was left while it slides away.
 *
 * @param isOpen - Whether the editor is out.
 * @param profile - The profile whose picture is being changed, as it stands in the draft.
 * @param pickedAlready - A photo chosen here before and not sent yet, which it opens on.
 * @param onClose - Told to put the editor away without changing anything.
 * @param onUse - Told the picture chosen, its colour, and any file to send with it.
 */
const AFaceEditor = ({ isOpen, ...rest }: AFaceEditorProps) => {
  const [wasOpen, setWasOpen] = useState(isOpen);
  const [openings, setOpenings] = useState(0);

  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);

    if (isOpen) {
      setOpenings(openings + 1);
    }
  }

  return <AFaceStudio key={openings} isOpen={isOpen} {...rest} />;
};

AFaceEditor.displayName = "AFaceEditor";

export { AFaceEditor };
