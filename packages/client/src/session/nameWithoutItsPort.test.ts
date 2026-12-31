import { describe, expect, it } from "vitest";
import { nameWithoutItsPort } from "@ValenceClient/session/nameWithoutItsPort";

describe("nameWithoutItsPort", () => {
  it("drops the port the address already says", () => {
    expect(nameWithoutItsPort("Home Cinema on studio (8433)", "http://192.168.1.36:8433")).toBe(
      "Home Cinema on studio",
    );
  });

  it("keeps a name with no port, or a port the address does not say", () => {
    expect(nameWithoutItsPort("Valence on studio", "http://192.168.1.36:8420")).toBe(
      "Valence on studio",
    );
    expect(nameWithoutItsPort("Valence on studio (8433)", "http://192.168.1.36:8420")).toBe(
      "Valence on studio (8433)",
    );
    expect(nameWithoutItsPort("Valence (8433)", "https://valence.example.com")).toBe(
      "Valence (8433)",
    );
  });
});
