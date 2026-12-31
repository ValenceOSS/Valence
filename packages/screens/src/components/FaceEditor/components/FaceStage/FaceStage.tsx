import { FaceCircle } from "@ValenceScreens/components/FaceCircle/FaceCircle";
import { PictureFramer } from "@ValenceLabs/core/components/PictureFramer/PictureFramer";
import { MOST_FRAME_ZOOM } from "@ValenceContracts/constants/MOST_FRAME_ZOOM";
import { PICTURE_ASPECTS } from "@ValenceContracts/constants/PICTURE_ASPECTS";
import type { FaceStageProps } from "@ValenceScreens/components/FaceEditor/components/FaceStage/FaceStage.types";
import { t } from "@ValenceI18n/t";

const STAGE = "aspect-square w-full";

/**
 * The face being made, large, in the one place it stays whichever kind of face is being made: a
 * photograph to be dragged into its circle and drawn nearer, with the rest of it faded around the
 * circle, or else the face itself, the same size in the same spot.
 *
 * @param name - Whose face, for the initial.
 * @param colour - The colour behind an initial.
 * @param avatar - The face as it stands in the editor.
 * @param source - Where the saved picture is served from.
 * @param pending - A picture chosen here and not saved yet.
 * @param framing - The whole photograph, where it sits, the filter it is drawn in, and what to tell
 *   as it moves, while a photograph is being placed.
 */
const FaceStage = ({ name, colour, avatar, source, pending, framing }: FaceStageProps) =>
  framing === null ? (
    <div
      className={`${STAGE} [corner-shape:round] grid place-items-center rounded-[calc(40px*var(--round))] bg-wash`}
    >
      <FaceCircle
        name={name}
        colour={colour}
        avatar={avatar}
        source={source}
        pending={pending}
        className="size-40 text-6xl"
      />
    </div>
  ) : (
    <div className="flex flex-col gap-2">
      <PictureFramer
        src={framing.picture}
        frame={framing.frame}
        aspect={PICTURE_ASPECTS.face}
        tone={framing.tone}
        mostZoom={MOST_FRAME_ZOOM}
        label={t("common.wherePictureSits")}
        shape="circle"
        onFrame={framing.onFrame}
        className={STAGE}
      />
      <p className="text-center text-xs text-muted">{t("common.dragToMovePinchToZoom")}</p>
    </div>
  );

FaceStage.displayName = "FaceStage";

export { FaceStage };
