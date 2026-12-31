import { describe, expect, it } from "vitest";
import { createFilingBoard } from "@ValenceRequests/downloads/createFilingBoard";

describe("createFilingBoard", () => {
  it("says nothing of a download no pass has lined up", () => {
    expect(createFilingBoard().stateOf("a")).toBeNull();
  });

  it("says what is lined up is waiting, and the one begun is importing", () => {
    const board = createFilingBoard();

    board.line(["a", "b"]);
    board.begin("a");

    expect(board.stateOf("a")).toBe("importing");
    expect(board.stateOf("b")).toBe("waiting");
  });

  it("says the one before is no longer importing once the next is begun", () => {
    const board = createFilingBoard();

    board.line(["a", "b"]);
    board.begin("a");
    board.begin("b");

    expect(board.stateOf("a")).toBeNull();
    expect(board.stateOf("b")).toBe("importing");
  });

  it("clears the line and what is importing once the pass is over", () => {
    const board = createFilingBoard();

    board.line(["a", "b"]);
    board.begin("a");
    board.settle(board.mark());

    expect(board.stateOf("a")).toBeNull();
    expect(board.stateOf("b")).toBeNull();
  });

  it("keeps a download asked for during a pass waiting for the next one", () => {
    const board = createFilingBoard();
    const askedBefore = board.mark();

    board.ask("a");
    board.settle(askedBefore);

    expect(board.stateOf("a")).toBe("waiting");
    expect(board.asked()).toEqual(["a"]);
  });

  it("lets go of a download asked for before a pass that could not begin it", () => {
    const board = createFilingBoard();

    board.ask("a");
    board.settle(board.mark());

    expect(board.stateOf("a")).toBeNull();
    expect(board.isAsked("a")).toBe(false);
  });

  it("says how far the download importing has got, and forgets it once another begins", () => {
    const board = createFilingBoard();
    const halfway = {
      how: "copying",
      name: "Dune.mkv",
      into: "/media/Films/Dune (2021)",
      doneBytes: 5,
      totalBytes: 10,
    } as const;

    board.begin("a");
    board.report("a", halfway);
    board.report("b", { ...halfway, doneBytes: 9 });

    expect(board.progressOf("a")).toEqual(halfway);
    expect(board.progressOf("b")).toBeNull();

    board.begin("b");

    expect(board.progressOf("a")).toBeNull();
    expect(board.progressOf("b")).toBeNull();
  });

  it("keeps a download asked for again during the pass that tried it, for the next pass", () => {
    const board = createFilingBoard();

    board.ask("a");

    const askedBefore = board.mark();

    board.begin("a");
    board.ask("a");
    board.settle(askedBefore);

    expect(board.isAsked("a")).toBe(true);
    expect(board.stateOf("a")).toBe("waiting");
  });

  it("stops saying anything is importing once the import ends, leaving the rest lined up", () => {
    const board = createFilingBoard();

    board.line(["b"]);
    board.begin("a");
    board.idle();

    expect(board.stateOf("a")).toBeNull();
    expect(board.progressOf("a")).toBeNull();
    expect(board.stateOf("b")).toBe("waiting");
  });

  it("stops counting a download as asked for once a pass begins it", () => {
    const board = createFilingBoard();

    board.ask("a");
    board.begin("a");

    expect(board.isAsked("a")).toBe(false);
    expect(board.stateOf("a")).toBe("importing");
  });
});
