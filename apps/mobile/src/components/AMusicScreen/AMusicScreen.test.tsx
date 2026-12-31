import { Record } from "@keyline-icons/react-native";
import { render } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { Words } from "@ValenceMobile/components/Words/Words";
import { AMusicScreen } from "@ValenceMobile/components/AMusicScreen/AMusicScreen";

beforeEach(() => {
  installPlatform(aFakePlatform({ serverAddress: () => "http://one.local:8420" }));
});

describe("AMusicScreen", () => {
  it("draws its songs as rows beneath the head, and what follows them after", async () => {
    const drawn = await render(
      <AMusicScreen
        title="Even In Arcadia"
        artwork={null}
        standIn={Record}
        onBack={jest.fn()}
        rows={{
          count: 2,
          keyOf: (at) => at.toString(),
          draw: (at) => <Words>{`Song ${at.toString()}`}</Words>,
        }}
        afterRows={<Words>Panels</Words>}
      >
        <Words>The head</Words>
      </AMusicScreen>,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText("The head")).toBeTruthy();
    expect(drawn.getByText("Song 1")).toBeTruthy();
    expect(drawn.getByText("Panels")).toBeTruthy();
  });
});
