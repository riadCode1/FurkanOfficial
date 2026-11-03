import { afterEach, describe, expect, it, jest } from "@jest/globals";
import {
  fetchFrenchAdhkarCategories,
  fetchFrenchAdhkarItems,
} from "./frenchAdhkar";

const makeResponse = (data, options = {}) => ({
  ok: options.ok ?? true,
  status: options.status ?? 200,
  json: async () => data,
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("French Adhkar data", () => {
  it("loads and validates French subcategories", async () => {
    jest.spyOn(global, "fetch").mockResolvedValueOnce(
      makeResponse([
        {
          id: 12,
          title: "Adhkar du matin et du soir",
          category: "morning-and-evening",
          "dua-ids": [78, 79],
        },
      ]),
    );

    await expect(fetchFrenchAdhkarCategories(new AbortController().signal)).resolves.toEqual([
      {
        id: "12",
        frenchName: "Adhkar du matin et du soir",
        duaIds: [78, 79],
      },
    ]);
  });

  it("loads Arabic text, French translation, and reference for a dua", async () => {
    jest.spyOn(global, "fetch").mockResolvedValueOnce(
      makeResponse({
        dua_id: 789,
        title: "Invocation française",
        arabic: "نص عربي",
        translation: "Traduction française",
        reference: "Référence",
      }),
    );

    await expect(fetchFrenchAdhkarItems([789], new AbortController().signal)).resolves.toEqual([
      {
        id: "789",
        title: "Invocation française",
        content: "نص عربي",
        translation: "Traduction française",
        reference: "Référence",
      },
    ]);
  });

  it("throws on failed French text requests", async () => {
    jest.spyOn(global, "fetch").mockResolvedValueOnce(
      makeResponse(null, { ok: false, status: 503 }),
    );

    await expect(fetchFrenchAdhkarItems([790], new AbortController().signal)).rejects.toThrow(
      "HTTP 503",
    );
  });
});