import { Pause } from "@keyline-icons/react/fill";
import { t } from "@ValenceI18n/t";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { PreviewCardStill } from "@ValenceLabs/core/components/PreviewCardStill/PreviewCardStill";
import type { Film } from "@ValenceLabs/screens/media/Film.types";
import { TitleDetails } from "@ValenceLabs/screens/media/TitleDetails";

const TitlePreview = ({ film }: { film: Film }) => (
  <>
    <PreviewCardStill src={film.backdrop}>
      <Button variant="glass" size="sm" icon={Pause} label={t("labsScreens.pausePreview")} />
    </PreviewCardStill>
    <TitleDetails film={film} />
  </>
);
TitlePreview.displayName = "TitlePreview";

export { TitlePreview };
