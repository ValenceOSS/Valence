import { PenSparkles as EditIcon } from "@keyline-icons/react";
import { useState } from "react";
import type { ProfileColour } from "@ValenceContracts/schemas/ViewerProfile";
import { Button } from "@ValenceUI/Button";
import { Icon } from "@ValenceUI/Icon";
import { PanelCard } from "@ValenceUI/PanelCard";
import { SettingList } from "@ValenceUI/SettingList";
import { SettingRow } from "@ValenceUI/SettingRow";
import { TextField } from "@ValenceUI/TextField";
import { AccountFace } from "@ValenceScreens/components/AdminArea/components/AccountFace/AccountFace";
import { useAccountEdit } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/useAccountEdit";
import { useKeptText } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/useKeptText";
import { UsernameField } from "@ValenceScreens/components/UsernameField/UsernameField";
import { DiscordIdSchema } from "@ValenceContracts/schemas/Account";
import { NAME_MAX, PROFILE_COLOURS } from "@ValenceContracts/schemas/ViewerProfile";
import { setAccountAvatar } from "@ValenceClient/admin/fetchAccounts";
import { notify } from "@ValenceUI/notify";
import { ColourRail } from "@ValenceScreens/components/ColourRail/ColourRail";
import { isColouredByItsPicture } from "@ValenceContracts/functions/isColouredByItsPicture";
import { useSettlingColour } from "@ValenceScreens/profiles/useSettlingColour";
import { t } from "@ValenceI18n/t";
import type { AccountProfilePageProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountProfilePage/AccountProfilePage.types";

/**
 * Whether a Discord ID typed is one, or left empty for none.
 *
 * @param value - What was typed.
 * @returns Whether it may be kept.
 */
const isDiscordId = (value: string): boolean =>
  value.trim() === "" || DiscordIdSchema.safeParse(value).success;

/**
 * Who somebody else's account is, as their own Profile page shows them: its face, name and colour
 * side by side, then the username and address it signs in with, then the Discord ID it is mentioned by. Each
 * is kept the moment it is settled, when its field is left or Enter is pressed, and put back with
 * Escape. A colour chosen goes on showing until the account is read again with it.
 *
 * @param account - The account.
 * @param isSendingFace - Whether a new face is on its way, which the face shows it is busy with.
 * @param onChangeFace - Told to change its face, or nothing where it may not be changed.
 * @param onKept - Told once a change was kept, so the account is read again.
 */
const AccountProfilePage = ({
  account,
  isSendingFace,
  onChangeFace,
  onKept,
}: AccountProfilePageProps) => {
  const keep = useAccountEdit(account.id, onKept);
  const faceColour = account.face?.colour ?? account.profile?.colour ?? null;
  const [sent, setSent] = useState<{ colour: ProfileColour; over: string | null } | null>(null);

  if (sent !== null && sent.over !== faceColour) {
    setSent(null);
  }

  const { moving, choose: chooseColour } = useSettlingColour((chosen) => {
    setSent({ colour: chosen, over: faceColour });
    void setAccountAvatar(account.id, { colour: chosen }).then((refused) => {
      if (refused === null) {
        onKept();
      } else {
        setSent(null);
        notify.failed(refused.message);
      }
    });
  });
  const colour = moving ?? sent?.colour ?? null;
  const shown =
    colour === null || account.face === null
      ? account
      : { ...account, face: { ...account.face, colour } };
  const name = useKeptText(
    account.name,
    (value) => keep({ name: value }),
    (value) => value !== "",
  );
  const username = useKeptText(
    account.username ?? "",
    (value) => keep({ username: value }),
    (value) => value !== "",
  );
  const email = useKeptText(account.email ?? "", (value) =>
    keep({ email: value === "" ? null : value }),
  );
  const discordId = useKeptText(
    account.discordId ?? "",
    (value) => keep({ discordId: value === "" ? null : value }),
    isDiscordId,
  );

  return (
    <div className="flex w-full flex-col gap-4">
      <PanelCard isFlush>
        <SettingList isInset>
          <div className="flex flex-wrap items-start gap-x-6 gap-y-4 py-4">
            {onChangeFace === null ? (
              <AccountFace account={shown} className="size-16 self-center text-xl" />
            ) : (
              <Button
                variant="ghost"
                size="none"
                isPill
                isIconOnly
                label={t("common.changePicture")}
                isLoading={isSendingFace}
                onClick={onChangeFace}
                className="relative shrink-0 self-center"
              >
                <AccountFace account={shown} className="size-16 text-xl" />

                <span className="absolute -end-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground ring-[3px] ring-[var(--card-face)]">
                  <Icon of={EditIcon} size={12} />
                </span>
              </Button>
            )}

            <div className="flex min-w-0 max-w-64 flex-[1_1_10rem] flex-col gap-1.5">
              <span className="text-[0.9375rem] font-semibold leading-tight text-text">
                {t("common.name")}
              </span>

              <TextField
                label={t("common.name")}
                isLabelHidden
                value={name.value}
                onValueChange={(next) => {
                  name.onValueChange(next.slice(0, NAME_MAX));
                }}
                onBlur={name.onBlur}
                onKeyDown={name.onKeyDown}
                {...(name.value.trim() === "" ? { error: t("common.enterAName") } : {})}
                size="lg"
              />
            </div>

            {onChangeFace === null ||
            (account.face !== null && isColouredByItsPicture(account.face.avatar)) ? null : (
              <ColourRail
                value={colour ?? faceColour ?? PROFILE_COLOURS[0]}
                onChange={chooseColour}
              />
            )}
          </div>
        </SettingList>
      </PanelCard>

      <PanelCard title={t("common.signingIn")} isFlush>
        <SettingList isInset>
          <SettingRow title={t("common.username")}>
            <UsernameField
              value={username.value}
              onValueChange={username.onValueChange}
              onBlur={username.onBlur}
              onKeyDown={username.onKeyDown}
              userId={account.id}
              current={account.username}
              {...(account.username !== null && username.value.trim() === ""
                ? { problem: t("common.enterAUsername") }
                : {})}
              isLabelHidden
              className="w-64"
            />
          </SettingRow>

          <SettingRow
            title={t("common.email")}
            description={t("screens.adminArea.accountsPanel.leaveItEmptyForNoAddress")}
          >
            <TextField
              label={t("common.email")}
              isLabelHidden
              type="email"
              value={email.value}
              onValueChange={email.onValueChange}
              onBlur={email.onBlur}
              onKeyDown={email.onKeyDown}
              className="w-64"
            />
          </SettingRow>
        </SettingList>
      </PanelCard>

      <PanelCard title={t("screens.adminArea.webhookFields.discord")} isFlush>
        <SettingList isInset>
          <SettingRow
            title={t("screens.adminArea.accountsPanel.discordIdOptional")}
            description={t("screens.adminArea.accountsPanel.discordIdMentionedOnRequests")}
          >
            <TextField
              label={t("screens.adminArea.accountsPanel.discordIdOptional")}
              isLabelHidden
              value={discordId.value}
              onValueChange={discordId.onValueChange}
              onBlur={discordId.onBlur}
              onKeyDown={discordId.onKeyDown}
              autoComplete="off"
              {...(isDiscordId(discordId.value)
                ? {}
                : { error: t("screens.adminArea.accountsPanel.discordIdIsDigits") })}
              className="w-64"
            />
          </SettingRow>
        </SettingList>
      </PanelCard>
    </div>
  );
};

AccountProfilePage.displayName = "AccountProfilePage";

export { AccountProfilePage };
