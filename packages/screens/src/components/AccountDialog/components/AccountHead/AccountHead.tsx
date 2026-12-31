import { useQuery } from "@tanstack/react-query";
import { AvatarBorder } from "@ValenceLabs/core/components/AvatarBorder/AvatarBorder";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { StyledName } from "@ValenceLabs/core/components/StyledName/StyledName";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { useWatchingMay } from "@ValenceClient/profiles/useWatchingMay";
import { PLAIN_LOOK } from "@ValenceContracts/schemas/ProfileLook";
import { FaceRing } from "@ValenceScreens/components/FaceRing/FaceRing";
import { ProfileFace } from "@ValenceScreens/components/ProfileFace/ProfileFace";
import { faceOfDraft } from "@ValenceScreens/components/ProfileStudio/faceOfDraft";
import { LETTER_FONT_LOOKS } from "@ValenceScreens/library/LETTER_FONT_LOOKS";
import { t } from "@ValenceI18n/t";
import type { ReactNode } from "react";
import type { AccountHeadProps } from "@ValenceScreens/components/AccountDialog/components/AccountHead/AccountHead.types";

/**
 * Whose account is open, at the top of its list as the phone shows it: the profile's face large in
 * the middle, in the border it chose or a ring of glass, its name in the style it chose with any
 * marks such as being an admin beside it, and since when it has been watching. While the profile
 * is being dressed up it shows the draft rather than what is kept. Pressing the face opens where
 * it is dressed up, unless the profile may not change its settings, when the face is only shown.
 *
 * @param marks - Badges beside the name, such as being an admin.
 * @param draft - What the profile is being changed to, while it is.
 * @param onEdit - Opens where the profile is dressed up.
 */
const AccountHead = ({ marks, draft = null, onEdit }: AccountHeadProps) => {
  const kept = useQuery(profileQueries.watching()).data ?? null;
  const mayChange = useWatchingMay("mayChangeSettings");
  const look = draft?.look ?? kept?.look ?? PLAIN_LOOK;
  const face = kept === null ? null : faceOfDraft(kept, draft ?? { look, face: null });
  const font = look.nameStyle === null ? null : LETTER_FONT_LOOKS[look.nameStyle.font];
  const since =
    kept === null
      ? null
      : new Date(kept.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" });

  const drawn = (picture: ReactNode): ReactNode =>
    look.border === null ? (
      <FaceRing className="size-23 [corner-shape:round]">{picture}</FaceRing>
    ) : (
      <AvatarBorder
        kind={look.border.kind}
        colour={look.border.colour}
        to={look.border.to}
        className="size-23 [--bw:4px]"
      >
        {picture}
      </AvatarBorder>
    );

  const picture =
    face === null ? null : (
      <ProfileFace
        profile={face.profile}
        pending={face.pending}
        shape="circle"
        className="size-full text-2xl"
      />
    );

  return (
    <div className="flex flex-col items-center gap-2 px-1 pb-1 text-center">
      {face === null ? (
        <span className="size-23 shrink-0 rounded-full bg-wash" />
      ) : !mayChange ? (
        drawn(picture)
      ) : (
        <Button
          variant="plain"
          shape="pill"
          morph={false}
          label={t("phone.theAccount.editProfile")}
          aria-label={t("phone.theAccount.editProfile")}
          tooltip
          onClick={onEdit}
        >
          {drawn(picture)}
        </Button>
      )}

      <div className="flex max-w-full min-w-0 flex-col items-center gap-0.5">
        <span className="flex max-w-full min-w-0 items-center justify-center gap-2">
          {look.nameStyle === null || font === null ? (
            <span className="truncate text-lg font-semibold text-text">{kept?.name ?? ""}</span>
          ) : (
            <StyledName
              family={font.family}
              weight={font.weight}
              colour={look.nameStyle.colour}
              to={look.nameStyle.to}
              effect={look.nameStyle.effect}
              className="text-xl"
            >
              {kept?.name ?? ""}
            </StyledName>
          )}
          {marks}
        </span>

        {since === null ? null : (
          <span className="truncate text-xs font-medium text-text/80">
            {t("common.watchingSince", { when: since })}
          </span>
        )}
      </div>
    </div>
  );
};

AccountHead.displayName = "AccountHead";

export { AccountHead };
