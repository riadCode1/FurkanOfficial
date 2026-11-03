import {
  AudioColors,
  Colors,
  getActiveThemePalette,
  isThemePaletteId,
  setActiveThemePalette,
  themePalettes,
} from "./Colors";

describe("theme palettes", () => {
  const originalPalette = getActiveThemePalette();

  afterEach(() => {
    setActiveThemePalette(originalPalette);
  });

  it("provides three valid palettes and retains the original palette by default", () => {
    expect(Object.keys(themePalettes)).toEqual(["forest", "ocean", "plum"]);
    expect(isThemePaletteId("ocean")).toBe(true);
    expect(isThemePaletteId("unknown")).toBe(false);
    expect(themePalettes.forest.audioColors.background).toBe("#171612");
    expect(themePalettes.forest.audioColors.accent).toBe("#D6B36A");
  });

  it("updates shared color tokens when a palette is selected", () => {
    setActiveThemePalette("ocean");
    expect(Colors.background).toBe("#0B1220");
    expect(AudioColors.surface).toBe("#111C2E");
    expect(AudioColors.accent).toBe("#63C7E8");

    setActiveThemePalette("plum");
    expect(Colors.background).toBe("#FFF7FA");
    expect(AudioColors.background).toBe("#FFF7FA");
    expect(AudioColors.text).toBe("#402731");
    expect(AudioColors.accent).toBe("#B83F68");
  });
});
