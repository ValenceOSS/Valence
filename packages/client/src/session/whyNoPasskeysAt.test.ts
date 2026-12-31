import { describe, expect, it } from "vitest";
import { whyNoPasskeysAt } from "@ValenceClient/session/whyNoPasskeysAt";

describe("whyNoPasskeysAt", () => {
  it("lets a named server reached over HTTPS use passkeys", () => {
    expect(whyNoPasskeysAt("https://valence.example.com")).toBeNull();
    expect(whyNoPasskeysAt("https://valence.example.com:8443/")).toBeNull();
  });

  it("lets localhost use passkeys without HTTPS", () => {
    expect(whyNoPasskeysAt("http://localhost:8420")).toBeNull();
    expect(whyNoPasskeysAt("http://valence.localhost:8420")).toBeNull();
  });

  it("says an IP address can never hold a passkey, even over HTTPS", () => {
    expect(whyNoPasskeysAt("http://192.168.1.40:8420")).toMatch(/IP address/);
    expect(whyNoPasskeysAt("https://192.168.1.40")).toMatch(/IP address/);
    expect(whyNoPasskeysAt("http://127.0.0.1:8420")).toMatch(/IP address/);
    expect(whyNoPasskeysAt("https://[fd00::1]:8420")).toMatch(/IP address/);
  });

  it("says a named server needs HTTPS", () => {
    expect(whyNoPasskeysAt("http://valence.home.arpa:8420")).toMatch(/HTTPS/);
  });

  it("says nothing about something that is not an address", () => {
    expect(whyNoPasskeysAt("")).toBeNull();
  });
});
