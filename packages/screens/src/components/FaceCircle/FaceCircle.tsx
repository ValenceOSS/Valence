import { useEffect, useState } from "react";
import { FramedPicture } from "@ValenceLabs/core/components/FramedPicture/FramedPicture";
import { PICTURE_ASPECTS } from "@ValenceContracts/constants/PICTURE_ASPECTS";
import { useFileAddress } from "@ValenceScreens/pictures/useFileAddress";
import { reduced } from "@ValenceLabs/core/animations/reduced";
import { cn } from "@ValenceLabs/core/functions/cn";
import { TILE_CORNERS } from "@ValenceScreens/components/FaceCircle/TILE_CORNERS";
import { profileInitial } from "@ValenceContracts/schemas/ViewerProfile";
import { framedPictureUrl } from "@ValenceContracts/functions/framedPictureUrl";
import { toneOfFilter } from "@ValenceContracts/functions/toneOfFilter";
import { LETTER_FONT_LOOKS } from "@ValenceScreens/library/LETTER_FONT_LOOKS";
import { FaceLetter } from "@ValenceScreens/components/FaceLetter/FaceLetter";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";
import { facePaint } from "@ValenceClient/profiles/facePaint";
import type { FaceCircleProps } from "@ValenceScreens/components/FaceCircle/FaceCircle.types";

const RETRIES = 2;

const RETRY_AFTER_MS = 1500;

/**
 * Draws a name, a colour and an avatar as a circle — a photograph sat in its frame, a drawn
 * avatar, the picture an orb or a drawing was saved as, or an initial — and shows a picture being uploaded before the server
 * has taken it, so choosing one feels immediate.
 *
 * A picture the server cannot produce falls back to the initial, after asking twice more a moment
 * apart, so a server that was slow or briefly out of reach does not leave the initial behind for
 * good. Whatever is being drawn says it
 * has one whenever a filename is stored against it, and the file behind that name can be gone — a
 * volume that was never mapped, a directory that moved — so without this a wall of them draws as
 * broken images, which reads as the software being broken rather than one picture being missing.
 *
 * Takes the address to load from rather than working it out, because a person's picture and a
 * household's are served by two different routes and everything else about drawing them is the same.
 * A photograph the server has framed is asked for as that square and drawn as it comes; one being
 * chosen, or one from a server that does not frame them, is framed here.
 *
 * @param name - Whose initial to fall back to.
 * @param colour - The background behind that initial, and behind a drawn avatar drawn on it, painted
 *   here so a colour being chosen shows at once rather than when a drawing made on it arrives.
 * @param avatar - Which of the three kinds of face this is.
 * @param source - Where the picture is served from.
 * @param pending - A picture being uploaded, drawn in place of the stored one.
 * @param className - Extra classes for the caller's own layout.
 */
const FaceCircle = ({
  name,
  colour,
  avatar,
  source,
  pending = null,
  shape = "circle",
  isLifted = false,
  className,
}: FaceCircleProps) => {
  const chosen = useFileAddress(pending);
  const [isMissing, setIsMissing] = useState(false);
  const [tries, setTries] = useState(0);
  const isStill = reduced();

  useEffect(() => {
    setIsMissing(false);
    setTries(0);
  }, [source]);

  const failed = () => {
    if (tries >= RETRIES) {
      setIsMissing(true);

      return;
    }

    setTimeout(
      () => {
        setTries((was) => was + 1);
      },
      RETRY_AFTER_MS * (tries + 1),
    );
  };

  const isMoving =
    chosen === null
      ? avatar.kind === "photo" && avatar.isVideo
      : pending?.type.startsWith("video/") === true;
  const isServerFramed = chosen === null && avatar.kind === "photo" && avatar.hasFramedPicture;
  const asked = isServerFramed ? framedPictureUrl(source) : source;
  const address =
    chosen ??
    (tries === 0 ? asked : `${asked}${asked.includes("?") ? "&" : "?"}try=${tries.toString()}`);
  const showsPicture = chosen !== null || (avatar.kind !== "initial" && !isMissing);
  const frame = avatar.kind === "photo" && !isServerFramed ? avatar.frame : null;
  const tone = avatar.kind === "photo" && !isServerFramed ? toneOfFilter(avatar.filter) : null;
  const letter = avatar.kind === "initial" ? LETTER_FONT_LOOKS[avatar.font] : null;
  const paint = facePaint(colour, avatar.kind === "initial" ? avatar.colourTo : null);
  const isOnColour = avatar.kind === "drawn" && avatar.isOnColour === true;

  return (
    <span
      style={{
        ...(showsPicture ? (isOnColour ? { backgroundColor: colour } : {}) : paint.style),
        ...(letter === null ? {} : { fontFamily: letter.family, fontWeight: letter.weight }),
      }}
      className={cn(
        "relative isolate flex items-center justify-center overflow-hidden bg-wash font-semibold",
        !showsPicture && paint.ink === "dark" ? "text-ink" : "text-mist",
        shape === "circle" ? "rounded-full [corner-shape:round]" : TILE_CORNERS,
        isLifted && "shadow-lg",
        className,
      )}
    >
      {!showsPicture ? (
        <FaceLetter
          letter={profileInitial(name)}
          family={(letter ?? LETTER_FONT_LOOKS[PLUS_JAKARTA_SANS_AS_STORED]).family}
          weight={(letter ?? LETTER_FONT_LOOKS[PLUS_JAKARTA_SANS_AS_STORED]).weight}
        />
      ) : isMoving ? (
        <video
          src={isStill ? `${address}#t=0.001` : address}
          autoPlay={!isStill}
          muted
          loop={!isStill}
          preload={isStill ? "auto" : undefined}
          playsInline
          aria-hidden
          className="h-full w-full object-cover"
          onError={failed}
        />
      ) : (
        <FramedPicture
          src={address}
          frame={frame}
          aspect={PICTURE_ASPECTS.face}
          tone={tone}
          onError={failed}
        />
      )}
    </span>
  );
};

FaceCircle.displayName = "FaceCircle";

export { FaceCircle };
