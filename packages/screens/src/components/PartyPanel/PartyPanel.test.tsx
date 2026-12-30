import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PartyPanel } from "./PartyPanel";
import type { PartyMember, WatchParty } from "@ValenceContracts/schemas/WatchParty";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const member = (over?: Partial<PartyMember>): PartyMember => ({
  connectionId: "dan",
  accountId: "account-dan",
  profileId: null,
  name: "Dan",
  role: "host",
  joinedAtMs: 1000,
  isWatching: true,
  isReady: true,
  positionSeconds: 100,
  reportedAtMs: 1000,
  bufferedAheadSeconds: 10,
  ...over,
});

const party = (over?: Partial<WatchParty>): WatchParty => ({
  id: "party-1",
  kind: "watch",
  mediaId: "a-film",
  createdAtMs: 1000,
  everyoneMaySeek: true,
  everyoneMayPlayPause: true,
  hasPassword: false,
  isPlaying: true,
  isHeld: false,
  timekeeperId: "dan",
  chatIsOn: false,
  members: [member(), member({ connectionId: "sam", name: "Sam", role: "guest" })],
  ...over,
});

describe("PartyPanel", () => {
  it("lists everybody in the party", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" />);

    expect(screen.getByText(/Dan/)).toBeInTheDocument();
    expect(screen.getByText(/Sam/)).toBeInTheDocument();
  });

  it("counts everybody in the party, watching or not", () => {
    const mixed = party({
      members: [member(), member({ connectionId: "sam", name: "Sam", isWatching: false })],
    });

    render(<PartyPanel party={mixed} meConnectionId="dan" />);

    expect(screen.getByText("2 in the party")).toBeInTheDocument();
  });

  it("says somebody is paused while the whole party is, and not watching only when it plays on", () => {
    const away = member({ connectionId: "sam", name: "Sam", isWatching: false });
    const { rerender } = render(
      <PartyPanel party={party({ isPlaying: false, members: [away] })} meConnectionId="dan" />,
    );

    expect(screen.getByText("Paused")).toBeInTheDocument();

    rerender(
      <PartyPanel party={party({ isPlaying: true, members: [away] })} meConnectionId="dan" />,
    );

    expect(screen.getByText("Not watching")).toBeInTheDocument();
  });

  it("says who is watching and who is not, since those are different things", () => {
    const mixed = party({
      members: [member(), member({ connectionId: "sam", name: "Sam", isWatching: false })],
    });

    render(<PartyPanel party={mixed} meConnectionId="dan" />);

    expect(screen.getByText("Watching")).toBeInTheDocument();
    expect(screen.getByText("Not watching")).toBeInTheDocument();
  });

  it("speaks of listening in a party for listening together", () => {
    const mixed = party({
      kind: "listen",
      members: [member(), member({ connectionId: "sam", name: "Sam", isWatching: false })],
    });

    render(<PartyPanel party={mixed} meConnectionId="dan" invitation="https://v/music?party=p" />);

    expect(screen.getByText("2 in the party")).toBeInTheDocument();
    expect(screen.getByText("Listening")).toBeInTheDocument();
    expect(screen.getByText("Not listening")).toBeInTheDocument();
    expect(screen.getByText(/listen along/)).toBeInTheDocument();
  });

  it("marks which one is you", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" />);

    expect(screen.getByText(/Dan \(you\)/)).toBeInTheDocument();
  });

  it("says who is keeping time", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" />);

    expect(screen.getByText("Host · Sync leader")).toBeInTheDocument();
  });

  it("draws nobody on a timeline until it knows how long the title is", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" />);

    expect(
      screen.queryByRole("group", { name: "Each member’s position in the party" }),
    ).not.toBeInTheDocument();
  });

  it("puts everybody on one timeline, each saying who they are and where", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" durationSeconds={6000} />);

    expect(
      screen.getByRole("group", { name: "Each member’s position in the party" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Dan, at 1:40" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Sam, at 1:40" })).toBeInTheDocument();
    expect(screen.getByText("1:40:00")).toBeInTheDocument();
  });

  it("says the party is in sync when everybody is together", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" durationSeconds={6000} />);

    expect(screen.getByText("In sync")).toBeInTheDocument();
  });

  it("names the one person out of step, and how far", () => {
    const drifted = party({
      members: [member(), member({ connectionId: "sam", name: "Sam", positionSeconds: 94 })],
    });

    render(<PartyPanel party={drifted} meConnectionId="dan" durationSeconds={6000} />);

    expect(screen.getByText("Sam is 6.0s behind")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Sam, at 1:34, 6.0s behind" })).toBeInTheDocument();
  });

  it("counts them when several are out of step", () => {
    const drifted = party({
      members: [
        member(),
        member({ connectionId: "sam", name: "Sam", positionSeconds: 94 }),
        member({ connectionId: "ruth", name: "Ruth", positionSeconds: 110 }),
      ],
    });

    render(<PartyPanel party={drifted} meConnectionId="dan" durationSeconds={6000} />);

    expect(screen.getByText("2 out of sync")).toBeInTheDocument();
  });

  it("does not count somebody who is not watching as out of step", () => {
    const paused = party({
      members: [
        member(),
        member({ connectionId: "sam", name: "Sam", positionSeconds: 10, isWatching: false }),
      ],
    });

    render(<PartyPanel party={paused} meConnectionId="dan" durationSeconds={6000} />);

    expect(screen.getByText("In sync")).toBeInTheDocument();
  });

  it("draws a member with a profile by that profile", () => {
    const withProfile = party({
      members: [member({ profileId: "3f1a6c2e-8b4d-4e2f-9a7b-1c2d3e4f5a6b" })],
    });

    render(
      <PartyPanel
        party={withProfile}
        meConnectionId="dan"
        durationSeconds={6000}
        people={[
          {
            id: "3f1a6c2e-8b4d-4e2f-9a7b-1c2d3e4f5a6b",
            name: "Dan",
            colour: "#3a8ee8",
            avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
            updatedAt: "2026-10-02T00:00:00.000Z",
          },
        ]}
      />,
    );

    expect(screen.getByRole("img", { name: "Dan, at 1:40" })).toHaveTextContent("D");
  });

  it("says how far out somebody has drifted", () => {
    const drifted = party({
      members: [member(), member({ connectionId: "sam", name: "Sam", positionSeconds: 96 })],
    });

    render(<PartyPanel party={drifted} meConnectionId="dan" />);

    expect(screen.getAllByText(/4.0s behind/).length).toBeGreaterThan(0);
  });

  it("says nothing about drift for somebody close enough for it not to matter", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" />);

    expect(screen.queryByText(/behind/)).not.toBeInTheDocument();
  });

  it("says which role each holds", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" />);

    expect(screen.getByText("Host · Sync leader")).toBeInTheDocument();
    expect(screen.getByText("Guest")).toBeInTheDocument();
  });

  it("lets the host promote somebody", async () => {
    const actor = userEvent.setup({ delay: null });
    const onSetRole = vi.fn();

    render(<PartyPanel party={party()} meConnectionId="dan" onSetRole={onSetRole} />);
    await actor.click(screen.getByRole("button", { name: "Actions for Sam" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Make co-host/ }));

    expect(onSetRole).toHaveBeenCalledWith("sam", "coHost");
  });

  it("does not offer a guest the controls for running the party", () => {
    render(<PartyPanel party={party()} meConnectionId="sam" onSetRole={vi.fn()} />);

    expect(screen.queryByRole("button", { name: /co-host/ })).not.toBeInTheDocument();
  });

  it("does not offer a guest the switches for loosening it", () => {
    render(<PartyPanel party={party()} meConnectionId="sam" onLoosen={vi.fn()} />);

    expect(screen.queryByRole("switch", { name: /scrub/ })).not.toBeInTheDocument();
  });

  it("lets the host withhold skipping while leaving pausing shared", async () => {
    const actor = userEvent.setup({ delay: null });
    const onLoosen = vi.fn();

    render(<PartyPanel party={party()} meConnectionId="dan" onLoosen={onLoosen} />);
    await actor.click(screen.getByRole("tab", { name: "Settings" }));
    await actor.click(screen.getByRole("switch", { name: /scrub/ }));

    expect(onLoosen).toHaveBeenCalledWith({ everyoneMaySeek: false });
  });

  it("asks before letting somebody go, so a stray press does not drop them out", async () => {
    const actor = userEvent.setup({ delay: null });
    const onLeave = vi.fn();

    render(<PartyPanel party={party()} meConnectionId="sam" onLeave={onLeave} />);
    await actor.click(screen.getByRole("button", { name: "Leave" }));

    const asking = await screen.findByRole("alertdialog", { name: "Leave the watch party?" });

    expect(asking).toHaveTextContent("Everyone else keeps watching.");
    expect(onLeave).not.toHaveBeenCalled();

    await actor.click(within(asking).getByRole("button", { name: "Cancel" }));
    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });

    expect(onLeave).not.toHaveBeenCalled();

    await actor.click(screen.getByRole("button", { name: "Leave" }));
    const again = await screen.findByRole("alertdialog", { name: "Leave the watch party?" });

    await actor.click(within(again).getByRole("button", { name: "Leave" }));

    expect(onLeave).toHaveBeenCalled();
  });

  it("tells the host who takes over if they leave", async () => {
    const actor = userEvent.setup({ delay: null });

    render(<PartyPanel party={party()} meConnectionId="dan" onLeave={vi.fn()} />);
    await actor.click(screen.getByRole("button", { name: "Leave" }));

    expect(await screen.findByRole("alertdialog")).toHaveTextContent("Sam becomes the host");
  });

  it("tells the last one there that leaving ends the party", async () => {
    const actor = userEvent.setup({ delay: null });

    render(
      <PartyPanel party={party({ members: [member()] })} meConnectionId="dan" onLeave={vi.fn()} />,
    );
    await actor.click(screen.getByRole("button", { name: "Leave" }));

    expect(await screen.findByRole("alertdialog")).toHaveTextContent("so the party ends");
  });

  it("speaks of leaving a listening party in a party for listening together", async () => {
    const actor = userEvent.setup({ delay: null });

    render(<PartyPanel party={party({ kind: "listen" })} meConnectionId="sam" onLeave={vi.fn()} />);
    await actor.click(screen.getByRole("button", { name: "Leave" }));

    expect(
      await screen.findByRole("alertdialog", { name: "Leave the listening party?" }),
    ).toHaveTextContent("Everyone else keeps listening.");
  });

  it("shows the link that puts somebody else in the party", () => {
    render(
      <PartyPanel
        party={party()}
        meConnectionId="dan"
        invitation="https://valence.local/watch/a-film?party=party-1"
      />,
    );

    expect(
      screen.getByDisplayValue("https://valence.local/watch/a-film?party=party-1"),
    ).toBeInTheDocument();
  });

  it("says what the link does, since a bare address does not", () => {
    render(
      <PartyPanel party={party()} meConnectionId="dan" invitation="https://valence.local/x" />,
    );

    expect(screen.getByText(/can watch along with this link/)).toBeInTheDocument();
  });

  it("copies the link when asked", async () => {
    const actor = userEvent.setup({ delay: null });
    const onCopyInvitation = vi.fn(() => Promise.resolve());

    render(
      <PartyPanel
        party={party()}
        meConnectionId="dan"
        invitation="https://valence.local/x"
        onCopyInvitation={onCopyInvitation}
      />,
    );

    await actor.click(screen.getByRole("button", { name: "Copy" }));

    expect(onCopyInvitation).toHaveBeenCalledWith("https://valence.local/x");
  });

  it("says the link was copied, then offers to copy it again a moment later", async () => {
    vi.useFakeTimers();

    render(
      <PartyPanel
        party={party()}
        meConnectionId="dan"
        invitation="https://valence.local/x"
        onCopyInvitation={() => Promise.resolve()}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
      await Promise.resolve();
    });

    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("offers the link to a guest too, since anybody may bring somebody along", () => {
    render(
      <PartyPanel party={party()} meConnectionId="sam" invitation="https://valence.local/x" />,
    );

    expect(screen.getByDisplayValue("https://valence.local/x")).toBeInTheDocument();
  });

  it("shows no link where there is none to give", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" />);

    expect(screen.queryByRole("button", { name: "Copy" })).not.toBeInTheDocument();
  });

  it("lets the host put somebody out", async () => {
    const actor = userEvent.setup({ delay: null });
    const onRemove = vi.fn();

    render(<PartyPanel party={party()} meConnectionId="dan" onRemove={onRemove} />);
    await actor.click(screen.getByRole("button", { name: "Actions for Sam" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Remove Sam from the party/ }));

    expect(onRemove).toHaveBeenCalledWith("sam");
  });

  it("does not offer to put anybody out to somebody who is not the host", () => {
    render(<PartyPanel party={party()} meConnectionId="sam" onRemove={vi.fn()} />);

    expect(screen.queryByRole("button", { name: /Remove/ })).not.toBeInTheDocument();
  });

  it("does not offer the host a way to remove themselves", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" onRemove={vi.fn()} />);

    expect(screen.queryByRole("button", { name: /Remove Dan/ })).not.toBeInTheDocument();
  });

  it("lets the host put a password on it", async () => {
    const actor = userEvent.setup({ delay: null });
    const onSetPassword = vi.fn();

    render(<PartyPanel party={party()} meConnectionId="dan" onSetPassword={onSetPassword} />);
    await actor.click(screen.getByRole("tab", { name: "Settings" }));
    await actor.type(screen.getByLabelText("Password"), "letmein");
    await actor.click(screen.getByRole("button", { name: "Set" }));

    expect(onSetPassword).toHaveBeenCalledWith("letmein");
  });

  it("will not set an empty password, which is not a password", async () => {
    render(<PartyPanel party={party()} meConnectionId="dan" onSetPassword={vi.fn()} />);
    await userEvent.click(screen.getByRole("tab", { name: "Settings" }));

    expect(screen.getByRole("button", { name: "Set" })).toBeDisabled();
  });

  it("offers to take an existing password off again", async () => {
    const actor = userEvent.setup({ delay: null });
    const onSetPassword = vi.fn();

    render(
      <PartyPanel
        party={party({ hasPassword: true })}
        meConnectionId="dan"
        onSetPassword={onSetPassword}
      />,
    );
    await actor.click(screen.getByRole("tab", { name: "Settings" }));
    await actor.click(screen.getByRole("button", { name: "Clear" }));

    expect(onSetPassword).toHaveBeenCalledWith(null);
  });

  it("offers nothing to clear where there is no password", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" onSetPassword={vi.fn()} />);

    expect(screen.queryByRole("button", { name: "Clear" })).not.toBeInTheDocument();
  });

  it("does not offer the password control to a guest", () => {
    render(<PartyPanel party={party()} meConnectionId="sam" onSetPassword={vi.fn()} />);

    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
  });

  it("says a party is protected, which is what the host needs to know it worked", async () => {
    render(
      <PartyPanel
        party={party({ hasPassword: true })}
        meConnectionId="dan"
        onSetPassword={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByRole("tab", { name: "Settings" }));

    expect(screen.getByText(/needs it to join/)).toBeInTheDocument();
  });

  it("says who the room is waiting for, so a stopped picture is explained", () => {
    render(
      <PartyPanel party={party({ isHeld: true })} meConnectionId="dan" waitingFor={["Sam"]} />,
    );

    expect(screen.getByText("Waiting for Sam to catch up")).toBeInTheDocument();
  });

  it("counts them rather than listing everybody when several are behind", () => {
    render(
      <PartyPanel
        party={party({ isHeld: true })}
        meConnectionId="dan"
        waitingFor={["Sam", "Kit"]}
      />,
    );

    expect(screen.getByText("Waiting for 2 people to catch up")).toBeInTheDocument();
  });

  it("says nothing about waiting once the room is running", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" waitingFor={["Sam"]} />);

    expect(screen.queryByText(/Waiting for/)).not.toBeInTheDocument();
  });

  it("offers to ask along somebody who is not here", async () => {
    const actor = userEvent.setup({ delay: null });
    const onAsk = vi.fn();

    render(
      <PartyPanel
        party={party()}
        meConnectionId="dan"
        people={[{ id: "profile-kit", name: "Kit" }]}
        onAsk={onAsk}
      />,
    );
    await actor.click(screen.getByRole("button", { name: "Invite Kit" }));

    expect(onAsk).toHaveBeenCalledWith("profile-kit");
  });

  it("shows a household by its own picture rather than its owner profile’s", async () => {
    vi.stubGlobal(
      "Image",
      class {
        onload: (() => void) | null = null;

        onerror: (() => void) | null = null;

        set src(_address: string) {
          queueMicrotask(() => {
            this.onload?.();
          });
        }
      },
    );

    const { container } = render(
      <PartyPanel
        party={party()}
        meConnectionId="dan"
        people={[
          {
            id: "profile-ones",
            name: "The Ones",
            avatar: { kind: "photo", isVideo: false, frame: null, hasFramedPicture: false },
            updatedAt: "2026-11-15T10:00:00.000Z",
            pictureUrl: "/api/profiles/profile-ones/household?v=1",
          },
        ]}
        onAsk={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(container.querySelector('img[src*="/household"]')).not.toBeNull();
    });
    expect(container.querySelector('img[src*="profile-ones/avatar"]')).toBeNull();

    vi.unstubAllGlobals();
  });

  it("heads the people from each linked server with where they are from, by their own name", () => {
    render(
      <PartyPanel
        party={party()}
        meConnectionId="dan"
        people={[
          { id: "profile-kit", name: "Kit" },
          {
            id: "peer~films~nino",
            name: "Nino from KKONAW",
            ownName: "Nino",
            server: { id: "films", name: "KKONAW" },
          },
        ]}
        onAsk={vi.fn()}
      />,
    );

    expect(screen.getByText("Members from KKONAW")).toBeInTheDocument();
    expect(screen.getByText("Nino")).toBeInTheDocument();
    expect(screen.queryByText("Nino from KKONAW")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Invite Nino from KKONAW" })).toBeInTheDocument();
    expect(
      screen.getByText("Kit").compareDocumentPosition(screen.getByText("Members from KKONAW")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("does not offer to ask along somebody already in the party", () => {
    render(
      <PartyPanel
        party={party({
          members: [
            member(),
            member({ connectionId: "sam", name: "Sam", profileId: "profile-sam" }),
          ],
        })}
        meConnectionId="dan"
        people={[{ id: "profile-sam", name: "Sam" }]}
        onAsk={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: /Ask Sam/ })).not.toBeInTheDocument();
  });

  it("says somebody has been asked, so they are not asked five times over", async () => {
    const actor = userEvent.setup({ delay: null });

    render(
      <PartyPanel
        party={party()}
        meConnectionId="dan"
        people={[{ id: "profile-kit", name: "Kit" }]}
        onAsk={vi.fn()}
      />,
    );
    await actor.click(screen.getByRole("button", { name: "Invite Kit" }));

    expect(screen.getByRole("button", { name: "Invite Kit" })).toBeDisabled();
  });

  it("does not offer a guest the asking, a notification being done to somebody", () => {
    render(
      <PartyPanel
        party={party()}
        meConnectionId="sam"
        people={[{ id: "profile-kit", name: "Kit" }]}
        onAsk={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: /Ask Kit/ })).not.toBeInTheDocument();
  });

  it("keeps a guest with no chat to the one view, with nothing to switch between", () => {
    render(<PartyPanel party={party()} meConnectionId="sam" />);

    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(screen.getByText("Dan")).toBeInTheDocument();
  });

  it("heads the panel with how many are in it and whether they are together", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" />);

    expect(screen.getByRole("heading", { name: "Watch party" })).toBeInTheDocument();
    expect(screen.getAllByText("In sync").length).toBeGreaterThan(0);
  });

  it("folds a long list of people away after the first few, and opens it on asking", async () => {
    const actor = userEvent.setup({ delay: null });
    const crowd = party({
      members: Array.from({ length: 9 }, (_, index) =>
        member({
          connectionId: `c${index.toString()}`,
          name: `Person ${index.toString()}`,
          role: index === 0 ? "host" : "guest",
        }),
      ),
      timekeeperId: "c0",
    });

    render(<PartyPanel party={crowd} meConnectionId="c0" />);

    const more = screen.getByRole("button", { name: /Show all/ });

    expect(more).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("Person 7").closest("[inert]")).not.toBeNull();

    await actor.click(more);

    expect(screen.getByRole("button", { name: "Show fewer" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByText("Person 7").closest("[inert]")).toBeNull();
  });

  it("scrolls down with a long list as it opens, and back up as it closes", async () => {
    const actor = userEvent.setup({ delay: null });
    const crowd = party({
      members: Array.from({ length: 9 }, (_, index) =>
        member({
          connectionId: `c${index.toString()}`,
          name: `Person ${index.toString()}`,
          role: index === 0 ? "host" : "guest",
        }),
      ),
      timekeeperId: "c0",
    });
    const scroller = document.createElement("div");
    let scrolled = 0;
    let clock = 0;
    let areaBottom = 900;
    let isClosing = false;

    scroller.style.overflowY = "auto";
    document.body.append(scroller);
    Object.defineProperty(scroller, "scrollHeight", { value: 2000 });
    Object.defineProperty(scroller, "clientHeight", { value: 500 });
    Object.defineProperty(scroller, "scrollTop", {
      get: () => scrolled,
      set: (to: number) => {
        scrolled = to;
      },
    });
    vi.spyOn(scroller, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 400, 500));
    vi.spyOn(performance, "now").mockImplementation(() => {
      clock += 200;

      return clock;
    });
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((step) => {
      if (isClosing) {
        areaBottom = 600;
      }

      step(clock);

      return 0;
    });

    render(<PartyPanel party={crowd} meConnectionId="c0" />, { container: scroller });

    const toggle = screen.getByRole("button", { name: /Show all/ });
    const area = toggle.parentElement;

    if (area === null) {
      throw new Error("The toggle sits in the fold.");
    }

    vi.spyOn(area, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(0, 300 - scrolled, 400, areaBottom - 300),
    );

    await actor.click(toggle);

    expect(scrolled).toBe(284);

    isClosing = true;
    await actor.click(screen.getByRole("button", { name: "Show fewer" }));

    expect(scrolled).toBe(-16);

    scroller.remove();
  });

  it("shows a short list whole, with nothing to unfold", () => {
    render(<PartyPanel party={party()} meConnectionId="dan" />);

    expect(screen.queryByRole("button", { name: /Show all/ })).not.toBeInTheDocument();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(PartyPanel.displayName).toBe("PartyPanel");
  });

  describe("chat", () => {
    it("lets the host turn chat on", async () => {
      const actor = userEvent.setup({ delay: null });
      const onLoosen = vi.fn();

      render(
        <PartyPanel party={party()} meConnectionId="dan" onLoosen={onLoosen} onWrite={vi.fn()} />,
      );
      await actor.click(screen.getByRole("tab", { name: "Settings" }));
      await actor.click(screen.getByRole("switch", { name: "Everyone can chat" }));

      expect(onLoosen).toHaveBeenCalledWith({ chatIsOn: true });
    });

    it("shows nobody a chat while it is off", () => {
      render(<PartyPanel party={party()} meConnectionId="sam" onWrite={vi.fn()} />);

      expect(screen.queryByRole("textbox", { name: "Say something" })).not.toBeInTheDocument();
    });

    it("shows everybody the chat once it is on, and passes on what they write", async () => {
      const actor = userEvent.setup({ delay: null });
      const onWrite = vi.fn();

      render(
        <PartyPanel
          party={party({ chatIsOn: true })}
          meConnectionId="sam"
          chat={[{ id: "a", byName: "Dan", byConnectionId: "dan", text: "popcorn?", atMs: 1 }]}
          onWrite={onWrite}
        />,
      );
      await actor.click(screen.getByRole("tab", { name: "Chat" }));

      expect(screen.getByText("popcorn?")).toBeInTheDocument();

      await actor.type(screen.getByRole("textbox", { name: "Say something" }), "yes{Enter}");

      expect(onWrite).toHaveBeenCalledWith("yes");
    });
  });
});
