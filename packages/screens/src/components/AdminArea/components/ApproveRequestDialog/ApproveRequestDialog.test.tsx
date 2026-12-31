import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { ApproveRequestDialog } from "@ValenceScreens/components/AdminArea/components/ApproveRequestDialog/ApproveRequestDialog";
import type { Library } from "@ValenceContracts/schemas/Library";
import type * as Requests from "@ValenceClient/requests/fetchMediaRequests";
import type * as Profiles from "@ValenceClient/requests/fetchProfiles";
import type * as Libraries from "@ValenceClient/library/fetchLibrary";
import { aQualityProfile } from "@ValenceScreens/testing/aQualityProfile";

const approveMediaRequest = vi.fn<typeof Requests.approveMediaRequest>();
const changeMediaRequest = vi.fn<typeof Requests.changeMediaRequest>();
const fetchProfiles = vi.fn<typeof Profiles.fetchProfiles>();
const fetchLibraries = vi.fn<typeof Libraries.fetchLibraries>();

vi.mock("@ValenceClient/requests/fetchMediaRequests", () => ({
  approveMediaRequest: (id: string) => approveMediaRequest(id),
  changeMediaRequest: (...given: Parameters<typeof Requests.changeMediaRequest>) =>
    changeMediaRequest(...given),
  fetchSeriesSeasons: () => Promise.resolve([]),
}));

vi.mock("@ValenceClient/requests/fetchProfiles", () => ({ fetchProfiles: () => fetchProfiles() }));

vi.mock("@ValenceClient/library/fetchLibrary", () => ({
  fetchLibraries: () => fetchLibraries(),
}));

const DUNE = aMediaRequest({ approval: "awaiting", state: "awaitingApproval" });

/**
 * A films library, taking requests or not.
 */
const aLibrary = (id: string, name: string, takesRequests = true): Library => ({
  id,
  name,
  kind: "movies",
  path: `/media/${name.toLowerCase()}`,
  itemCount: 0,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: "ask",
  coverShape: "square",
});

beforeEach(() => {
  approveMediaRequest.mockReset().mockResolvedValue({ value: DUNE, refusal: null });
  changeMediaRequest.mockReset().mockResolvedValue({ value: DUNE, refusal: null });
  fetchProfiles.mockReset().mockResolvedValue([
    aQualityProfile({
      id: "2a9e6679-7425-40de-944b-e07fc1f90ae7",
      name: "Ultra HD",
      qualities: [],
    }),
  ]);
  fetchLibraries
    .mockReset()
    .mockResolvedValue([
      aLibrary("11111111-1111-4111-8111-111111111111", "Films"),
      aLibrary("22222222-2222-4222-8222-222222222222", "Films at the cabin"),
    ]);
});

describe("ApproveRequestDialog", () => {
  it("approves what was asked for as it stands", async () => {
    const user = userEvent.setup();
    const onApproved = vi.fn();

    renderInAnAddress(
      <ApproveRequestDialog request={DUNE} onClose={vi.fn()} onApproved={onApproved} />,
    );

    await user.click(await screen.findByRole("button", { name: "Approve" }));

    await waitFor(() => {
      expect(approveMediaRequest).toHaveBeenCalledWith(DUNE.id);
    });
    expect(changeMediaRequest).not.toHaveBeenCalled();
    expect(onApproved).toHaveBeenCalled();
  });

  it("edits a request already approved, saving what changed and approving nothing", async () => {
    const user = userEvent.setup();
    const onApproved = vi.fn();

    renderInAnAddress(
      <ApproveRequestDialog
        request={aMediaRequest()}
        isEditing
        onClose={vi.fn()}
        onApproved={onApproved}
      />,
    );

    expect(await screen.findByRole("dialog", { name: "Edit Dune" })).toBeInTheDocument();

    await user.click(await screen.findByRole("combobox", { name: /Quality/ }));
    await user.click(await screen.findByRole("option", { name: "Ultra HD" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(changeMediaRequest).toHaveBeenCalledWith(aMediaRequest().id, {
        profileId: "2a9e6679-7425-40de-944b-e07fc1f90ae7",
      });
    });
    expect(approveMediaRequest).not.toHaveBeenCalled();
    expect(onApproved).toHaveBeenCalled();
  });

  it("opens a request again as it now stands, not as it was left the last time", async () => {
    const user = userEvent.setup();
    const shown = (request: ReturnType<typeof aMediaRequest> | null) => (
      <ApproveRequestDialog request={request} isEditing onClose={vi.fn()} onApproved={vi.fn()} />
    );
    const { rerender } = renderInAnAddress(shown(aMediaRequest()));

    await user.click(await screen.findByRole("combobox", { name: /Quality/ }));
    await user.click(await screen.findByRole("option", { name: "Ultra HD" }));
    rerender(shown(null));
    rerender(shown(aMediaRequest()));
    await user.click(await screen.findByRole("button", { name: "Save" }));

    expect(changeMediaRequest).not.toHaveBeenCalledWith(aMediaRequest().id, {
      profileId: "2a9e6679-7425-40de-944b-e07fc1f90ae7",
    });
  });

  it("upgrades a music request’s lossy albums to lossless once told to, and offers it only for music", async () => {
    const user = userEvent.setup();
    const album = aMediaRequest({
      kind: "album",
      tmdbId: null,
      musicBrainzId: "0b1d2c3e-4f56-4a78-9b01-23456789abcd",
      title: "An Album",
    });

    const { unmount } = renderInAnAddress(
      <ApproveRequestDialog
        request={aMediaRequest()}
        isEditing
        onClose={vi.fn()}
        onApproved={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole("checkbox", { name: /Upgrade lossy albums to lossless/ }),
    ).not.toBeInTheDocument();

    unmount();
    renderInAnAddress(
      <ApproveRequestDialog request={album} isEditing onClose={vi.fn()} onApproved={vi.fn()} />,
    );

    await user.click(
      await screen.findByRole("checkbox", { name: /Upgrade lossy albums to lossless/ }),
    );
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(changeMediaRequest).toHaveBeenCalledWith(album.id, { upgradesToLossless: true });
    });
  });

  it("saves what an admin changed before approving it", async () => {
    const user = userEvent.setup();

    renderInAnAddress(
      <ApproveRequestDialog request={DUNE} onClose={vi.fn()} onApproved={vi.fn()} />,
    );

    await user.click(await screen.findByRole("combobox", { name: /Quality/ }));
    await user.click(await screen.findByRole("option", { name: "Ultra HD" }));
    await user.click(screen.getByRole("button", { name: "Approve" }));

    await waitFor(() => {
      expect(changeMediaRequest).toHaveBeenCalledWith(DUNE.id, {
        profileId: "2a9e6679-7425-40de-944b-e07fc1f90ae7",
      });
    });
    expect(approveMediaRequest).toHaveBeenCalledWith(DUNE.id);
  });

  it("says so where it could not be approved", async () => {
    const user = userEvent.setup();

    approveMediaRequest.mockResolvedValue({
      value: null,
      refusal: { message: "The service is not answering." },
    });

    renderInAnAddress(
      <ApproveRequestDialog request={DUNE} onClose={vi.fn()} onApproved={vi.fn()} />,
    );

    await user.click(await screen.findByRole("button", { name: "Approve" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The service is not answering.");
  });
});
