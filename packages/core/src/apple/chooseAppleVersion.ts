import { releaseVersion } from "@ValenceCore/functions/releaseVersion";
import { appStoreConnectToken } from "@ValenceCore/apple/appStoreConnectToken";
import { fetchHeldVersions } from "@ValenceCore/apple/fetchHeldVersions";
import { versionToBuild } from "@ValenceCore/apple/versionToBuild";

const platform = process.env["APPLE_PLATFORM"] === "TV_OS" ? "TV_OS" : "IOS";
const id = process.env["ASC_KEY_ID"] ?? "";
const issuer = process.env["ASC_ISSUER_ID"] ?? "";
const privateKey = process.env["ASC_API_KEY_P8"] ?? "";

if (id === "" || issuer === "" || privateKey === "") {
  process.stderr.write("ASC_KEY_ID, ASC_ISSUER_ID and ASC_API_KEY_P8 must all be set.\n");
  process.exit(1);
}

const held = await fetchHeldVersions(
  appStoreConnectToken({ id, issuer, privateKey }),
  process.env["APPLE_BUNDLE_ID"] ?? "app.valence.ios",
  platform,
);

process.stderr.write(
  `Apple holds for ${platform}: ${
    held.map((one) => `${one.version} (${one.state})`).join(", ") || "nothing"
  }\n`,
);

try {
  process.stdout.write(
    `${versionToBuild(process.env["ASKED_VERSION"] ?? "", held, releaseVersion())}\n`,
  );
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
