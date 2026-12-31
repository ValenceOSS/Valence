import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithAnswers } from "@ValenceScreens/testing/renderWithAnswers";
import { describe, expect, it, vi } from "vitest";
import { MissingRow } from "@ValenceScreens/components/ShowDialog/components/MissingRow/MissingRow";

describe("MissingRow", () => {
  it("calls the episode what the catalogue calls it, when it said", () => {
    renderWithAnswers(
      <MissingRow showTitle="A show" episodeNumber={3} title="Someone Is Thinking of Someone" />,
    );

    expect(screen.getByText("3. Someone Is Thinking of Someone")).toBeInTheDocument();
  });

  it("falls back to the number when nothing named it", () => {
    renderWithAnswers(<MissingRow showTitle="A show" episodeNumber={3} />);

    expect(screen.getByText("Episode 3")).toBeInTheDocument();
  });

  it("says how far an episode somebody asked for has got, in place of asking for it", () => {
    renderWithAnswers(
      <MissingRow
        showTitle="A show"
        episodeNumber={3}
        airs="Aired 10 Oct 2024"
        onTheWay="awaitingApproval"
        onRequest={vi.fn()}
      />,
    );

    expect(screen.getByText("Waiting for approval")).toBeInTheDocument();
    expect(screen.getByText("Not in any library · Aired 10 Oct 2024")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Request" })).not.toBeInTheDocument();
  });

  it("leaves asking for an episode to the page about it, rather than a button of its own", async () => {
    const onRequest = vi.fn();

    renderWithAnswers(
      <MissingRow showTitle="A show" episodeNumber={3} overview="A heist." onRequest={onRequest} />,
    );

    expect(screen.queryByRole("button", { name: "Request" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /About Episode 3/ }));

    expect(await screen.findByRole("button", { name: "Request season" })).toBeInTheDocument();
  });

  it("says when the episode airs, so a gap that is only the future is not mistaken for a hole", () => {
    renderWithAnswers(<MissingRow showTitle="A show" episodeNumber={4} airs="Airs in 7 days" />);

    expect(screen.getByText("Not in any library · Airs in 7 days")).toBeInTheDocument();
  });
});
