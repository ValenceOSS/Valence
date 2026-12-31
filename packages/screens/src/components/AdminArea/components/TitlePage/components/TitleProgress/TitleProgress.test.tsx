import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { aRequestItem } from "@ValenceClient/testing/aRequestItem";
import { TitleProgress } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/TitleProgress/TitleProgress";

describe("TitleProgress", () => {
  it("counts where everything a request waits for stands", () => {
    render(
      <TitleProgress
        request={aMediaRequest({
          kind: "series",
          items: [
            aRequestItem({ id: "a", state: "available" }),
            aRequestItem({ id: "b", episode: 2, state: "available" }),
            aRequestItem({ id: "c", episode: 3, state: "downloading" }),
            aRequestItem({ id: "d", episode: 4, state: "failed" }),
          ],
        })}
        downloads={[]}
        onStop={vi.fn()}
      />,
    );

    expect(screen.getByRole("img", { name: "Where everything stands" })).toBeInTheDocument();
    expect(screen.getByText("Available").parentElement).toHaveTextContent("2Available");
    expect(screen.getByText("Failed").parentElement).toHaveTextContent("1Failed");
    expect(screen.queryByText("Missing")).not.toBeInTheDocument();
  });
});
