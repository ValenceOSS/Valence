import {
  Lock as LockFilledIcon,
  LockOff as LockOffFilledIcon,
  Stroller as StrollerFilledIcon,
} from "@keyline-icons/react/fill";
import { profileAvatarUrl } from "@ValenceContracts/schemas/ViewerProfile";
import { t } from "@ValenceI18n/t";
import { cn } from "@ValenceLabs/core/functions/cn";
import { TILE_CORNERS } from "@ValenceScreens/components/FaceCircle/TILE_CORNERS";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { FaceCircle } from "@ValenceScreens/components/FaceCircle/FaceCircle";
import type { ProfileFaceProps } from "@ValenceScreens/components/ProfileFace/ProfileFace.types";

const MARK =
  "absolute -bottom-[4%] z-10 flex size-[36%] max-h-10 min-h-[1.125rem] max-w-10 min-w-[1.125rem] items-center justify-center rounded-full bg-raised shadow";

/**
 * Draws what a profile looks like — their photograph, their drawn avatar, or their initial — with
 * its marks over its lower right corner: a small pram for a kids' profile and, where asked, its PIN
 * at the very corner with the pram beside it — a lock where it has one, a struck-through lock where it needs one and has
 * none, its picture greyed out until it has one.
 *
 * @param profile - Whose face to draw.
 * @param pending - A photograph being uploaded, drawn in place of the stored one.
 * @param showsPin - Whether to mark the profile's PIN, or that it needs one.
 * @param isUnmarked - Whether to draw the face alone, with no mark at all, as a face too small to
 *   carry one does.
 * @param className - Extra classes for the caller's own layout.
 */
const ProfileFace = ({
  profile,
  pending = null,
  shape = "circle",
  isLifted = false,
  showsPin = false,
  isUnmarked = false,
  className,
}: ProfileFaceProps) => {
  const face = (sized: string | undefined) => (
    <FaceCircle
      name={profile.name}
      colour={profile.colour}
      avatar={profile.avatar}
      source={profileAvatarUrl(profile)}
      pending={pending}
      shape={shape}
      isLifted={isLifted}
      {...(sized === undefined ? {} : { className: sized })}
    />
  );

  const isWaiting = showsPin && profile.needsAPin === true;
  const hasPinMark = showsPin && (profile.needsAPin === true || profile.hasPin);
  const marks = [
    ...(profile.isKids
      ? [
          {
            id: "kids",
            side: hasPinMark ? "end-[26%]" : "-end-[4%]",
            of: StrollerFilledIcon,
            tone: "text-muted",
            label: t("screens.profileFace.kidsProfile"),
          },
        ]
      : []),
    ...(!showsPin
      ? []
      : profile.needsAPin === true
        ? [
            {
              id: "pin",
              side: "-end-[4%]",
              of: LockOffFilledIcon,
              tone: "text-warning",
              label: t("screens.profileFace.pinSetupRequired"),
            },
          ]
        : profile.hasPin
          ? [
              {
                id: "pin",
                side: "-end-[4%]",
                of: LockFilledIcon,
                tone: "text-muted",
                label: t("screens.whoIsWatching.hasAPin"),
              },
            ]
          : []),
  ];

  if (isUnmarked || marks.length === 0) {
    return face(className);
  }

  return (
    <span
      data-slot="marked-face"
      className={cn(
        "relative isolate inline-flex shrink-0",
        shape === "circle" ? "rounded-full" : TILE_CORNERS,
        className,
      )}
    >
      {face(isWaiting ? "size-full opacity-40 grayscale" : "size-full")}

      {marks.map((mark) => (
        <span key={mark.id} className={cn(MARK, mark.side, mark.tone)}>
          <Icon of={mark.of} className="size-[58%]" label={mark.label} />
        </span>
      ))}
    </span>
  );
};

ProfileFace.displayName = "ProfileFace";

export { ProfileFace };
