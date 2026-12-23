import type { ExpoConfig } from 'expo/config';
import { withTheSceneLifecycle } from './plugins/withTheSceneLifecycle.ts';
import { readValencePalette } from './plugins/readValencePalette.ts';
import { readTheBuild } from './plugins/readTheBuild.ts';
import { withTopShelf } from './plugins/withTopShelf.ts';
import { withLaunchScreen } from './plugins/withLaunchScreen.ts';
import { withPlainHttpToServers } from './plugins/withPlainHttpToServers.ts';
import { withTelevisionSizedScreen } from './plugins/withTelevisionSizedScreen.ts';
import { withoutTheSystemFocusHighlight } from './plugins/withoutTheSystemFocusHighlight.ts';
import { withoutRequiringWifi } from './plugins/withoutRequiringWifi.ts';
import { withPrimaryColourAsTint } from './plugins/withPrimaryColourAsTint.ts';

const build = readTheBuild();

const config: ExpoConfig = {
  name: 'Valence',
  slug: 'valence-tv',
  owner: 'valence-oss',
  scheme: 'valence',
  version: build.version === 'unknown' ? '0.0.0' : build.version,
  userInterfaceStyle: 'dark',
  primaryColor: '#ffffff',
  experiments: { baseUrl: '/tv' },
  ios: {
    bundleIdentifier: 'app.valence.ios',
    config: { usesNonExemptEncryption: false },
    infoPlist: {
      NSLocalNetworkUsageDescription:
        'Valence looks on your network for the Valence servers there, so you can pick yours instead of typing its address.',
      NSBonjourServices: ['_valence._tcp'],
      NSAppTransportSecurity: { NSAllowsArbitraryLoads: true },
    },
  },
  android: {
    package: 'app.valence.tv',
    allowBackup: false,
  },
  extra: {
    palette: readValencePalette(),
    build,
    eas: {
      projectId: '9221bbf1-0a41-470f-86a9-e25af77f0bda',
      build: {
        experimental: {
          ios: {
            appExtensions: [
              {
                targetName: 'TopShelf',
                bundleIdentifier: 'app.valence.ios.topshelf',
                entitlements: { 'com.apple.security.application-groups': ['group.app.valence.tv'] },
              },
            ],
          },
        },
      },
    },
  },
  plugins: [
    [
      '@react-native-tvos/config-tv',
      {
        isTV: true,
        androidTVRequired: false,
        androidTVBanner: './assets/android-tv/banner.png',
        androidTVIcon: './assets/android-tv/icon.png',
        appleTVImages: {
          icon: './assets/tv-icons/icon.png',
          iconSmall: './assets/tv-icons/iconSmall.png',
          iconSmall2x: './assets/tv-icons/iconSmall2x.png',
          topShelf: './assets/tv-icons/topShelf.png',
          topShelf2x: './assets/tv-icons/topShelf2x.png',
          topShelfWide: './assets/tv-icons/topShelfWide.png',
          topShelfWide2x: './assets/tv-icons/topShelfWide2x.png',
        },
      },
    ],
    [
      'expo-font',
      {
        ios: {
          fonts: [
            './node_modules/@valenceoss/font/otf/ValenceSans-Light.otf',
            './node_modules/@valenceoss/font/otf/ValenceSans-Regular.otf',
            './node_modules/@valenceoss/font/otf/ValenceSans-Medium.otf',
            './node_modules/@valenceoss/font/otf/ValenceSans-SemiBold.otf',
            './node_modules/@valenceoss/font/otf/ValenceSans-Bold.otf',
            './node_modules/@valenceoss/font/otf/ValenceMono-Regular.otf',
            './node_modules/@valenceoss/font/otf/ValenceMono-Medium.otf',
            './node_modules/@valenceoss/font/otf/ValenceMono-Bold.otf',
          ],
        },
        android: {
          fonts: [
            {
              fontFamily: 'Valence Sans',
              fontDefinitions: [
                { path: './node_modules/@valenceoss/font/otf/ValenceSans-Light.otf', weight: 300 },
                {
                  path: './node_modules/@valenceoss/font/otf/ValenceSans-Regular.otf',
                  weight: 400,
                },
                { path: './node_modules/@valenceoss/font/otf/ValenceSans-Medium.otf', weight: 500 },
                {
                  path: './node_modules/@valenceoss/font/otf/ValenceSans-SemiBold.otf',
                  weight: 600,
                },
                { path: './node_modules/@valenceoss/font/otf/ValenceSans-Bold.otf', weight: 700 },
              ],
            },
            {
              fontFamily: 'Valence Mono',
              fontDefinitions: [
                {
                  path: './node_modules/@valenceoss/font/otf/ValenceMono-Regular.otf',
                  weight: 400,
                },
                { path: './node_modules/@valenceoss/font/otf/ValenceMono-Medium.otf', weight: 500 },
                { path: './node_modules/@valenceoss/font/otf/ValenceMono-Bold.otf', weight: 700 },
              ],
            },
          ],
        },
      },
    ],
    'expo-secure-store',
    'expo-video',
    ['expo-audio', { enableBackgroundPlayback: true, recordAudioAndroid: false }],
  ],
};

export default withPrimaryColourAsTint(
  withoutRequiringWifi(
    withoutTheSystemFocusHighlight(
      withTelevisionSizedScreen(
        withPlainHttpToServers(withLaunchScreen(withTopShelf(withTheSceneLifecycle(config)))),
      ),
    ),
  ),
);
