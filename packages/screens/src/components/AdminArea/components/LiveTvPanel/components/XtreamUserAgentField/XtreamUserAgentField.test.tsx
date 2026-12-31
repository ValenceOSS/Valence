import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { aboutQueries } from "@ValenceClient/query/aboutQueries";
import { XtreamUserAgentField } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamUserAgentField/XtreamUserAgentField";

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
  it("starts at Custom, with it typed in, for a user agent of its own", () => {
    drawn("SomePlayer/1.0");

    expect(screen.getByLabelText("User agent to send")).toHaveValue("SomePlayer/1.0");
  });
});
