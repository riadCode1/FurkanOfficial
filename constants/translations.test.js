import { describe, expect, it } from "@jest/globals";
import { translateUiText } from "./translations";

describe("translateUiText", () => {
  it("translates static and dynamic French UI strings", () => {
    expect(translateUiText("fr", "Choose your language")).toBe(
      "Choisissez votre langue",
    );
    expect(translateUiText("fr", "Surah 3")).toBe("Sourate 3");
  });

  it("preserves whitespace and leaves other locales unchanged", () => {
    expect(translateUiText("fr", "  Language  ")).toBe("  Langue  ");
    expect(translateUiText("en", "Choose your language")).toBe(
      "Choose your language",
    );
    expect(translateUiText("fr", "__proto__")).toBe("__proto__");
  });

  it("translates onboarding, search, and dynamic learning labels into French", () => {
    expect(translateUiText("fr", "CHOOSE YOUR THEME")).toBe(
      "CHOISISSEZ VOTRE THÈME",
    );
    expect(translateUiText("fr", "No results found")).toBe(
      "Aucun résultat trouvé",
    );
    expect(translateUiText("fr", "Chapters will appear when you’re online.")).toBe(
      "Les sourates apparaîtront lorsque vous serez connecté.",
    );
    expect(translateUiText("fr", "Showing saved verses offline.")).toBe(
      "Affichage des versets enregistrés hors ligne.",
    );
    expect(translateUiText("fr", "STEP 2 OF 5")).toBe("ÉTAPE 2 SUR 5");
    expect(translateUiText("fr", "Note for 2:5")).toBe("Note sur le verset 2:5");
    expect(
      translateUiText(
        "fr",
        "Your location is ready, but the compass sensor is unavailable. Move the phone in a figure eight, then retry.",
      ),
    ).toContain("boussole");
  });

  it("translates dynamic playback, playlist, and accessibility labels", () => {
    expect(translateUiText("fr", "Added 3 Surahs to the playlist.")).toBe(
      "3 sourates ajoutées à la playlist.",
    );
    expect(translateUiText("fr", "The complete Quran recited by Mishary.")).toBe(
      "Le Coran entier récité par Mishary.",
    );
    expect(translateUiText("fr", "Count dhikr, 2 of 33")).toBe(
      "Compter le dhikr, 2 sur 33",
    );
    expect(translateUiText("fr", "Delete Morning playlist")).toBe(
      "Supprimer Morning playlist",
    );
    expect(translateUiText("fr", "Stop after 10 minutes")).toBe(
      "Arrêter après 10 minutes",
    );
    expect(
      translateUiText(
        "fr",
        "Audio recitation by Hamad Al-Durayhim · Hisn Al-Muslim",
      ),
    ).toBe("Récitation par Hamad Al-Durayhim · Hisn Al-Muslim");
    expect(translateUiText("fr", "Play dhikr audio")).toBe(
      "Lire l’audio du dhikr",
    );
  });

  it("leaves prayer names unchanged in French", () => {
    expect(translateUiText("fr", "Fajr")).toBe("Fajr");
    expect(translateUiText("fr", "Dhuhr")).toBe("Dhuhr");
  });
});
