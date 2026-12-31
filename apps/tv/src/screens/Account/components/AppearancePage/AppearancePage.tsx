import { useRef, useState } from "react";
import { StyleSheet, Text } from "react-native";
import type { View } from "react-native";
import { keepPluginTheme } from "@ValenceClient/plugins/keepPluginTheme";
import { usePluginThemeChoice } from "@ValenceClient/plugins/usePluginThemeChoice";
import { languageChoices } from "@ValenceClient/language/languageChoices";
import { ChoicePanel } from "@ValenceTv/components/ChoicePanel/ChoicePanel";
import { SettingGroup } from "@ValenceTv/components/SettingGroup/SettingGroup";
import { SettingRow } from "@ValenceTv/components/SettingRow/SettingRow";
import { useDarkThemes } from "@ValenceTv/plugins/useDarkThemes";
import { AccountPane } from "@ValenceTv/screens/Account/components/AccountPane/AccountPane";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { OVER_THE_LIGHTS } from "@ValenceTv/theme/OVER_THE_LIGHTS";
import { giveFocusTo } from "@ValenceTv/navigation/giveFocusTo";
import { tokens } from "@ValenceTv/theme/tokens";
import type { AppearancePageProps } from "@ValenceTv/screens/Account/components/AppearancePage/AppearancePage.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const VALENCE = "valence";

/**
 * How Valence looks on this television, as a page of its account: its theme, where a plugin offers
 * a dark one, and its language, each opening a list to choose from, with a note where a choice takes
 * effect only the next time Valence opens.
 *
 * @param language - The language chosen here, or the choice to follow the television.
 * @param onLanguage - Told which language was chosen.
 * @param isTurningNextTime - Whether the layout turns the next time Valence opens.
 * @param isThemeNextTime - Whether the theme chosen is put on the next time Valence opens.
 * @param onTop - Told when the remote lands on the page's first row.
 * @param onBelow - Told when the remote lands on any row beneath it.
 */
const AppearancePage = ({
  language,
  onLanguage,
  isTurningNextTime,
  isThemeNextTime,
  onTop,
  onBelow,
}: AppearancePageProps) => {
  const themes = useDarkThemes();
  const { choice, choose } = usePluginThemeChoice();
  const [open, setOpen] = useState<"theme" | "language" | null>(null);
  const themeRow = useRef<View>(null);
  const languageRow = useRef<View>(null);
  const openedFrom = useRef<View>(null);
  const hasThemes = themes.length > 0;
  const languages = languageChoices();

  const close = () => {
    giveFocusTo(openedFrom.current);
    setOpen(null);
  };

  const list =
    open === "language" ? (
      <ChoicePanel
        title={t("common.language")}
        onClose={close}
        choices={languages.map((one) => ({ ...one, isCurrent: one.id === language }))}
        onChoose={(id) => {
          onLanguage(id);
          close();
        }}
      />
    ) : open === "theme" ? (
      <ChoicePanel
        title={t("common.theme")}
        onClose={close}
        choices={[
          { id: VALENCE, label: t("common.valence"), isCurrent: choice === null },
          ...themes.map((theme) => {
            const id = `${theme.pluginId}/${theme.id}`;

            return { id, label: theme.name, detail: theme.pluginName, isCurrent: choice === id };
          }),
        ]}
        onChoose={(id) => {
          const theme = themes.find((one) => `${one.pluginId}/${one.id}` === id) ?? null;

          if (theme === null) {
            keepPluginTheme("", null);
            choose(null);
          } else {
            keepPluginTheme(theme.pluginId, theme);
            choose(id);
          }

          close();
        }}
      />
    ) : null;

  return (
    <AccountPane title={t("common.appearance")} list={list} onCloseList={close}>
      <SettingGroup>
        {hasThemes ? (
          <SettingRow
            ref={themeRow}
            label={t("common.theme")}
            detail={
              themes.find((theme) => `${theme.pluginId}/${theme.id}` === choice)?.name ??
              t("common.valence")
            }
            opensAList
            onFocus={onTop}
            onPress={() => {
              openedFrom.current = themeRow.current;
              setOpen("theme");
            }}
          />
        ) : null}

        <SettingRow
          ref={languageRow}
          label={t("common.language")}
          detail={languages.find((one) => one.id === language)?.label ?? language}
          opensAList
          onFocus={hasThemes ? onBelow : onTop}
          onPress={() => {
            openedFrom.current = languageRow.current;
            setOpen("language");
          }}
        />
      </SettingGroup>

      {isThemeNextTime ? (
        <Text style={styles.note}>{t("tv.account.themeChoice.valenceOpensInThisThemeThe")}</Text>
      ) : null}

      {isTurningNextTime ? (
        <Text style={styles.note}>{t("common.layoutTurnsNextTime")}</Text>
      ) : null}
    </AccountPane>
  );
};

AppearancePage.displayName = "AppearancePage";

const styles = StyleSheet.create({
  note: {
    fontFamily: FONT_FAMILIES.sans,
    ...OVER_THE_LIGHTS,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
    paddingHorizontal: tokens.space.md,
  },
});

export { AppearancePage };
