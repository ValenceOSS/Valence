import { generateKeyPairSync, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import { appStoreConnectToken } from "@ValenceCore/apple/appStoreConnectToken";

const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const KEY = {
  id: "ABC123",
  issuer: "issuer-1",
  privateKey: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
};

describe("appStoreConnectToken", () => {
  it("names the key and its issuer, for Apple, for ten minutes", () => {
    const [header = "", payload = ""] = appStoreConnectToken(KEY, 1_000_000).split(".");

    expect(JSON.parse(Buffer.from(header, "base64url").toString())).toEqual({
      alg: "ES256",
      kid: "ABC123",
      typ: "JWT",
    });
    expect(JSON.parse(Buffer.from(payload, "base64url").toString())).toEqual({
      iss: "issuer-1",
      iat: 1000,
      exp: 1600,
      aud: "appstoreconnect-v1",
    });
  });

  it("is signed with the key, so Apple can check it", () => {
    const [header = "", payload = "", signature = ""] = appStoreConnectToken(KEY).split(".");

    expect(
      verify(
        "sha256",
        Buffer.from(`${header}.${payload}`),
        { key: publicKey, dsaEncoding: "ieee-p1363" },
        Buffer.from(signature, "base64url"),
      ),
    ).toBe(true);
  });
});
