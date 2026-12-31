import { render } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { Asked } from "@ValenceMobile/components/TheSearch/components/Asked/Asked";
import type { ReactNode } from "react";
import type { MediaRequest } from "@ValenceContracts/schemas/MediaRequest";
import { theAddressOf } from "@ValenceMobile/testing/theAddressOf";

const around = (children: ReactNode) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

/**
 * Answers the list of requests with these, and everything else with nobody.
 */
const answering = (requests: MediaRequest[]) => {
  globalThis.fetch = jest.fn((input: RequestInfo | URL) =>
    Promise.resolve(
      theAddressOf(input).endsWith("/api/requests/media?songs=true")
        ? Response.json(requests)
        : new Response(null, { status: 401 }),
    ),
  );
};

describe("Asked", () => {
  it("lists music asked for beside the films", async () => {
    answering([aMediaRequest({ kind: "album", title: "Blue", tmdbId: null })]);

    const drawn = await render(around(<Asked onAsk={jest.fn()} />));

    expect(await drawn.findByText("Blue")).toBeTruthy();
  });
});
