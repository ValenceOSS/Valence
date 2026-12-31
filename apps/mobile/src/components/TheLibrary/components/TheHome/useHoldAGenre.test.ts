import { Alert } from "react-native";
import { renderHook, waitFor } from "@testing-library/react-native";
import { useServerHas } from "@ValenceClient/about/useServerHas";
import { useHomePreferences } from "@ValenceClient/home/useHomePreferences";
import { useWatchingMay } from "@ValenceClient/profiles/useWatchingMay";
import { showActionSheet } from "@ValenceMobile/platform/showActionSheet";
import { useHoldAGenre } from "@ValenceMobile/components/TheLibrary/components/TheHome/useHoldAGenre";

type Change = ReturnType<typeof useHomePreferences>["change"];

const change = jest.fn<ReturnType<Change>, Parameters<Change>>();

jest.mock("@ValenceClient/about/useServerHas");

jest.mock("@ValenceClient/home/useHomePreferences");

jest.mock("@ValenceClient/profiles/useWatchingMay");

jest.mock("@ValenceMobile/platform/showActionSheet", () => ({ showActionSheet: jest.fn() }));

/**
 * Picks one choice from the sheet the next time one is asked, by what it says.
 *
 * @param said - What the choice says.
 */
const picking = (said: string) => {
  jest.mocked(showActionSheet).mockImplementation((sheet, onPicked) => {
    onPicked(sheet.options.indexOf(said));
  });
};

beforeEach(() => {
  change.mockReset();
  change.mockResolvedValue(true);
  jest.mocked(showActionSheet).mockReset();
  jest.mocked(useServerHas).mockReturnValue(true);
  jest.mocked(useWatchingMay).mockReturnValue(true);
  jest.mocked(useHomePreferences).mockReturnValue({
    isUnreadable: false,
    readAgain: jest.fn(),
    preferences: { leftOutLibraryIds: [], leftOutGenres: ["Horror"], leftOutSections: [] },
    change,
  });
});

describe("useHoldAGenre", () => {
  it("offers nothing to a profile the owner keeps from its settings", async () => {
    jest.mocked(useWatchingMay).mockReturnValue(false);

    const { result } = await renderHook(() => useHoldAGenre());

    expect(result.current).toBeNull();
    expect(useWatchingMay).toHaveBeenCalledWith("mayChangeSettings");
  });

  it("offers to hide the genre held, under its name", async () => {
    const { result } = await renderHook(() => useHoldAGenre());

    result.current?.("Westerns");

    expect(showActionSheet).toHaveBeenCalledWith(
      {
        title: "Westerns",
        options: ["Hide Westerns from home", "Cancel"],
        cancelButtonIndex: 1,
      },
      expect.any(Function),
    );
  });

  it("keeps the genre off home alongside what is already kept off", async () => {
    picking("Hide Westerns from home");

    const { result } = await renderHook(() => useHoldAGenre());

    result.current?.("Westerns");

    const [asked] = change.mock.calls[0] ?? [];
    const was = { leftOutLibraryIds: [], leftOutGenres: ["Horror"], leftOutSections: [] };

    expect(typeof asked === "function" ? asked(was) : asked).toEqual({
      leftOutGenres: ["Horror", "Westerns"],
    });
  });

  it("says so where the genre could not be kept off", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);

    change.mockResolvedValue(false);
    picking("Hide Westerns from home");

    const { result } = await renderHook(() => useHoldAGenre());

    result.current?.("Westerns");

    await waitFor(() => {
      expect(alert).toHaveBeenCalledWith("Couldn’t hide Westerns from your home page. Try again.");
    });
  });

  it("does nothing when the sheet is put away", async () => {
    picking("Cancel");

    const { result } = await renderHook(() => useHoldAGenre());

    result.current?.("Westerns");

    expect(change).not.toHaveBeenCalled();
  });

  it("offers nothing on a server that cannot leave genres off home", async () => {
    jest.mocked(useServerHas).mockReturnValue(false);

    const { result } = await renderHook(() => useHoldAGenre());

    expect(result.current).toBeNull();
  });
});
