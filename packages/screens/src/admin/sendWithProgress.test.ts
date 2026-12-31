import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendWithProgress } from "@ValenceScreens/admin/sendWithProgress";

type Listener = (event: { loaded: number }) => void;

class FakeSending {
  static last: FakeSending | null = null;

  method = "";
  address = "";
  headers: Record<string, string> = {};
  responseType = "";
  status = 0;
  responseText = "";
  sent: Blob | null = null;
  wasAborted = false;
  private heard = new Map<string, Listener[]>();
  upload = {
    addEventListener: (type: string, listener: Listener) => {
      this.listen(`upload:${type}`, listener);
    },
  };

  constructor() {
    FakeSending.last = this;
  }

  open(method: string, address: string) {
    this.method = method;
    this.address = address;
  }

  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }

  addEventListener(type: string, listener: Listener) {
    this.listen(type, listener);
  }

  send(body: Blob) {
    this.sent = body;
  }

  abort() {
    this.wasAborted = true;
    this.fire("abort");
  }

  fire(type: string, loaded = 0) {
    this.heard.get(type)?.forEach((listener) => {
      listener({ loaded });
    });
  }

  private listen(type: string, listener: Listener) {
    this.heard.set(type, [...(this.heard.get(type) ?? []), listener]);
  }
}

const sending = (): FakeSending => {
  if (FakeSending.last === null) {
    throw new Error("Nothing was sent.");
  }

  return FakeSending.last;
};

beforeEach(() => {
  FakeSending.last = null;
  vi.stubGlobal("XMLHttpRequest", FakeSending);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("sendWithProgress", () => {
  it("sends the body as raw bytes, to the address, with the method it was given", () => {
    const body = new Blob(["a piece"]);

    void sendWithProgress("/api/upload", { method: "PUT", body });

    expect(sending()).toMatchObject({
      method: "PUT",
      address: "/api/upload",
      headers: { "content-type": "application/octet-stream" },
      sent: body,
    });
  });

  it("says how many bytes have left as they go", () => {
    const onSent = vi.fn<(bytes: number) => void>();

    void sendWithProgress("/api/upload", { method: "PUT", body: new Blob(["abcd"]) }, onSent);
    sending().fire("upload:progress", 1);
    sending().fire("upload:progress", 3);

    expect(onSent.mock.calls).toEqual([[1], [3]]);
  });

  it("hands back what the server answered, the way fetch would", async () => {
    const answer = sendWithProgress("/api/upload", { method: "POST", body: new Blob(["a"]) });

    sending().status = 201;
    sending().responseText = '{"bytes":1}';
    sending().fire("load");

    const answered = await answer;

    expect(answered.status).toBe(201);
    await expect(answered.json()).resolves.toEqual({ bytes: 1 });
  });

  it("gives an answer with no body where the status allows none", async () => {
    const answer = sendWithProgress("/api/upload", { method: "PUT", body: new Blob(["a"]) });

    sending().status = 204;
    sending().fire("load");

    expect((await answer).body).toBeNull();
  });

  it("fails in plain words when the connection drops", async () => {
    const answer = sendWithProgress("/api/upload", { method: "PUT", body: new Blob(["a"]) });

    sending().fire("error");

    await expect(answer).rejects.toThrow("The connection dropped.");
  });

  it("stops sending when it is cancelled", async () => {
    const stop = new AbortController();
    const answer = sendWithProgress("/api/upload", {
      method: "PUT",
      body: new Blob(["a"]),
      signal: stop.signal,
    });

    stop.abort();

    await expect(answer).rejects.toThrow("The upload was stopped.");
    expect(sending().wasAborted).toBe(true);
  });

  it("sends nothing where it was cancelled before it began", async () => {
    const stop = new AbortController();

    stop.abort();

    await expect(
      sendWithProgress("/api/upload", {
        method: "PUT",
        body: new Blob(["a"]),
        signal: stop.signal,
      }),
    ).rejects.toThrow("The upload was stopped.");
    expect(FakeSending.last).toBeNull();
  });
});
