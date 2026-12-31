import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ImagePlus as ImagePlusIcon } from "@keyline-icons/react";
import { PICTURE_ASPECTS } from "@ValenceContracts/constants/PICTURE_ASPECTS";
import { PICTURE_LIMITS } from "@ValenceContracts/constants/PICTURE_LIMITS";
import type { RadioIconScope } from "@ValenceContracts/schemas/RadioStation";
import type { PhotoFrame } from "@ValenceContracts/schemas/ViewerProfile";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { MonogramArt } from "@ValenceLabs/core/components/MonogramArt/MonogramArt";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { FileInput } from "@ValenceLabs/core/components/FileInput/FileInput";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { radioQueries } from "@ValenceClient/query/radioQueries";
import {
  giveStationIconAddress,
  resetStationIcon,
  uploadStationIcon,
} from "@ValenceClient/radio/fetchRadio";
import { useWhatIMayDo } from "@ValenceClient/session/useWhatIMayDo";
import { FramePictureDialog } from "@ValenceScreens/components/FramePictureDialog/FramePictureDialog";
import type { StationIconDialogProps } from "@ValenceScreens/components/StationTile/components/StationIconDialog/StationIconDialog.types";
import { t } from "@ValenceI18n/t";

const PICTURES = "image/jpeg,image/png,image/webp,image/avif,image/gif";

/**
 * Changes the icon a radio station is drawn with: a picture uploaded and framed in its square, or
 * an image address, previewed in the square and the circle it is shown in, and put back to the logo
 * the station came with. An administrator changes it for everyone, anybody else for themselves.
 *
 * @param station - The station.
 * @param isOpen - Whether it is open.
 * @param onClose - Told to close.
 */
const StationIconDialog = ({ station, isOpen, onClose }: StationIconDialogProps) => {
  const cache = useQueryClient();
  const { may } = useWhatIMayDo();
  const isAdmin = may("library.edit");
  const [scope, setScope] = useState<RadioIconScope>(isAdmin ? "everyone" : "mine");
  const [address, setAddress] = useState("");
  const [framing, setFraming] = useState<File | null>(null);
  const [picked, setPicked] = useState<{ file: File; frame: PhotoFrame; url: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isWeb = /^https?:\/\/\S+$/iu.test(address.trim());
  const preview =
    picked?.url ?? (isWeb && address.trim() !== "" ? address.trim() : station.logoUrl);
  const mayReset = station.iconScope !== null && (station.iconScope === "mine" || isAdmin);

  useEffect(
    () => () => {
      if (picked !== null) {
        URL.revokeObjectURL(picked.url);
      }
    },
    [picked],
  );

  const finish = (isDone: boolean) => {
    setIsSaving(false);

    if (!isDone) {
      return;
    }

    setAddress("");
    setPicked(null);
    void cache.invalidateQueries({ queryKey: radioQueries.key });
    worked(t("screens.radio.nameHasANewIcon", { name: station.name }));
    onClose();
  };

  return (
    <>
      <Dialog
        label={t("screens.radio.changeIcon")}
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) {
            onClose();
          }
        }}
        focusFirst
      >
        <DialogHeader>
          <DialogTitle>{t("screens.radio.changeIcon")}</DialogTitle>
          <DialogSubtitle>
            {t("screens.radio.changeIconDetail", { name: station.name })}
          </DialogSubtitle>
        </DialogHeader>

        <DialogContent>
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-center gap-6">
              {(["rounded-md", "rounded-full"] as const).map((shape) => (
                <span
                  key={shape}
                  className={`relative flex size-24 items-center justify-center overflow-hidden bg-raised ${shape === "rounded-md" ? "rounded-tile" : shape}`}
                >
                  {preview === null ? (
                    <MonogramArt title={station.name} />
                  ) : (
                    <img src={preview} alt="" className="h-full w-full object-contain" />
                  )}
                </span>
              ))}
            </div>

            {isAdmin ? (
              <ToggleGroup
                label={t("screens.radio.whoTheIconIsFor")}
                fill
                value={scope}
                onValueChange={(id) => {
                  setScope(id === "mine" ? "mine" : "everyone");
                }}
              >
                <Toggle value="everyone">
                  {t("screens.adminArea.contentRatingField.forEveryone")}
                </Toggle>
                <Toggle value="mine">{t("screens.radio.justForMe")}</Toggle>
              </ToggleGroup>
            ) : null}

            <FileInput
              look="button"
              accept={PICTURES}
              variant="secondary"
              icon={ImagePlusIcon}
              value={[]}
              onFilesChange={(files) => {
                setFraming(files[0] ?? null);
              }}
            >
              {t("screens.accountsPanel.accountAvatarPicker.uploadAPicture")}
            </FileInput>

            <Field label={t("screens.radio.imageAddress")}>
              <Input
                type="url"
                value={address}
                onValueChange={(value) => {
                  setAddress(value);
                  setPicked(null);
                }}
                placeholder="https://"
              />
            </Field>
          </div>
        </DialogContent>

        <DialogFooter
          lead={
            mayReset ? (
              <Button
                variant="ghost"
                size="sm"
                loading={isSaving}
                onClick={() => {
                  setIsSaving(true);
                  void resetStationIcon(station.key, station.iconScope ?? scope).then(finish);
                }}
              >
                {t("screens.adminArea.customMessageCard.resetToDefault")}
              </Button>
            ) : undefined
          }
          dismiss={{ label: t("common.cancel"), onChoose: onClose }}
          confirm={{
            label: t("screens.radio.saveIcon"),
            disabled: picked === null && !isWeb,
            loading: isSaving,
            onChoose: () => {
              setIsSaving(true);

              if (picked !== null) {
                void uploadStationIcon(station.key, picked.file, picked.frame, scope).then(
                  (wrong) => {
                    if (wrong !== null) {
                      failed(wrong);
                    }

                    finish(wrong === null);
                  },
                );

                return;
              }

              void giveStationIconAddress(station.key, address.trim(), scope).then((isGiven) => {
                if (!isGiven) {
                  failed(t("common.thatCouldNotBeSavedTryAgain"));
                }

                finish(isGiven);
              });
            },
          }}
        />
      </Dialog>

      <FramePictureDialog
        file={framing}
        limits={PICTURE_LIMITS.artwork}
        aspect={PICTURE_ASPECTS.cover}
        onClose={() => {
          setFraming(null);
        }}
        onUse={(file, frame) => {
          setFraming(null);
          setAddress("");
          setPicked({ file, frame, url: URL.createObjectURL(file) });
        }}
      />
    </>
  );
};

StationIconDialog.displayName = "StationIconDialog";

export { StationIconDialog };
