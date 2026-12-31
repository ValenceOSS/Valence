import { useState } from "react";
import { Badge } from "@ValenceUI/Badge";
import { Button } from "@ValenceUI/Button";
import { SettingRow } from "@ValenceUI/SettingRow";
import { Switch } from "@ValenceUI/Switch";
import { TextField } from "@ValenceUI/TextField";
import { saveMusicBrainzServer } from "@ValenceClient/admin/saveMusicBrainzServer";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { t } from "@ValenceI18n/t";
import type {
  MusicBrainzServer,
  MusicBrainzServerChange,
} from "@ValenceContracts/schemas/MusicBrainzServer";
import type { MusicBrainzServerRowsProps } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/components/MusicBrainzServerRows/MusicBrainzServerRows.types";

/**
 * Which MusicBrainz server music is looked up on: musicbrainz.org, or a copy of the admin's own,
 * set from a field that opens beside it and checked by the server before it is kept. With a copy of
 * their own, a switch below says whether musicbrainz.org is asked while it can't be reached. What
 * was just saved stands until the settings read again arrive, so a change made in between never
 * sends what was there before, and nothing can be opened or closed while a change is being saved.
 *
 * @param server - The server as saved.
 * @param onSaved - Told once a change is saved.
 */
const MusicBrainzServerRows = ({ server, onSaved }: MusicBrainzServerRowsProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [address, setAddress] = useState(server.address);
  const [isSaving, setIsSaving] = useState(false);
  const [kept, setKept] = useState<MusicBrainzServer | null>(null);
  const [given, setGiven] = useState(server);

  if (given !== server) {
    setGiven(server);
    setKept(null);
  }

  const current = kept ?? server;
  const title = t("screens.adminArea.musicBrainzServerRows.musicBrainzServer");
  const fallbackTitle = t("screens.adminArea.musicBrainzServerRows.useMusicBrainzOrgWhenDown");
  const isOwn = current.address !== "";

  const save = (change: MusicBrainzServerChange, onKept: () => void = () => undefined) => {
    setIsSaving(true);

    void saveMusicBrainzServer(change).then((refusal) => {
      setIsSaving(false);

      if (
        tellOutcome(
          t("screens.adminArea.musicBrainzServerRows.musicBrainzServerSaved"),
          refusal?.message ?? null,
        )
      ) {
        setKept(change);
        onKept();
        onSaved();
      }
    });
  };

  const stopEditing = () => {
    setIsEditing(false);
  };

  return (
    <>
      <SettingRow
        title={title}
        info={
          <PanelCardInfo
            label={t("screens.adminArea.statStrip.aboutLabel", { label: title })}
            detail={t("screens.adminArea.musicBrainzServerRows.musicBrainzServerAbout")}
            align="start"
          />
        }
        description={
          isOwn
            ? t("screens.adminArea.musicBrainzServerRows.asksYourOwn", {
                address: current.address,
              })
            : t("screens.adminArea.musicBrainzServerRows.asksMusicBrainzOrg")
        }
      >
        {isEditing ? (
          <>
            <TextField
              label={t("screens.adminArea.musicBrainzServerRows.serverAddress")}
              isLabelHidden
              type="url"
              size="sm"
              autoComplete="off"
              value={address}
              onValueChange={setAddress}
              placeholder={t("screens.adminArea.musicBrainzServerRows.addressExample")}
              className="w-56 max-w-full"
            />
            <Button variant="ghost" size="sm" disabled={isSaving} onClick={stopEditing}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="confirm"
              size="sm"
              isLoading={isSaving}
              onClick={() => {
                save({ address: address.trim(), fallsBack: current.fallsBack }, stopEditing);
              }}
            >
              {t("common.save")}
            </Button>
          </>
        ) : (
          <>
            {isOwn ? (
              <Button
                variant="ghost"
                size="sm"
                isLoading={isSaving}
                onClick={() => {
                  save({ address: "", fallsBack: current.fallsBack });
                }}
              >
                {t("screens.adminArea.musicBrainzServerRows.useMusicBrainzOrg")}
              </Button>
            ) : (
              <Badge tone="quiet">
                {t("screens.adminArea.musicBrainzServerRows.musicBrainzOrg")}
              </Badge>
            )}
            <Button
              variant="secondary"
              size="sm"
              className="w-26"
              disabled={isSaving}
              onClick={() => {
                setAddress(current.address);
                setIsEditing(true);
              }}
            >
              {isOwn ? t("common.change") : t("screens.adminArea.musicBrainzServerRows.useYourOwn")}
            </Button>
          </>
        )}
      </SettingRow>

      {isOwn ? (
        <SettingRow
          title={fallbackTitle}
          info={
            <PanelCardInfo
              label={t("screens.adminArea.statStrip.aboutLabel", { label: fallbackTitle })}
              detail={t("screens.adminArea.musicBrainzServerRows.useMusicBrainzOrgWhenDownAbout")}
              align="start"
            />
          }
          description={t("screens.adminArea.musicBrainzServerRows.useMusicBrainzOrgWhenDownDetail")}
        >
          <Switch
            label={fallbackTitle}
            isLabelHidden
            isOn={current.fallsBack}
            disabled={isSaving}
            onToggle={() => {
              save({ address: current.address, fallsBack: !current.fallsBack });
            }}
          />
        </SettingRow>
      ) : null}
    </>
  );
};

MusicBrainzServerRows.displayName = "MusicBrainzServerRows";

export { MusicBrainzServerRows };
