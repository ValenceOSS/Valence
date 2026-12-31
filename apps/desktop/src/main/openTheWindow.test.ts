import { beforeEach, describe, expect, it, vi } from "vitest";

const show = vi.fn();

const answerAboutTheFrame = vi.fn();

let drawn: () => void = () => undefined;

vi.mock("electron", () => ({
  app: { getAppPath: () => "/app", isPackaged: true },
  shell: { openExternal: vi.fn() },
  BrowserWindow: class {
    webContents = { setWindowOpenHandler: vi.fn(), on: vi.fn() };

    show = show;

    setBackgroundColor = vi.fn();

    getNativeWindowHandle = () => Buffer.alloc(8);

    once(_event: "ready-to-show", listener: () => void) {
      drawn = listener;
    }
  },
}));

vi.mock("@ValenceDesktop/main/theNativeModule", () => ({
  theNativeModule: () => ({ hideTheTitleBarLine: vi.fn() }),
}));

vi.mock("@ValenceDesktop/main/answerAboutTheFrame", () => ({ answerAboutTheFrame }));

vi.mock("@ValenceDesktop/main/serveTheApplication", () => ({ ORIGIN: "valence://app" }));

const { openTheWindow } = await import("@ValenceDesktop/main/openTheWindow");

beforeEach(() => {
  show.mockClear();
  answerAboutTheFrame.mockClear();
});

describe("openTheWindow", () => {
  it("shows the window once its page has drawn", () => {
    openTheWindow();

    expect(show).not.toHaveBeenCalled();

    drawn();

    expect(show).toHaveBeenCalledOnce();
  });

  it("answers for the frame before anything is loaded, since the preload script stops until it is told", () => {
    const window = openTheWindow();

    expect(answerAboutTheFrame).toHaveBeenCalledExactlyOnceWith(window);
  });
});
