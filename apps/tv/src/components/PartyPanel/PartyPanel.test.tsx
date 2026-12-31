import { fireEvent, render, userEvent } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { aPartyMember } from "@ValenceClient/testing/aPartyMember";
import { aWatchParty } from "@ValenceClient/testing/aWatchParty";
import { aWatchPartyStateWith } from "@ValenceClient/testing/aWatchPartyStateWith";
import { PartyPanel } from "@ValenceTv/components/PartyPanel/PartyPanel";

const HOSTING = aWatchParty({
  isHeld: true,
  timekeeperId: "me",
  chatIsOn: false,
  members: [
    aPartyMember({ positionSeconds: 100 }),
    aPartyMember({
      connectionId: "them",
      accountId: "account-2",
      name: "Jo",
      role: "guest",
      positionSeconds: 95,
    }),
  ],
});

beforeEach(() => {
  installPlatform(aFakePlatform({ serverAddress: () => "https://valence.home" }));
});

describe("PartyPanel", () => {
  it("starts a party around what is playing, where there is none", async () => {
    const watchParty = aWatchPartyStateWith(jest.fn);
    const drawn = await render(
      <PartyPanel
        kind="watch"
        watchParty={watchParty}
        mediaId="a-film"
        people={[]}
        onLeave={jest.fn()}
        isPlaying={false}
      />,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Start a watch party" }));

    expect(watchParty.open).toHaveBeenCalledWith("a-film", "watch", false);
  });

  it("says who is in it, who is behind, and who the room waits for", async () => {
    const drawn = await render(
      <PartyPanel
        kind="watch"
        watchParty={aWatchPartyStateWith(jest.fn, { party: HOSTING, waitingFor: ["Jo"] })}
        mediaId="film-1"
        people={[]}
        onLeave={jest.fn()}
      />,
    );

    expect(drawn.getByText("Sam (you)")).toBeTruthy();
    expect(drawn.getByText("Guest · Watching · 5.0s behind")).toBeTruthy();
    expect(drawn.getByText("Waiting for Jo to catch up")).toBeTruthy();
  });

  it("lets whoever runs it make somebody a co-host, put them out, or loosen it", async () => {
    const watchParty = aWatchPartyStateWith(jest.fn, { party: HOSTING });
    const drawn = await render(
      <PartyPanel
        kind="watch"
        watchParty={watchParty}
        mediaId="film-1"
        people={[]}
        onLeave={jest.fn()}
      />,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Make co-host" }));
    await userEvent.press(drawn.getByRole("button", { name: "Remove Jo from the party" }));
    await userEvent.press(drawn.getByRole("button", { name: "Everyone can scrub, On" }));

    expect(watchParty.setRole).toHaveBeenCalledWith("them", "coHost");
    expect(watchParty.remove).toHaveBeenCalledWith("them");
    expect(watchParty.loosen).toHaveBeenCalledWith({ everyoneMaySeek: false });
  });

  it("asks the household along, leaving out whoever is already there", async () => {
    const watchParty = aWatchPartyStateWith(jest.fn, { party: HOSTING });
    const drawn = await render(
      <PartyPanel
        kind="watch"
        watchParty={watchParty}
        mediaId="film-1"
        people={[
          { id: "kim", name: "Kim" },
          { id: "jo", name: "Jo", accountId: "account-2" },
        ]}
        onLeave={jest.fn()}
      />,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Invite Kim" }));

    expect(watchParty.ask).toHaveBeenCalledWith("kim");
    expect(drawn.queryByRole("button", { name: /Invite Jo/u })).toBeNull();
  });

  it("heads the people from each linked server with where they are from", async () => {
    const films = { id: "films", name: "KKONAW" };
    const drawn = await render(
      <PartyPanel
        kind="watch"
        watchParty={aWatchPartyStateWith(jest.fn, { party: HOSTING })}
        mediaId="film-1"
        people={[
          { id: "kim", name: "Kim" },
          { id: "peer~films~nino", name: "Nino from KKONAW", ownName: "Nino", server: films },
        ]}
        onLeave={jest.fn()}
      />,
    );

    expect(drawn.getByText("Members from KKONAW")).toBeTruthy();
    expect(drawn.getByRole("button", { name: "Invite Nino" })).toBeTruthy();
  });

  it("asks for the password a party wants before it can be joined", async () => {
    const watchParty = aWatchPartyStateWith(jest.fn, {
      passwordWanted: { partyId: "p-9", wasWrong: true },
    });
    const drawn = await render(
      <PartyPanel
        kind="watch"
        watchParty={watchParty}
        mediaId="film-1"
        people={[]}
        onLeave={jest.fn()}
      />,
    );

    expect(drawn.getByText("That’s not the password for this party.")).toBeTruthy();

    const typing = drawn.getAllByLabelText("Watch party password").at(-1);

    if (typing === undefined) {
      throw new Error("The password field was not drawn.");
    }

    await fireEvent.changeText(typing, "popcorn");
    await userEvent.press(drawn.getByRole("button", { name: "Join" }));

    expect(watchParty.join).toHaveBeenCalledWith("p-9", "popcorn");
  });

  it("leaves the party", async () => {
    const onLeave = jest.fn();
    const watchParty = aWatchPartyStateWith(jest.fn, { party: HOSTING });
    const drawn = await render(
      <PartyPanel
        kind="watch"
        watchParty={watchParty}
        mediaId="film-1"
        people={[]}
        onLeave={onLeave}
      />,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Leave" }));

    expect(watchParty.leave).toHaveBeenCalled();
    expect(onLeave).toHaveBeenCalled();
  });

  it("starts a listening party around the song playing, once there is one", async () => {
    const watchParty = aWatchPartyStateWith(jest.fn);
    const silent = await render(
      <PartyPanel
        kind="listen"
        watchParty={watchParty}
        mediaId={null}
        people={[]}
        onLeave={jest.fn()}
      />,
    );

    expect(
      silent.getByText(
        "Play something, then start a party and send the link to anyone with an account on this server.",
      ),
    ).toBeTruthy();

    const playing = await render(
      <PartyPanel
        kind="listen"
        watchParty={watchParty}
        mediaId="song-1"
        people={[]}
        onLeave={jest.fn()}
      />,
    );

    await userEvent.press(playing.getByRole("button", { name: "Start a listening party" }));

    expect(watchParty.open).toHaveBeenCalledWith("song-1", "listen", undefined);
  });

  it("says who is listening", async () => {
    const drawn = await render(
      <PartyPanel
        kind="listen"
        watchParty={aWatchPartyStateWith(jest.fn, {
          party: aWatchParty({ kind: "listen", members: [aPartyMember()] }),
        })}
        mediaId="song-1"
        people={[]}
        onLeave={jest.fn()}
      />,
    );

    expect(drawn.getByText("1 in the party")).toBeTruthy();
    expect(drawn.getByText("Host · Listening")).toBeTruthy();
  });

  it("says somebody is paused while the whole party is", async () => {
    const drawn = await render(
      <PartyPanel
        kind="watch"
        watchParty={aWatchPartyStateWith(jest.fn, {
          party: aWatchParty({ isPlaying: false, members: [aPartyMember({ isWatching: false })] }),
        })}
        mediaId="film-1"
        people={[]}
        onLeave={jest.fn()}
      />,
    );

    expect(drawn.getByText(/Paused/u)).toBeTruthy();
  });

  it("offers no listening party to somebody already watching one", async () => {
    const drawn = await render(
      <PartyPanel
        kind="listen"
        watchParty={aWatchPartyStateWith(jest.fn, { party: aWatchParty() })}
        mediaId="song-1"
        people={[]}
        onLeave={jest.fn()}
      />,
    );

    expect(drawn.getByText("You’re in a watch party")).toBeTruthy();
  });
});
