import { act, renderHook } from "@testing-library/react-native";
import { useKeepFace } from "@ValenceMobile/hooks/useKeepFace";
import { sendAPhoto } from "@ValenceMobile/platform/sendAPhoto";
import type { AFaceChoice } from "@ValenceMobile/components/AFaceEditor/AFaceEditor.types";

const mockChange = jest.fn();

jest.mock("@ValenceClient/profiles/useProfileChange", () => ({
  useProfileChange: () => mockChange,
}));

jest.mock("@ValenceMobile/platform/sendAPhoto", () => ({ sendAPhoto: jest.fn() }));

const A_LETTER: AFaceChoice = {
  avatar: { kind: "initial", font: "manrope" },
  colour: "#3a8ee8",
  file: null,
};

const A_PHOTO: AFaceChoice = { ...A_LETTER, file: "file:///me.jpg" };

/**
 * Keeps a choice, and tells what came of it.
 *
 * @param choice - What was chosen.
 * @returns Whether it was kept, and everything said about it being refused.
 */
const keep = async (choice: AFaceChoice) => {
  const onRefused = jest.fn();
  const { result } = await renderHook(() => useKeepFace(onRefused));
  const answers: boolean[] = [];

  await act(async () => {
    answers.push(await result.current.keepFace("profile", choice));
  });

  return { isKept: answers[0], onRefused, after: result.current };
};

describe("useKeepFace", () => {
  beforeEach(() => {
    mockChange.mockReset().mockResolvedValue(true);
    jest.mocked(sendAPhoto).mockReset().mockResolvedValue(null);
  });

  it("keeps a letter without sending a photo", async () => {
    const { isKept, onRefused } = await keep(A_LETTER);

    expect(isKept).toBe(true);
    expect(sendAPhoto).not.toHaveBeenCalled();
    expect(mockChange).toHaveBeenCalledWith({ avatar: A_LETTER.avatar, colour: A_LETTER.colour });
    expect(onRefused.mock.calls).toEqual([[null]]);
  });

  it("changes nothing where the photo is turned down, and says why", async () => {
    jest.mocked(sendAPhoto).mockResolvedValue("Too large");

    const { isKept, onRefused, after } = await keep(A_PHOTO);

    expect(isKept).toBe(false);
    expect(mockChange).not.toHaveBeenCalled();
    expect(onRefused).toHaveBeenLastCalledWith("Too large");
    expect(after).toMatchObject({ picked: null, isSending: false });
  });

  it("says so where the change itself was not saved", async () => {
    mockChange.mockResolvedValue(false);

    const { isKept, onRefused } = await keep(A_PHOTO);

    expect(isKept).toBe(false);
    expect(sendAPhoto).toHaveBeenCalledWith("/api/profiles/profile/photo", A_PHOTO.file);
    expect(onRefused).toHaveBeenLastCalledWith(expect.any(String));
  });
});
