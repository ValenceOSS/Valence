import type { Ref } from 'react';
import type { View } from 'react-native';

type PreferencesPanel = 'appearance' | 'whileWatching' | 'homePage';

type PreferencesProps = {
  language: string;
  isTurningNextTime: boolean;
  onOpen: (panel: PreferencesPanel) => void;
  onFocus: () => void;
  openers: Record<PreferencesPanel, Ref<View>>;
};

export type { PreferencesPanel, PreferencesProps };
