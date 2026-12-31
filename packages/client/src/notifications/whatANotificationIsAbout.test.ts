import { describe, expect, it } from "vitest";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { whatANotificationIsAbout } from "@ValenceClient/notifications/whatANotificationIsAbout";

const SAID = verbatimMessage("Something happened");

/**
 * Words a server sent under a code.
 *
 * @param code - The code.
 * @returns The words.
 */
const coded = (code: string) => ({ code, message: "Words", values: {} });

describe("whatANotificationIsAbout", () => {
  it("reads the library from where the notification leads", () => {
    expect(whatANotificationIsAbout({ title: SAID, link: "/audio?listen=album:a1" })).toBe("music");
    expect(whatANotificationIsAbout({ title: SAID, link: "/?show=s1" })).toBe("show");
    expect(whatANotificationIsAbout({ title: SAID, link: "/?book=b1" })).toBe("book");
    expect(whatANotificationIsAbout({ title: SAID, link: "/?item=f1" })).toBe("film");
  });

  it("calls a new episode a show’s", () => {
    expect(
      whatANotificationIsAbout({
        title: coded("server.notifications.noticesOfNewMedia.newEpisodeOfShow"),
        link: "/?item=e1",
      }),
    ).toBe("show");
  });

  it("calls a notice about several albums music, though it leads nowhere", () => {
    expect(
      whatANotificationIsAbout({
        title: coded("server.notifications.summariseNewMedia.somethingNewToListenTo"),
        link: null,
      }),
    ).toBe("music");
  });

  it("is about no one kind where it leads nowhere and could be about anything", () => {
    expect(
      whatANotificationIsAbout({ title: coded("common.somethingNewToWatch"), link: null }),
    ).toBeNull();
    expect(whatANotificationIsAbout({ title: SAID, link: "/admin" })).toBeNull();
  });
});
