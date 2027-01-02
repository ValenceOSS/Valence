import "tsx/cjs";
import type { ExpoConfig } from "expo/config";
import { withTheSceneLifecycle } from "@ValenceMobilePlugins/withTheSceneLifecycle.ts";
import { withCarPlay } from "@ValenceMobilePlugins/withCarPlay.ts";
import { withNotificationService } from "@ValenceMobilePlugins/withNotificationService.ts";
import { releaseVersion } from "@valence/core/src/functions/releaseVersion.ts";
import { NOTIFICATION_CHANNEL } from "@ValenceMobile/push/NOTIFICATION_CHANNEL.ts";

const version = releaseVersion();

const firebase = process.env.GOOGLE_SERVICES_JSON;

const config: ExpoConfig = {
  name: "Valence",
  slug: "valence",
  owner: "valence-oss",
  scheme: "valence",
  version: version === "unknown" ? "0.0.0" : version,
  orientation: "default",
  userInterfaceStyle: "automatic",
  ios: {
    bundleIdentifier: "app.valence.ios",
    appleTeamId: "DG952Y4Q43",
    config: { usesNonExemptEncryption: false },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      NSPrivacyCollectedDataTypes: [],
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
          NSPrivacyAccessedAPITypeReasons: ["CA92.1"],
        },
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryFileTimestamp",
          NSPrivacyAccessedAPITypeReasons: ["C617.1"],
        },
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategorySystemBootTime",
          NSPrivacyAccessedAPITypeReasons: ["35F9.1"],
        },
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryDiskSpace",
          NSPrivacyAccessedAPITypeReasons: ["E174.1"],
        },
      ],
    },
    icon: "../../assets/valence-icon.icon",
    supportsTablet: true,
    infoPlist: {
      CFBundleDisplayName: "Valence",
      UIBackgroundModes: ["audio"],
      NSLocalNetworkUsageDescription:
        "Valence needs this to find and reach a server on your own network, which is where a self-hosted one usually is.",
      NSBonjourServices: ["_valence._tcp", "_googlecast._tcp", "_CC1AD845._googlecast._tcp"],
      NSCameraUsageDescription:
        "Valence uses the camera to read the code a television shows, so it can be signed in without typing.",
      NSAppTransportSecurity: { NSAllowsArbitraryLoads: true },
      UIViewControllerBasedStatusBarAppearance: false,
    },
  },
  android: {
    package: "app.valence.android",
    icon: "./assets/icon/android-icon.png",
    adaptiveIcon: {
      foregroundImage: "./assets/icon/android-icon-foreground.png",
      backgroundImage: "./assets/icon/android-icon-background.png",
      backgroundColor: "#FFFFFF",
    },
    permissions: ["ACCESS_NETWORK_STATE", "ACCESS_WIFI_STATE"],
    blockedPermissions: [
      "android.permission.RECORD_AUDIO",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.SYSTEM_ALERT_WINDOW",
      "android.permission.WRITE_SETTINGS",
    ],
    allowBackup: false,
    ...(firebase === undefined ? {} : { googleServicesFile: firebase }),
  },
  experiments: { reactCompiler: true },
  extra: {
    eas: {
      projectId: "11620f0a-1d3a-449d-9812-2afe80b14ecc",
      build: {
        experimental: {
          ios: {
            appExtensions: [
              {
                targetName: "NotificationService",
                bundleIdentifier: "app.valence.ios.NotificationService",
                entitlements: {
                  "keychain-access-groups": ["$(AppIdentifierPrefix)app.valence.shared"],
                },
              },
            ],
          },
        },
      },
    },
  },
  plugins: [
    "expo-status-bar",
    ["expo-notifications", { color: "#0088FF", defaultChannel: NOTIFICATION_CHANNEL }],
    ["expo-video", { supportsBackgroundPlayback: true, supportsPictureInPicture: true }],
    [
      "react-native-google-cast",
      {
        iosReceiverAppId: "CC1AD845",
        androidReceiverAppId: "CC1AD845",
        androidPlayServicesCastFrameworkVersion: "22.1.0",
        expandedController: false,
        iosStartDiscoveryAfterFirstTapOnCastButton: false,
      },
    ],
    [
      "expo-build-properties",
      {
        ios: { deploymentTarget: "18.0" },
        android: { usesCleartextTraffic: true, buildArchs: ["arm64-v8a", "armeabi-v7a"] },
      },
    ],
    [
      "expo-font",
      {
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
          "./assets/fonts/PlayfairDisplay-Bold.ttf",
          "./assets/fonts/SpaceMono-Bold.ttf",
          "./assets/fonts/BebasNeue-Regular.ttf",
          "./assets/fonts/Pacifico-Regular.ttf",
          "./assets/fonts/Caveat-Bold.ttf",
          "./assets/fonts/PressStart2P-Regular.ttf",
        ],
      },
    ],
  ],
};

export default withTheSceneLifecycle(withCarPlay(withNotificationService(config)));
