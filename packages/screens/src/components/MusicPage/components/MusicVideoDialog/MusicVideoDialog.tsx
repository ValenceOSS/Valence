import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { EmbeddedVideo } from "@ValenceLabs/core/components/EmbeddedVideo/EmbeddedVideo";
import { catalogueTrailerUrl } from "@ValenceScreens/library/catalogueTrailerUrl";
import { setMusicVideo, useMusicVideo } from "@ValenceScreens/music/musicVideo";
import { t } from "@ValenceI18n/t";

/**
 * The music video a menu in the music section asked for, played the way a film's trailer is: in a
 * frame from the video host, over the page, with the host's own controls.
 */
const MusicVideoDialog = () => {
  const video = useMusicVideo();

  return (
    <Dialog
      label={
        video === null
          ? t("screens.musicPage.musicVideoDialog.musicVideo")
          : t("screens.musicPage.musicVideoDialog.titleTheVideo", { title: video.title })
      }
      open={video !== null}
      className="sm:w-[min(64rem,94vw)]"
      onOpenChange={(open) => {
        if (!open) {
          setMusicVideo(null);
        }
      }}
    >
      <DialogContent>
        {video === null ? null : (
          <EmbeddedVideo
            label={t("screens.musicPage.musicVideoDialog.titleTheVideo", { title: video.title })}
            src={catalogueTrailerUrl(video.videoKey)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

MusicVideoDialog.displayName = "MusicVideoDialog";

export { MusicVideoDialog };
