import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { aboutQueries } from "@ValenceClient/query/aboutQueries";
import { XtreamUserAgentField } from "./XtreamUserAgentField";
import { XTREAM_USER_AGENTS } from "./XTREAM_USER_AGENTS";

const drawn = (initial: string | null) => {
  const onChange = vi.fn();
  const cache = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });

  cache.setQueryData(aboutQueries.server().queryKey, { version: "1.4.0", features: [] });

  render(
    <QueryClientProvider client={cache}>
      <XtreamUserAgentField initial={initial} onChange={onChange} />
    </QueryClientProvider>,
  );

  return { onChange };
};

describe("XtreamUserAgentField", () => {
  it("starts at Valence’s own, showing what it sends, and tells VLC’s once it is chosen", async () => {
    const { onChange } = drawn(null);

    expect(screen.getByRole("combobox", { name: "User agent" })).toHaveTextContent("Valence/1.4.0");

    await userEvent.click(screen.getByRole("combobox", { name: "User agent" }));
    await userEvent.click(
      await screen.findByRole("option", { name: "VLC VLC/3.0.24 LibVLC/3.0.24" }),
    );

    expect(onChange).toHaveBeenLastCalledWith(XTREAM_USER_AGENTS.vlc);
  });

  it("tells what is typed once Custom is chosen, and Valence’s own while nothing is", async () => {
    const { onChange } = drawn(null);

    await userEvent.click(screen.getByRole("combobox", { name: "User agent" }));
    await userEvent.click(await screen.findByRole("option", { name: "Custom" }));

    expect(onChange).toHaveBeenLastCalledWith(null);

    await userEvent.type(screen.getByLabelText("User agent to send"), "SomePlayer/1.0", {
      delay: null,
    });

    expect(onChange).toHaveBeenLastCalledWith("SomePlayer/1.0");
  });

  it("starts at Custom, with it typed in, for a user agent of its own", () => {
    drawn("SomePlayer/1.0");

    expect(screen.getByLabelText("User agent to send")).toHaveValue("SomePlayer/1.0");
  });
});
