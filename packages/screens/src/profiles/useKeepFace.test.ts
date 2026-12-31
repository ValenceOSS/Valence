import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { uploadProfilePhoto } from "@ValenceClient/profiles/fetchProfiles";
import { useProfileChange } from "@ValenceClient/profiles/useProfileChange";
import type { ProfileChange } from "@ValenceClient/profiles/ProfileChange";
import type { FaceChoice } from "@ValenceScreens/components/FaceEditor/FaceEditor.types";
import { useKeepFace } from "@ValenceScreens/profiles/useKeepFace";

vi.mock("@ValenceClient/profiles/fetchProfiles", () => ({ uploadProfilePhoto: vi.fn() }));
vi.mock("@ValenceClient/profiles/useProfileChange", () => ({ useProfileChange: vi.fn() }));

const PHOTO = new File(["bytes"], "face.png", { type: "image/png" });

const A_PHOTO_FACE: FaceChoice = {
  avatar: { kind: "photo", isVideo: false, frame: null, hasFramedPicture: false },
  photo: PHOTO,
  colour: "#3ac47d",
};

const A_DRAWN_FACE: FaceChoice = {
  avatar: { kind: "drawn", style: "bottts", seed: "dan" },
  photo: null,
  colour: "#3a8ee8",
};

const change = vi.fn<(part: ProfileChange) => Promise<boolean>>();

beforeEach(() => {
  change.mockReset().mockResolvedValue(true);
  vi.mocked(useProfileChange).mockReset().mockReturnValue(change);
  vi.mocked(uploadProfilePhoto).mockReset().mockResolvedValue(null);
});

describe("useKeepFace", () => {
  it("sends the photo first, then keeps the avatar and colour, answering nothing", async () => {
    const { result } = renderHook(() => useKeepFace());

    expect(await result.current("dan", A_PHOTO_FACE)).toBeNull();
    expect(uploadProfilePhoto).toHaveBeenCalledWith("dan", PHOTO);
    expect(change).toHaveBeenCalledWith({ avatar: A_PHOTO_FACE.avatar, colour: "#3ac47d" });
    expect(vi.mocked(uploadProfilePhoto).mock.invocationCallOrder[0]).toBeLessThan(
      change.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it("sends no photo for a face without one", async () => {
    const { result } = renderHook(() => useKeepFace());

    expect(await result.current("dan", A_DRAWN_FACE)).toBeNull();
    expect(uploadProfilePhoto).not.toHaveBeenCalled();
    expect(change).toHaveBeenCalledWith({ avatar: A_DRAWN_FACE.avatar, colour: "#3a8ee8" });
  });

  it("answers why the photo was refused, and keeps nothing", async () => {
    vi.mocked(uploadProfilePhoto).mockResolvedValue("That picture is too large.");

    const { result } = renderHook(() => useKeepFace());

    expect(await result.current("dan", A_PHOTO_FACE)).toBe("That picture is too large.");
    expect(change).not.toHaveBeenCalled();
  });

  it("answers that the changes were not saved where the server would not keep them", async () => {
    change.mockResolvedValue(false);

    const { result } = renderHook(() => useKeepFace());

    expect(await result.current("dan", A_DRAWN_FACE)).toBe("Couldn’t save your changes.");
  });
});
