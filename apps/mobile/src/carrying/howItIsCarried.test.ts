import { faceTag } from "@ValenceMobile/carrying/faceTag";
import { MARK_TAG } from "@ValenceMobile/carrying/MARK_TAG";
import { howItIsCarried } from "@ValenceMobile/carrying/howItIsCarried";

describe("howItIsCarried", () => {
  it("glides Valence’s mark, waits three seconds for a screen to take it, and fades it quickly", () => {
    expect(howItIsCarried(MARK_TAG)).toEqual({
      glides: true,
      lifts: false,
      waitsFor: 3000,
      fadesOver: 250,
    });
  });

  it("lifts a face while nothing has taken it, and waits a while longer for one", () => {
    expect(howItIsCarried(faceTag("profile-1"))).toEqual({
      glides: false,
      lifts: true,
      waitsFor: 4000,
      fadesOver: 180,
    });
  });
});
