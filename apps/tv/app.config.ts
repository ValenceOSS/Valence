import "tsx/cjs";
import type { ExpoConfig } from "expo/config";
import { withTheSceneLifecycle } from "@ValenceTvPlugins/withTheSceneLifecycle.ts";
import { readValencePalette } from "@ValenceTvPlugins/readValencePalette.ts";
import { readTheBuild } from "@ValenceTvPlugins/readTheBuild.ts";
import { withTopShelf } from "@ValenceTvPlugins/withTopShelf.ts";
import { withLaunchScreen } from "@ValenceTvPlugins/withLaunchScreen.ts";
import { withPlainHttpToServers } from "@ValenceTvPlugins/withPlainHttpToServers.ts";
import { withTelevisionSizedScreen } from "@ValenceTvPlugins/withTelevisionSizedScreen.ts";
import { withoutTheSystemFocusHighlight } from "@ValenceTvPlugins/withoutTheSystemFocusHighlight.ts";
import { withoutRequiringWifi } from "@ValenceTvPlugins/withoutRequiringWifi.ts";
import { withPrimaryColourAsTint } from "@ValenceTvPlugins/withPrimaryColourAsTint.ts";

const build = readTheBuild();

const config: ExpoConfig = {
  name: "Valence",
  slug: "valence-tv",
  owner: "valence-oss",
  scheme: "valence",
  version: build.version === "unknown" ? "0.0.0" : build.version,
  userInterfaceStyle: "dark",
  primaryColor: "#ffffff",
  experiments: { baseUrl: "/tv" },
  ios: {
    bundleIdentifier: "app.valence.ios",
    config: { usesNonExemptEncryption: false },
    infoPlist: {
      NSLocalNetworkUsageDescription:
        "Valence looks on your network for the Valence servers there, so you can pick yours instead of typing its address.",
      NSBonjourServices: ["_valence._tcp"],
      NSAppTransportSecurity: { NSAllowsArbitraryLoads: true },
    },
  },
  android: {
    package: "app.valence.tv",
    allowBackup: false,
  },
  extra: {
    palette: readValencePalette(),
    build,
    eas: {
      projectId: "9221bbf1-0a41-470f-86a9-e25af77f0bda",
      build: {
        experimental: {
          ios: {
            appExtensions: [
              {
                targetName: "TopShelf",
                bundleIdentifier: "app.valence.ios.topshelf",
                entitlements: { "com.apple.security.application-groups": ["group.app.valence.tv"] },
              },
            ],
          },
        },
      },
    },
  },
  plugins: [
    [
      "@react-native-tvos/config-tv",
      {
        isTV: true,
        androidTVRequired: false,
        androidTVBanner: "./assets/android-tv/banner.png",
        androidTVIcon: "./assets/android-tv/icon.png",
        appleTVImages: {
          icon: "./assets/tv-icons/icon.png",
          iconSmall: "./assets/tv-icons/iconSmall.png",
          iconSmall2x: "./assets/tv-icons/iconSmall2x.png",
          topShelf: "./assets/tv-icons/topShelf.png",
          topShelf2x: "./assets/tv-icons/topShelf2x.png",
          topShelfWide: "./assets/tv-icons/topShelfWide.png",
          topShelfWide2x: "./assets/tv-icons/topShelfWide2x.png",
        },
      },
    ],
    [
      "expo-font",
      {
        ios: {
          fonts: [
            "../../packages/native/assets/fonts/Satoshi-Light.ttf",
            "../../packages/native/assets/fonts/Satoshi-Regular.ttf",
            "../../packages/native/assets/fonts/Satoshi-Medium.ttf",
            "../../packages/native/assets/fonts/Satoshi-SemiBold.ttf",
            "../../packages/native/assets/fonts/Satoshi-Bold.ttf",
            "../../packages/native/assets/fonts/Satoshi-ExtraBold.ttf",
            "../../packages/native/assets/fonts/Satoshi-Black.ttf",
            "../../packages/native/assets/fonts/ClashGrotesk-Medium.ttf",
            "../../packages/native/assets/fonts/ClashGrotesk-SemiBold.ttf",
            "../../packages/native/assets/fonts/ClashGrotesk-Bold.ttf",
            "../../packages/native/assets/fonts/PlusJakartaSans-Light.ttf",
            "../../packages/native/assets/fonts/PlusJakartaSans-Regular.ttf",
            "../../packages/native/assets/fonts/PlusJakartaSans-Medium.ttf",
            "../../packages/native/assets/fonts/PlusJakartaSans-SemiBold.ttf",
            "../../packages/native/assets/fonts/PlusJakartaSans-Bold.ttf",
            "../../packages/native/assets/fonts/PlusJakartaSans-ExtraBold.ttf",
            "../../packages/native/assets/fonts/Manrope-Regular.ttf",
            "../../packages/native/assets/fonts/Manrope-Medium.ttf",
            "../../packages/native/assets/fonts/Manrope-SemiBold.ttf",
            "../../packages/native/assets/fonts/Manrope-Bold.ttf",
            "../../packages/native/assets/fonts/Manrope-ExtraBold.ttf",
          ],
        },
        android: {
          fonts: [
            {
              fontFamily: "Plus Jakarta Sans",
              fontDefinitions: [
                {
                  path: "../../packages/native/assets/fonts/PlusJakartaSans-Light.ttf",
                  weight: 300,
                },
                {
                  path: "../../packages/native/assets/fonts/PlusJakartaSans-Regular.ttf",
                  weight: 400,
                },
                {
                  path: "../../packages/native/assets/fonts/PlusJakartaSans-Medium.ttf",
                  weight: 500,
                },
                {
                  path: "../../packages/native/assets/fonts/PlusJakartaSans-SemiBold.ttf",
                  weight: 600,
                },
                {
                  path: "../../packages/native/assets/fonts/PlusJakartaSans-Bold.ttf",
                  weight: 700,
                },
                {
                  path: "../../packages/native/assets/fonts/PlusJakartaSans-ExtraBold.ttf",
                  weight: 800,
                },
              ],
            },
            {
              fontFamily: "Manrope",
              fontDefinitions: [
                { path: "../../packages/native/assets/fonts/Manrope-Regular.ttf", weight: 400 },
                { path: "../../packages/native/assets/fonts/Manrope-Medium.ttf", weight: 500 },
                { path: "../../packages/native/assets/fonts/Manrope-SemiBold.ttf", weight: 600 },
                { path: "../../packages/native/assets/fonts/Manrope-Bold.ttf", weight: 700 },
                { path: "../../packages/native/assets/fonts/Manrope-ExtraBold.ttf", weight: 800 },
              ],
            },
          ],
        },
      },
    ],
    "expo-secure-store",
    "expo-video",
    ["expo-audio", { enableBackgroundPlayback: true, recordAudioAndroid: false }],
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
