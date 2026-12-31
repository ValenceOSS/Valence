import { describe, expect, it, vi } from "vitest";
import { failOnConsole } from "@ValenceCore/testing/failOnConsole";

type Hook = () => void;

const aRunner = () => {
  const before: Hook[] = [];
  const after: Hook[] = [];

  return {
    hooks: {
      beforeEach: (run: Hook) => {
        before.push(run);
      },
      afterEach: (run: Hook) => {
        after.push(run);
      },
    },
    start: () => {
      for (const run of before) {
        run();
      }
    },
    finish: () => {
      for (const run of after) {
        run();
      }
    },
  };
};

const aConsole = () => {
  const printedErrors = vi.fn<Console["error"]>();
  const printedWarnings = vi.fn<Console["warn"]>();

  return { printedErrors, printedWarnings, said: { error: printedErrors, warn: printedWarnings } };
};

describe("failOnConsole", () => {
  it("passes a test that says nothing", () => {
    const runner = aRunner();
    const watched = aConsole();

    failOnConsole(runner.hooks, watched.said);
    runner.start();

    expect(runner.finish).not.toThrow();
  });

  it("fails a test that writes an error, naming the first line", () => {
    const runner = aRunner();
    const watched = aConsole();

    failOnConsole(runner.hooks, watched.said);
    runner.start();
    watched.said.error("Something went wrong\n    at somewhere");

    expect(runner.finish).toThrow("console.error: Something went wrong");
  });

  it("names what a line fills in, such as the component React warns about", () => {
    const runner = aRunner();
    const watched = aConsole();

    failOnConsole(runner.hooks, watched.said);
    runner.start();
    watched.said.error("An update to %s inside a test was not wrapped in act(...).", "MediaCard");

    expect(runner.finish).toThrow(
      "console.error: An update to MediaCard inside a test was not wrapped in act(...).",
    );
  });

  it("fails a test that writes a warning", () => {
    const runner = aRunner();
    const watched = aConsole();

    failOnConsole(runner.hooks, watched.said);
    runner.start();
    watched.said.warn("Careful");

    expect(runner.finish).toThrow("console.warn: Careful");
  });

  it("still prints what was said", () => {
    const runner = aRunner();
    const watched = aConsole();

    failOnConsole(runner.hooks, watched.said);
    runner.start();
    watched.said.error("Loud", 2);

    expect(watched.printedErrors).toHaveBeenCalledWith("Loud", 2);
    expect(runner.finish).toThrow();
  });

  it("lets through a line it was told to expect", () => {
    const runner = aRunner();
    const watched = aConsole();

    failOnConsole(runner.hooks, watched.said, [/^Known noise/]);
    runner.start();
    watched.said.error("Known noise from a library");

    expect(runner.finish).not.toThrow();
  });

  it("puts the console back after each test", () => {
    const runner = aRunner();
    const watched = aConsole();

    failOnConsole(runner.hooks, watched.said);
    runner.start();
    runner.finish();

    expect(watched.said.error).toBe(watched.printedErrors);
  });

  it("starts each test with nothing said", () => {
    const runner = aRunner();
    const watched = aConsole();

    failOnConsole(runner.hooks, watched.said);
    runner.start();
    watched.said.error("Once");
    expect(runner.finish).toThrow();
    runner.start();

    expect(runner.finish).not.toThrow();
  });
});
