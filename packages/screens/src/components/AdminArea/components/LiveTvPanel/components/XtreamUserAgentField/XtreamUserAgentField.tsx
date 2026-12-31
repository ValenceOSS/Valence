import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { aboutQueries } from "@ValenceClient/query/aboutQueries";
import { valenceUserAgent } from "@ValenceCore/network/valenceUserAgent";
import { t } from "@ValenceI18n/t";
import { XTREAM_USER_AGENTS } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamUserAgentField/XTREAM_USER_AGENTS";
import type { XtreamUserAgentFieldProps } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamUserAgentField/XtreamUserAgentField.types";

type UserAgentChoice = "valence" | "vlc" | "chrome" | "custom";

/**
 * Which of the offered user agents one is, or that it is one of its own.
 *
 * @param userAgent - The user agent, or nothing for Valence's own.
 * @returns The choice it is.
 */
const userAgentChoiceOf = (userAgent: string | null): UserAgentChoice =>
  userAgent === null
    ? "valence"
    : userAgent === XTREAM_USER_AGENTS.vlc
      ? "vlc"
      : userAgent === XTREAM_USER_AGENTS.chrome
        ? "chrome"
        : "custom";

/**
 * The user agent a choice and what was typed for a custom one come to.
 *
 * @param choice - What was chosen.
 * @param typed - What was typed for a custom one.
 * @returns The user agent, or nothing for Valence's own, which a custom one left empty is too.
 */
const userAgentOf = (choice: UserAgentChoice, typed: string): string | null =>
  choice === "valence"
    ? null
    : choice === "custom"
      ? typed.trim() === ""
        ? null
        : typed.trim()
      : XTREAM_USER_AGENTS[choice];

/**
 * Which user agent an Xtream source asks its provider as: Valence's own, VLC's, which most providers
 * let in, a browser's, or one typed in, each shown as what it sends. Told the user agent it comes to
 * whenever it changes.
 *
 * @param initial - The user agent it starts at, or nothing for Valence's own.
 * @param onChange - Told the user agent, or nothing for Valence's own.
 */
const XtreamUserAgentField = ({ initial, onChange }: XtreamUserAgentFieldProps) => {
  const about = useQuery(aboutQueries.server());
  const ourVersion = about.data?.version ?? null;
  const [choice, setChoice] = useState<UserAgentChoice>(() => userAgentChoiceOf(initial));
  const [typed, setTyped] = useState(() =>
    userAgentChoiceOf(initial) === "custom" ? (initial ?? "") : "",
  );

  return (
    <>
      <Field
        label={t("screens.adminArea.xtreamUserAgentField.userAgent")}
        description={t(
          "screens.adminArea.xtreamUserAgentField.leaveItAsValenceUnlessYourProviderOnlyLetsCertainAppsIn",
        )}
      >
        <Select
          value={choice}
          showDetail
          onValueChange={(next) => {
            const chosen: UserAgentChoice =
              next === "vlc" || next === "chrome" || next === "custom" ? next : "valence";

            setChoice(chosen);
            onChange(userAgentOf(chosen, typed));
          }}
        >
          <SelectItem
            value="valence"
            detail={ourVersion === null ? undefined : valenceUserAgent(ourVersion)}
          >
            {t("common.valence")}
          </SelectItem>
          <SelectItem value="vlc" detail={XTREAM_USER_AGENTS.vlc}>
            {t("screens.adminArea.xtreamUserAgentField.vlc")}
          </SelectItem>
          <SelectItem value="chrome" detail={XTREAM_USER_AGENTS.chrome}>
            {t("common.chrome")}
          </SelectItem>
          <SelectItem value="custom">{t("screens.adminArea.addLibraryDialog.custom")}</SelectItem>
        </Select>
      </Field>
      {choice === "custom" ? (
        <Field label={t("screens.adminArea.xtreamUserAgentField.userAgentToSend")}>
          <Input
            value={typed}
            onValueChange={(value) => {
              setTyped(value);
              onChange(userAgentOf("custom", value));
            }}
            autoComplete="off"
          />
        </Field>
      ) : null}
    </>
  );
};

XtreamUserAgentField.displayName = "XtreamUserAgentField";

export { XtreamUserAgentField };
