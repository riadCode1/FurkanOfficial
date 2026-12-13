import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fetchDuaCategories, fetchDuaItems } from "./duaAdhkar";

const makeResponse = (data, options = {}) => ({
  ok: options.ok ?? true,
  status: options.status ?? 200,
  json: async () => data,
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("English / French Adhkar data", () => {
  it("loads and validates subcategories for the requested language", async () => {
    const fetchSpy = jest.spyOn(global, "fetch").mockResolvedValueOnce(
      makeResponse([
        {
          id: 12,
          title: "Adhkar du matin et du soir",
          category: "morning-and-evening",
          "dua-ids": [78, 79],
        },
      ]),
    );

    await expect(fetchDuaCategories("fr", new AbortController().signal)).resolves.toEqual([
      {
        id: "12",
        name: "Adhkar du matin et du soir",
        duaIds: [78, 79],
      },
    ]);
    expect(fetchSpy.mock.calls[0][0]).toMatch(/sub-categories\/fr\.json$/);
  });

  it("loads Arabic text, transliteration, French translation, and reference", async () => {
    jest.spyOn(global, "fetch").mockResolvedValueOnce(
      makeResponse({
        dua_id: 789,
        title: "Invocation française",
        arabic: "نص عربي",
        transliteration: "Nass 'arabi",
        translation: "Traduction française",
        reference: "Référence",
      }),
    );

    await expect(fetchDuaItems("fr", [789], new AbortController().signal)).resolves.toEqual([
      {
        id: "789",
        title: "Invocation française",
        content: "نص عربي",
        transliteration: "Nass 'arabi",
        translation: "Traduction française",
        reference: "Référence",
      },
    ]);
  });

  it("loads the English version of a dua from the English folder", async () => {
    const fetchSpy = jest.spyOn(global, "fetch").mockResolvedValueOnce(
      makeResponse({
        dua_id: 789,
        title: "English dua",
        arabic: "نص عربي",
        transliteration: "Nass 'arabi",
        translation: "English translation",
        reference: "Reference",
      }),
    );

    const [item] = await fetchDuaItems("en", [789], new AbortController().signal);
    expect(item.translation).toBe("English translation");
    expect(fetchSpy.mock.calls[0][0]).toMatch(/translation\/en\/dua_789\.json$/);
  });

  it("throws on failed text requests", async () => {
    jest.spyOn(global, "fetch").mockResolvedValueOnce(
      makeResponse(null, { ok: false, status: 503 }),
    );

    await expect(fetchDuaItems("fr", [790], new AbortController().signal)).rejects.toThrow(
      "HTTP 503",
    );
  });

  it("rejects unsupported languages", async () => {
    await expect(fetchDuaCategories("de", new AbortController().signal)).rejects.toThrow(
      "Unsupported Adhkar language",
    );
  });
});
