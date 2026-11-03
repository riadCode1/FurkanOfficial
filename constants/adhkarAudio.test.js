import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { fetchAdhkarAudioCategories } from "./adhkarAudio";

const makeResponse = (data, options = {}) => ({
  ok: options.ok ?? true,
  status: options.status ?? 200,
  json: async () => data,
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("fetchAdhkarAudioCategories", () => {
  it("pairs Arabic adhkar with English category labels and individual audio URLs", async () => {
    jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(
        makeResponse([
          {
            id: 27,
            category: "أذكار الصباح والمساء",
            array: [{ id: 1, text: "ذكر عربي", count: 3, audio: "/audio/75.mp3" }],
          },
        ]),
      )
      .mockResolvedValueOnce(
        makeResponse([{ id: 27, category: "Words of remembrance for morning and evening", array: [] }]),
      );

    const categories = await fetchAdhkarAudioCategories(new AbortController().signal);

    expect(categories).toEqual([
      {
        id: 27,
        arabicName: "أذكار الصباح والمساء",
        englishName: "Words of remembrance for morning and evening",
        items: [
          {
            id: "27-1",
            content: "ذكر عربي",
            count: 3,
            audioUrl:
              "https://raw.githubusercontent.com/YousefAsalya/Islamic-Pro-azkar-API/d793023e3b69c91674023f692425950c8ebbb64d/audio/75.mp3",
          },
        ],
      },
    ]);
  });

  it("rejects items without a valid audio file", async () => {
    jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(
        makeResponse([
          {
            id: 27,
            category: "أذكار الصباح والمساء",
            array: [{ id: 1, text: "ذكر عربي", count: 3 }],
          },
        ]),
      )
      .mockResolvedValueOnce(
        makeResponse([{ id: 27, category: "Words of remembrance", array: [] }]),
      );

    await expect(fetchAdhkarAudioCategories(new AbortController().signal)).rejects.toThrow(
      "invalid audio path",
    );
  });

  it("reports failed dataset requests instead of returning empty content", async () => {
    jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(makeResponse(null, { ok: false, status: 503 }))
      .mockResolvedValueOnce(makeResponse(null));

    await expect(fetchAdhkarAudioCategories(new AbortController().signal)).rejects.toThrow(
      "Arabic: 503",
    );
  });
});
