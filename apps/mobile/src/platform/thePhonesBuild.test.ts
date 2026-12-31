import { Platform } from "react-native";
import { thePhonesBuild } from "@ValenceMobile/platform/thePhonesBuild";

describe("thePhonesBuild", () => {
  it("says what it runs on, and falls back to a version where none was stamped", () => {
    const build = thePhonesBuild();

    expect(build.runsOn).toMatch(/iOS /u);
    expect(build.commit).toBeNull();
    expect(build.version).toMatch(/^\d+\.\d+\.\d+/u);
  });

  it("names the commit the build recorded, and nothing where it recorded something else", () => {
    process.env.EXPO_PUBLIC_VALENCE_COMMIT = "37c8562";

    expect(thePhonesBuild().commit).toBe("37c8562");

    process.env.EXPO_PUBLIC_VALENCE_COMMIT = "unknown";

    expect(thePhonesBuild().commit).toBeNull();

    delete process.env.EXPO_PUBLIC_VALENCE_COMMIT;
  });

  it("says Android on an Android phone", () => {
    const was = Platform.OS;

    Platform.OS = "android";

    expect(thePhonesBuild().runsOn).toMatch(/Android /u);

    Platform.OS = was;
  });
});
