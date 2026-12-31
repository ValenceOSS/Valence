import { Text } from "react-native";
import { render } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { fetchPluginContributions } from "@ValenceClient/plugins/fetchPluginContributions";
import { somePluginContributions } from "@ValenceClient/testing/somePluginContributions";
import { AnAccountPanel } from "@ValenceMobile/components/TheAccount/components/AnAccountPanel/AnAccountPanel";

const mockMarker = (said: string) => <Text>{said}</Text>;

jest.mock("@ValenceClient/plugins/fetchPluginContributions", () => ({
  fetchPluginContributions: jest.fn(),
}));

jest.mock("@ValenceMobile/components/TheAccount/components/TheSecurity/TheSecurity", () => ({
  TheSecurity: () => mockMarker("the security"),
}));

jest.mock("@ValenceMobile/components/TheAccount/components/TheApiKeys/TheApiKeys", () => ({
  TheApiKeys: () => null,
}));

jest.mock("@ValenceMobile/components/TheAccount/components/TheDevices/TheDevices", () => ({
  TheDevices: () => mockMarker("the devices"),
}));

jest.mock("@ValenceMobile/components/TheAccount/components/TheHomeChoices/TheHomeChoices", () => ({
  TheHomeChoices: () => mockMarker("the home page"),
}));

jest.mock("@ValenceMobile/components/TheAccount/components/TheProfile/TheProfile", () => ({
  TheProfile: () => mockMarker("the profile"),
}));

jest.mock(
  "@ValenceMobile/components/TheAccount/components/TheWhileWatching/TheWhileWatching",
  () => ({ TheWhileWatching: () => mockMarker("while watching") }),
);

jest.mock(
  "@ValenceMobile/components/TheAccount/components/TheSeasonalRows/TheSeasonalRows",
  () => ({ TheSeasonalRows: () => mockMarker("the seasonal rows") }),
);

jest.mock("@ValenceMobile/components/AThemeChoice/AThemeChoice", () => ({
  AThemeChoice: () => mockMarker("the theme"),
}));

jest.mock("@ValenceMobile/components/ALanguageChoice/ALanguageChoice", () => ({
  ALanguageChoice: () => mockMarker("the language"),
}));

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchPluginContributions).mockResolvedValue(somePluginContributions());
});

const panel = (name: string) =>
  render(
    <AnAccountPanel
      panel={name}
      onBack={jest.fn()}
      onOpen={jest.fn()}
      onWatch={jest.fn()}
      onRead={jest.fn()}
    />,
    { wrapper: CacheScope },
  );

describe("AnAccountPanel", () => {
  it("holds the part of the account asked for", async () => {
    expect((await panel("security")).getByText("the security")).toBeTruthy();
    expect((await panel("devices")).getByText("the devices")).toBeTruthy();
  });
});
