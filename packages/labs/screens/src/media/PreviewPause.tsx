import { Pause, Play } from "@keyline-icons/react/fill";
import { useState } from "react";
import { t } from "@ValenceI18n/t";
import { Button } from "@ValenceLabs/core/components/Button/Button";

const PreviewPause = () => {
  const [paused, setPaused] = useState(false);
  return (
    <Button
      variant="glass"
      size="sm"
      icon={paused ? Play : Pause}
      label={paused ? t("labsScreens.playPreview") : t("labsScreens.pausePreview")}
      tooltip={false}
      onClick={() => setPaused((was) => !was)}
    />
  );
};
PreviewPause.displayName = "PreviewPause";

export { PreviewPause };
