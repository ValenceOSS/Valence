import { swapTheHandBack } from "@ValenceClient/phone/swapTheHandBack";
import { aSecretAndItsChallenge } from "@ValenceMobile/platform/aSecretAndItsChallenge";
import { signInOnTheWeb } from "@ValenceMobile/platform/signInOnTheWeb";
import { signInThroughTheBrowser } from "@ValenceMobile/platform/signInThroughTheBrowser";

jest.mock("@ValenceClient/phone/swapTheHandBack", () => ({ swapTheHandBack: jest.fn() }));

jest.mock("@ValenceMobile/platform/aSecretAndItsChallenge", () => ({
  aSecretAndItsChallenge: jest.fn(),
}));

jest.mock("@ValenceMobile/platform/signInOnTheWeb", () => ({ signInOnTheWeb: jest.fn() }));

beforeEach(() => {
  jest
    .mocked(aSecretAndItsChallenge)
    .mockReset()
    .mockResolvedValue({ secret: "the-secret", challenge: "the-challenge" });
  jest.mocked(signInOnTheWeb).mockReset().mockResolvedValue("valence://signed-in?code=abc");
  jest.mocked(swapTheHandBack).mockReset().mockResolvedValue(true);
});

describe("signInThroughTheBrowser", () => {
  it("opens the sign-in page on this server with the challenge and not the secret", async () => {
    await signInThroughTheBrowser();

    const opened = jest.mocked(signInOnTheWeb).mock.calls[0]?.[0] ?? "";

    expect(opened).toMatch(/\/phone-sign-in\?challenge=the-challenge$/u);
    expect(opened).not.toContain("the-secret");
  });

  it("tells the page who was chosen in the app, where somebody was", async () => {
    await signInThroughTheBrowser("3fa85f64-5717-4562-b3fc-2c963f66afa6");

    expect(jest.mocked(signInOnTheWeb).mock.calls[0]?.[0]).toMatch(
      /\/phone-sign-in\?challenge=the-challenge&profile=3fa85f64-5717-4562-b3fc-2c963f66afa6$/u,
    );
  });

  it("swaps the code that came back with the secret it kept", async () => {
    expect(await signInThroughTheBrowser()).toBe("in");
    expect(swapTheHandBack).toHaveBeenCalledWith("abc", "the-secret");
  });

  it("says somebody gave up where they closed the sheet", async () => {
    jest.mocked(signInOnTheWeb).mockResolvedValue(null);

    expect(await signInThroughTheBrowser()).toBe("cancelled");
    expect(swapTheHandBack).not.toHaveBeenCalled();
  });

  it("says it failed where the sheet would not open", async () => {
    jest.mocked(signInOnTheWeb).mockRejectedValue(new Error("no sheet"));

    expect(await signInThroughTheBrowser()).toBe("failed");
  });

  it("says it failed where the page came back with no code", async () => {
    jest.mocked(signInOnTheWeb).mockResolvedValue("valence://signed-in");

    expect(await signInThroughTheBrowser()).toBe("failed");
    expect(swapTheHandBack).not.toHaveBeenCalled();
  });

  it("says it failed where the server would not swap it", async () => {
    jest.mocked(swapTheHandBack).mockResolvedValue(false);

    expect(await signInThroughTheBrowser()).toBe("failed");
  });
});
