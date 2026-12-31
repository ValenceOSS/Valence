import { describe, expect, it } from "vitest";
import { facesWorthLookingFor } from "@ValenceServer/onScreen/facesWorthLookingFor";

const member = (
  personId: number | null,
  role = "Somebody",
  imageUrl: string | null = "/a.jpg",
) => ({
  personId,
  name: "A name",
  role,
  imageUrl,
});

describe("facesWorthLookingFor", () => {
  it("leaves out voices, people with no photo or page, and anybody twice", () => {
    expect(
      facesWorthLookingFor([
        member(1),
        member(1, "Somebody else"),
        member(2, "A bear (voice)"),
        member(3, "Unseen", null),
        member(null),
        member(4),
      ]),
    ).toEqual([
      { personId: 1, photoUrl: "/a.jpg" },
      { personId: 4, photoUrl: "/a.jpg" },
    ]);
  });

  it("looks for sixty people at most", () => {
    expect(
      facesWorthLookingFor(Array.from({ length: 80 }, (_, at) => member(at + 1))),
    ).toHaveLength(60);
  });
});
