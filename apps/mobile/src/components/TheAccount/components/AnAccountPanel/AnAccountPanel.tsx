import { Alert } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { usePluginWithdrawn } from '@ValenceClient/plugins/usePluginWithdrawn';
import { saidWhenWithdrawn } from '@ValenceClient/plugins/saidWhenWithdrawn';
import { TheDevices } from '@ValenceMobile/components/TheAccount/components/TheDevices/TheDevices';
import { TheHidden } from '@ValenceMobile/components/TheAccount/components/TheHidden/TheHidden';
import { TheHomeChoices } from '@ValenceMobile/components/TheAccount/components/TheHomeChoices/TheHomeChoices';
import { TheHistory } from '@ValenceMobile/components/TheAccount/components/TheHistory/TheHistory';
import { TheShares } from '@ValenceMobile/components/TheAccount/components/TheShares/TheShares';
import { TheApiKeys } from '@ValenceMobile/components/TheAccount/components/TheApiKeys/TheApiKeys';
import { TheAppPasswords } from '@ValenceMobile/components/TheAccount/components/TheAppPasswords/TheAppPasswords';
import { TheSecurity } from '@ValenceMobile/components/TheAccount/components/TheSecurity/TheSecurity';
import { TheProfile } from '@ValenceMobile/components/TheAccount/components/TheProfile/TheProfile';
import { TheSeasonalRows } from '@ValenceMobile/components/TheAccount/components/TheSeasonalRows/TheSeasonalRows';
import { TheWhileWatching } from '@ValenceMobile/components/TheAccount/components/TheWhileWatching/TheWhileWatching';
import { AThemeChoice } from '@ValenceMobile/components/AThemeChoice/AThemeChoice';
import { ALanguageChoice } from '@ValenceMobile/components/ALanguageChoice/ALanguageChoice';
import { APluginPage } from '@ValenceMobile/components/APluginPage/APluginPage';
import { pluginPageOf } from '@ValenceMobile/plugins/pluginPageOf';
import type { AnAccountPanelProps } from './AnAccountPanel.types';
import { say } from '@ValenceI18n/say';

/**
 * What one part of the account holds, wherever it is drawn: its security and keys, the devices
 * signed in, the history, how the app looks on this phone, how playback behaves, what shows on the
 * home page, what is hidden, the share links, who the profile is, or a plugin's page. A plugin's page goes back by itself, saying why, when an
 * administrator turns the plugin off or removes it while it is open.
 *
 * @param panel - Which part, by its panel id.
 * @param onBack - Told to go back, where a plugin's page is taken away.
 * @param onWatch - Told to play something from the history, and from where.
 * @param onRead - Told to open a book from the history.
 */
const AnAccountPanel = ({ panel, onBack, onWatch, onRead }: AnAccountPanelProps) => {
  const pluginPage = pluginPageOf(panel);
  const contributions = useQuery(pluginQueries.contributions());
  const pluginName =
    contributions.data?.pages.find((page) => page.pluginId === pluginPage?.pluginId)?.pluginName ??
    say('common.thatPlugin');

  usePluginWithdrawn(pluginPage?.pluginId ?? null, (change) => {
    onBack();
    Alert.alert(saidWhenWithdrawn(pluginName, change.change));
  });

  return pluginPage !== null ? (
    <APluginPage key={panel} pluginId={pluginPage.pluginId} pageId={pluginPage.pageId} />
  ) : panel === 'security' ? (
    <>
      <TheSecurity />
      <TheApiKeys />
      <TheAppPasswords />
    </>
  ) : panel === 'devices' ? (
    <TheDevices />
  ) : panel === 'history' ? (
    <TheHistory onWatch={onWatch} onRead={onRead} />
  ) : panel === 'appearance' ? (
    <>
      <AThemeChoice />
      <ALanguageChoice />
    </>
  ) : panel === 'playback' ? (
    <TheWhileWatching />
  ) : panel === 'home' ? (
    <>
      <TheSeasonalRows />
      <TheHomeChoices />
    </>
  ) : panel === 'hidden' ? (
    <TheHidden />
  ) : panel === 'shares' ? (
    <TheShares />
  ) : (
    <TheProfile />
  );
};

AnAccountPanel.displayName = 'AnAccountPanel';

export { AnAccountPanel };
