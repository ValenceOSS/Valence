import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PenSparkles as EditIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { useProfileSetting } from "@ValenceScreens/profiles/useProfileSetting";
import { NAME_MAX, PROFILE_COLOURS } from "@ValenceContracts/schemas/ViewerProfile";
import { ProfileFace } from "@ValenceScreens/components/ProfileFace/ProfileFace";
import { KeptFaceEditor } from "@ValenceScreens/components/KeptFaceEditor/KeptFaceEditor";
import { ColourRail } from "@ValenceScreens/components/ColourRail/ColourRail";
import { isColouredByItsPicture } from "@ValenceContracts/functions/isColouredByItsPicture";
import { useSettlingColour } from "@ValenceScreens/profiles/useSettlingColour";
import { t } from "@ValenceI18n/t";
import type { IdentityRowsProps } from "@ValenceScreens/components/IdentityRows/IdentityRows.types";

/**
 * Who the profile watching is to everybody else: its face, its name and the colour behind it, side
 * by side, the colour moving below the name where there is not room and its swatches scrolling
 * sideways on a rail with its own scrollbar rather than wrapping, each kept the moment it is settled. The name is kept when somebody leaves the field or presses Enter
 * rather than with every letter, and a colour once the picker stops moving, so a stranger never
 * sees half a name or a run of colours on the way to one.
 *
 * @param onKept - Told when a change was kept, so whatever shows the profile elsewhere can catch up.
 * @param onCustomise - Opens where the profile is dressed up, in place of the picture editor, when
 *   the pencil on the face is pressed.
 */
const IdentityRows = ({ onKept, onCustomise }: IdentityRowsProps) => {
  const profile = useQuery(profileQueries.watching()).data ?? null;
  const keep = useProfileSetting(onKept);
  const [typed, setTyped] = useState<string | null>(null);
  const [sending, setSending] = useState<File | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const { moving: colour, choose: chooseColour } = useSettlingColour((chosen) => {
    keep({ colour: chosen });
  });

  const keepName = () => {
    if (typed === null || profile === null) {
      return;
    }

    const name = typed.trim();

    setTyped(null);

    if (name === "" || name === profile.name) {
      return;
    }

    keep({ name });
  };

  return (
    <>
      <ListRow
        title={t("screens.accountArea.profileSettings.displayName")}
        media={
          <Button
            variant="plain"
            shape="pill"
            morph={false}
            label={t(
              onCustomise === undefined ? "common.changePicture" : "phone.theAccount.editProfile",
            )}
            aria-label={t(
              onCustomise === undefined ? "common.changePicture" : "phone.theAccount.editProfile",
            )}
            tooltip
            disabled={profile === null}
            loading={sending !== null}
            onClick={() => {
              if (onCustomise === undefined) {
                setIsEditing(true);

                return;
              }

              onCustomise();
            }}
            className="relative"
          >
            {profile === null ? (
              <span className="size-16 rounded-full bg-wash" />
            ) : (
              <ProfileFace
                profile={colour === null ? profile : { ...profile, colour }}
                pending={sending}
                className="size-16 text-xl"
              />
            )}

            <span className="absolute -end-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-primary text-on-primary ring-[3px] ring-raised">
              <Icon of={EditIcon} size={12} />
            </span>
          </Button>
        }
      >
        <Field label={t("screens.accountArea.profileSettings.displayName")} hideLabel>
          <Input
            value={typed ?? profile?.name ?? ""}
            onValueChange={(next) => {
              setTyped(next.slice(0, NAME_MAX));
            }}
            onBlur={keepName}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.currentTarget.blur();
              }

              if (event.key === "Escape" && typed !== null) {
                event.preventDefault();
                event.stopPropagation();
                setTyped(null);
              }
            }}
            placeholder={t("common.yourName")}
            disabled={profile === null}
          />
        </Field>
      </ListRow>

      {profile !== null && isColouredByItsPicture(profile.avatar) ? null : (
        <ColourRail
          value={colour ?? profile?.colour ?? PROFILE_COLOURS[3]}
          onChange={(next) => {
            if (profile !== null) {
              chooseColour(next);
            }
          }}
        />
      )}

      {profile === null ? null : (
        <KeptFaceEditor
          profile={profile}
          isOpen={isEditing}
          onClose={() => {
            setIsEditing(false);
          }}
          onSending={setSending}
          onKept={onKept}
        />
      )}
    </>
  );
};

IdentityRows.displayName = "IdentityRows";

export { IdentityRows };
