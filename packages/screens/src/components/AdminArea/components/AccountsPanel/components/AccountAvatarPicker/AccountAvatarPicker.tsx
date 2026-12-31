import { drawnAvatarUrl } from "@ValenceContracts/functions/drawnAvatarUrl";
import { colourName } from "@ValenceClient/profiles/colourName";
import { useState } from "react";
import { Icon } from "@ValenceUI/Icon";
import { Image as ImageIcon, RefreshCw as RefreshCwIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceUI/Button";
import { FilePicker } from "@ValenceUI/FilePicker";
import { FormField } from "@ValenceUI/FormField";
import { AVATAR_STYLES, PROFILE_COLOURS } from "@ValenceContracts/schemas/ViewerProfile";
import { PICTURE_LIMITS } from "@ValenceContracts/constants/PICTURE_LIMITS";
import { FramePictureDialog } from "@ValenceScreens/components/FramePictureDialog/FramePictureDialog";
import { PICTURE_ASPECTS } from "@ValenceContracts/constants/PICTURE_ASPECTS";
import { HouseholdFace } from "@ValenceScreens/components/HouseholdFace/HouseholdFace";
import type { AccountAvatarPickerProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountAvatarPicker/AccountAvatarPicker.types";
import { t } from "@ValenceI18n/t";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const PHOTO_TYPES = "image/jpeg,image/png,image/webp,image/avif,image/gif";

/**
 * An account's picture, drawn face and colour, changed on its behalf. Held as a draft like the rest
 * of the Display tab — nothing here reaches the server until the dialog is saved.
 *
 * @param accountId - Whose account it is, which is what the picture is addressed by.
 * @param face - Its household, or null where it has none yet.
 * @param draft - How it would look if saved.
 * @param onDraft - Told what changed.
 * @param isOwnAccount - Whether it is the signed-in account's own, whose picture is read from its
 *   own address and which goes back to its owner's face rather than to an initial.
 */
const AccountAvatarPicker = ({
  accountId,
  face,
  draft,
  onDraft,
  isOwnAccount = false,
}: AccountAvatarPickerProps) => {
  const seed = accountId;
  const [framing, setFraming] = useState<File | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <FormField
        label={t("common.picture")}
        description={
          draft.photo === null
            ? isOwnAccount
              ? t("screens.accountsPanel.accountAvatarPicker.aPhotoOrAnIllustratedAvatar")
              : t("screens.accountsPanel.accountAvatarPicker.aPhotographOneOfTheDrawn")
            : t("screens.accountsPanel.accountAvatarPicker.nameSavedWhenYouSaveThis", {
                name: draft.photo.name,
              })
        }
      >
        <div className="flex items-center gap-3">
          <HouseholdFace
            shape="tile"
            household={{
              name: face?.name ?? "",
              colour: draft.colour,
              avatar: draft.avatar,
              updatedAt: face?.updatedAt ?? "",
            }}
            {...(isOwnAccount ? {} : { accountId })}
            pending={draft.photo}
            className="size-9 shrink-0 text-xs"
          />

          <FilePicker
            label={t("screens.accountsPanel.accountAvatarPicker.uploadAPicture")}
            accept={PHOTO_TYPES}
            size="sm"
            onPick={setFraming}
          >
            <Icon of={ImageIcon} size={15} />
            {t("common.upload")}
          </FilePicker>

          <FramePictureDialog
            file={framing}
            limits={PICTURE_LIMITS.face}
            aspect={PICTURE_ASPECTS.face}
            shape="circle"
            onClose={() => {
              setFraming(null);
            }}
            onUse={(file, frame) => {
              setFraming(null);
              onDraft({
                photo: file,
                avatar: { kind: "photo", isVideo: false, frame, hasFramedPicture: false },
              });
            }}
          />
        </div>
      </FormField>

      <FormField
        label={t("screens.accountsPanel.accountAvatarPicker.drawnFace")}
        description={t("screens.accountsPanel.accountAvatarPicker.whereAPhotographIsNotWanted")}
      >
        <div className="flex flex-wrap items-center gap-2">
          {AVATAR_STYLES.map((style) => (
            <Button
              key={style}
              variant="bare"
              size="none"
              label={t("common.useTheStyleFace", { style })}
              isActive={draft.avatar.kind === "drawn" && draft.avatar.style === style}
              className={`size-8 overflow-hidden rounded-lg bg-subtle transition-transform ${
                draft.avatar.kind === "drawn" && draft.avatar.style === style
                  ? "ring-2 ring-primary"
                  : "hover-hover:hover:scale-105"
              }`}
              onClick={() => {
                onDraft({ avatar: { kind: "drawn", style, seed }, photo: null });
              }}
            >
              <img
                src={drawnAvatarUrl(style, seed)}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </Button>
          ))}

          {isOwnAccount ? null : (
            <Button
              variant="ghost"
              size="sm"
              isIconOnly
              label={t("screens.accountsPanel.accountAvatarPicker.useTheirInitialInstead")}
              onClick={() => {
                onDraft({
                  avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
                  photo: null,
                });
              }}
            >
              <Icon of={RefreshCwIcon} size={16} />
            </Button>
          )}
        </div>
      </FormField>

      <FormField
        label={t("common.colour")}
        description={
          isOwnAccount
            ? t("screens.accountsPanel.accountAvatarPicker.theBackgroundBehindTheAvatar")
            : t("screens.accountsPanel.accountAvatarPicker.theBackgroundBehindTheirInitialAnd")
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          {PROFILE_COLOURS.map((option) => (
            <Button
              key={option}
              variant="bare"
              size="none"
              label={colourName(option)}
              isActive={option === draft.colour}
              style={{ backgroundColor: option }}
              className={`size-6 rounded-full transition-transform ${
                option === draft.colour
                  ? "ring-2 ring-primary ring-offset-2 ring-offset-[var(--color-surface-raised)]"
                  : "hover-hover:hover:scale-105"
              }`}
              onClick={() => {
                onDraft({ colour: option });
              }}
            />
          ))}
        </div>
      </FormField>
    </div>
  );
};

AccountAvatarPicker.displayName = "AccountAvatarPicker";

export { AccountAvatarPicker };
