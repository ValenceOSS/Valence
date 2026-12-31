import { Check, ChevronDown, ChevronLeft, Film, X } from "@keyline-icons/react-native";
import { spareBesideOf } from "@ValenceMobile/components/Button/spareBesideOf";

describe("spareBesideOf", () => {
  it("leaves the most room beside a sideways chevron", () => {
    expect(spareBesideOf(ChevronLeft, 24)).toBeCloseTo(6);
  });

  it("grows with the size the glyph is drawn", () => {
    expect(spareBesideOf(ChevronDown, 48)).toBeCloseTo(6);
    expect(spareBesideOf(X, 12)).toBeCloseTo(2);
    expect(spareBesideOf(Check, 24)).toBeCloseTo(2);
  });

  it("leaves no extra room beside a glyph as wide as most", () => {
    expect(spareBesideOf(Film, 24)).toBeCloseTo(0);
  });
});
