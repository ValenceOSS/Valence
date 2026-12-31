import { act, render, userEvent } from "@testing-library/react-native";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { fetchLibraries } from "@ValenceClient/library/fetchLibrary";
import { fetchHidden, setHidden } from "@ValenceClient/library/fetchHidden";
import { t } from "@ValenceI18n/t";
import { TheHiddenKind } from "@ValenceMobile/components/TheAccount/components/TheHiddenKind/TheHiddenKind";

jest.mock("@ValenceClient/library/fetchLibrary", () => ({
  ...jest.requireActual<object>("@ValenceClient/library/fetchLibrary"),
  fetchLibraries: jest.fn(),
}));

jest.mock("@ValenceClient/library/fetchHidden", () => ({
  fetchHidden: jest.fn(),
  setHidden: jest.fn(),
}));

jest.mock("@ValenceClient/profiles/useWatchingProfile", () => ({
  useWatchingProfile: () => "p1",
}));

const FILMS = {
  id: "3fa85f64-5717-4562-b3fc-2c963f66afa7",
  name: "Films",
  kind: "movies",
  path: "/media/films",
  itemCount: 1,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: "ask",
  coverShape: "square",
} as const;

const A_FILM = {
  kind: "item",
  subjectId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  title: "A Quiet Film",
  hiddenAt: "2026-12-01T10:00:00.000Z",
  artworkMediaId: null,
  libraryKind: "movies",
  libraryFlavour: null,
} as const;

beforeEach(() => {
  jest.mocked(fetchLibraries).mockResolvedValue([FILMS]);
  jest.mocked(setHidden).mockResolvedValue(true);
});

describe("TheHiddenKind", () => {
  it("says nothing of that kind is hidden", async () => {
    jest.mocked(fetchHidden).mockResolvedValue([]);
    const drawn = await render(<TheHiddenKind kind="movies" />, { wrapper: CacheScope });

    expect(await drawn.findByText(t("phone.theAccount.theHidden.nothingHidden"))).toBeTruthy();
  });

  it("lists each title of that kind hidden, and brings one back once asked", async () => {
    jest.mocked(fetchHidden).mockResolvedValue([A_FILM]);
    const drawn = await render(<TheHiddenKind kind="movies" />, { wrapper: CacheScope });

    expect(await drawn.findByText("A Quiet Film")).toBeTruthy();

    await userEvent.press(
      drawn.getByRole("button", {
        name: t("common.bringTitleBack", { title: "A Quiet Film" }),
      }),
    );
    await act(() => Promise.resolve());

    expect(setHidden).toHaveBeenCalledWith(
      { kind: "item", subjectId: "7c9e6679-7425-40de-944b-e07fc1f90ae7" },
      false,
    );
    expect(drawn.queryByText("A Quiet Film")).toBeNull();
  });

  it("leaves out titles of another kind", async () => {
    jest.mocked(fetchHidden).mockResolvedValue([{ ...A_FILM, libraryKind: "shows" }]);
    const drawn = await render(<TheHiddenKind kind="movies" />, { wrapper: CacheScope });

    expect(await drawn.findByText(t("phone.theAccount.theHidden.nothingHidden"))).toBeTruthy();
    expect(drawn.queryByText("A Quiet Film")).toBeNull();
  });
});
