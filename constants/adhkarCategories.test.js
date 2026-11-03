import { describe, expect, it } from "@jest/globals";
import { FRENCH_ADHKAR_CATEGORIES } from "./adhkarCategories";

describe("French Adhkar category names", () => {
  it("provides a French title for every category in the audio dataset", () => {
    expect(Object.keys(FRENCH_ADHKAR_CATEGORIES)).toHaveLength(132);
    for (let id = 1; id <= 132; id += 1) {
      expect(FRENCH_ADHKAR_CATEGORIES[id]).toEqual(expect.any(String));
      expect(FRENCH_ADHKAR_CATEGORIES[id].length).toBeGreaterThan(0);
    }
  });
});
