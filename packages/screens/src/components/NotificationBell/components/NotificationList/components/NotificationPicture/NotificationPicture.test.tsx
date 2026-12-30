import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { NotificationPicture } from "./NotificationPicture";

describe("NotificationPicture", () => {
  it("shows the cover of the album a notification opens", () => {
    const { container } = render(
      <NotificationPicture
        notification={{
          event: "requests.available",
          title: verbatimMessage("Supersonic is ready"),
          link: "/audio?listen=album:a1",
          picture: null,
        }}
        isUnread
      />,
    );

    expect(container.querySelector("img")?.getAttribute("src")).toContain("/api/music/albums/a1");
  });

  it("falls back to a mark where the picture cannot be read", () => {
    const { container } = render(
      <NotificationPicture
        notification={{
          event: "requests.available",
          title: verbatimMessage("Supersonic is ready"),
          link: "/audio?listen=album:a1",
          picture: null,
        }}
        isUnread={false}
      />,
    );

    const picture = container.querySelector("img");

    if (picture !== null) {
      fireEvent.error(picture);
    }

    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("marks a notice about several things with nothing to open", () => {
    const { container } = render(
      <NotificationPicture
        notification={{
          event: "media.added",
          title: verbatimMessage("New music"),
          link: null,
          picture: null,
        }}
        isUnread
      />,
    );

    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(NotificationPicture.displayName).toBe("NotificationPicture");
  });
});
