import { useState } from 'react';
import { keepPluginTheme } from '@ValenceClient/plugins/keepPluginTheme';
import { usePluginThemeChoice } from '@ValenceClient/plugins/usePluginThemeChoice';
import { languageChoices } from '@ValenceClient/language/languageChoices';
import { ChoicePanel } from '@ValenceTv/components/ChoicePanel/ChoicePanel';
import { useMenuToClose } from '@ValenceTv/navigation/useMenuToClose';
import { useDarkThemes } from '@ValenceTv/plugins/useDarkThemes';
import type { AppearancePanelProps } from './AppearancePanel.types';
import { say } from '@ValenceI18n/say';

const VALENCE = 'valence';

/**
 * How Valence looks on this television, in the panel down the right, as its theme and its language
 * each opening their own list, or the languages straight away where no plugin offers a dark theme,
 * with Menu going back a step and then closing.
 *
 * @param language - The language chosen here, or the choice to follow the television.
 * @param onLanguage - Told which language was chosen.
 * @param onClose - Told to put the panel away.
 */
const AppearancePanel = ({ language, onLanguage, onClose }: AppearancePanelProps) => {
  const themes = useDarkThemes();
  const { choice, choose } = usePluginThemeChoice();
  const [open, setOpen] = useState<'theme' | 'language' | null>(null);
  const [cameFrom, setCameFrom] = useState<'theme' | 'language' | null>(null);
  const hasThemes = themes.length > 0;
  const languages = languageChoices();
  const showing = hasThemes ? open : 'language';

  const goBack = () => {
    setCameFrom(open);
    setOpen(null);
  };

  useMenuToClose(hasThemes && open !== null ? goBack : onClose);

  if (showing === 'language') {
    return (
      <ChoicePanel
        key="language"
        title={say('common.language')}
        onClose={onClose}
        choices={languages.map((one) => ({ ...one, isCurrent: one.id === language }))}
        onChoose={(id) => {
          onLanguage(id);

          if (hasThemes) {
            goBack();
          } else {
            onClose();
          }
        }}
      />
    );
  }

  if (showing === 'theme') {
    return (
      <ChoicePanel
        key="theme"
        title={say('common.theme')}
        onClose={onClose}
        choices={[
          { id: VALENCE, label: say('common.valence'), isCurrent: choice === null },
          ...themes.map((theme) => {
            const id = `${theme.pluginId}/${theme.id}`;

            return { id, label: theme.name, detail: theme.pluginName, isCurrent: choice === id };
          }),
        ]}
        onChoose={(id) => {
          const theme = themes.find((one) => `${one.pluginId}/${one.id}` === id) ?? null;

          if (theme === null) {
            keepPluginTheme('', null);
            choose(null);
          } else {
            keepPluginTheme(theme.pluginId, theme);
            choose(id);
          }

          goBack();
        }}
      />
    );
  }

  return (
    <ChoicePanel
      key="appearance"
      title={say('common.appearance')}
      onClose={onClose}
      {...(cameFrom === null ? {} : { startsOn: cameFrom })}
      choices={[
        {
          id: 'theme',
          label: say('common.theme'),
          detail:
            themes.find((theme) => `${theme.pluginId}/${theme.id}` === choice)?.name ??
            say('common.valence'),
          isCurrent: false,
        },
        {
          id: 'language',
          label: say('common.language'),
          detail: languages.find((one) => one.id === language)?.label ?? language,
          isCurrent: false,
        },
      ]}
      onChoose={(id) => {
        setOpen(id === 'theme' ? 'theme' : 'language');
      }}
    />
  );
};

AppearancePanel.displayName = 'AppearancePanel';

export { AppearancePanel };
