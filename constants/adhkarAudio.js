const ADHKAR_DATASET_BASE_URL =
  "https://raw.githubusercontent.com/YousefAsalya/Islamic-Pro-azkar-API/d793023e3b69c91674023f692425950c8ebbb64d";

const isRecord = (value) => value !== null && typeof value === "object";

const resolveAudioUrl = (audioPath) => {
  if (typeof audioPath !== "string" || !/^\/audio\/[A-Za-z0-9._-]+\.mp3$/.test(audioPath)) {
    throw new Error("The Adhkar audio dataset contains an invalid audio path.");
  }

  return `${ADHKAR_DATASET_BASE_URL}${audioPath}`;
};

export async function fetchAdhkarAudioCategories(signal) {
  const [arabicResponse, englishResponse] = await Promise.all([
    fetch(`${ADHKAR_DATASET_BASE_URL}/data/ar.json`, { signal }),
    fetch(`${ADHKAR_DATASET_BASE_URL}/data/en.json`, { signal }),
  ]);

  if (!arabicResponse.ok || !englishResponse.ok) {
    throw new Error(
      `Adhkar audio dataset request failed (Arabic: ${arabicResponse.status}, English: ${englishResponse.status}).`,
    );
  }

  const [arabicData, englishData] = await Promise.all([
    arabicResponse.json(),
    englishResponse.json(),
  ]);

  if (!Array.isArray(arabicData) || !Array.isArray(englishData)) {
    throw new Error("The Adhkar audio dataset returned an invalid response.");
  }

  const englishCategories = new Map(
    englishData
      .filter((category) => isRecord(category) && Number.isInteger(category.id))
      .map((category) => [category.id, category]),
  );

  return arabicData.map((category) => {
    if (
      !isRecord(category) ||
      !Number.isInteger(category.id) ||
      typeof category.category !== "string" ||
      !Array.isArray(category.array)
    ) {
      throw new Error("The Adhkar audio dataset contains an invalid category.");
    }

    const englishCategory = englishCategories.get(category.id);
    if (!englishCategory || typeof englishCategory.category !== "string") {
      throw new Error(`The Adhkar audio dataset is missing category ${category.id} in English.`);
    }

    const items = category.array.map((item) => {
      if (
        !isRecord(item) ||
        !Number.isInteger(item.id) ||
        typeof item.text !== "string" ||
        item.text.trim().length === 0
      ) {
        throw new Error(`The Adhkar audio dataset contains an invalid item in category ${category.id}.`);
      }

      return {
        id: `${category.id}-${item.id}`,
        content: item.text,
        count: item.count,
        audioUrl: resolveAudioUrl(item.audio),
      };
    });

    return {
      id: category.id,
      arabicName: category.category,
      englishName: englishCategory.category.trim(),
      items,
    };
  });
}
