// Adhkar for English and French users: Arabic text, transliteration and a translation
// for every dua, from the masnun-dua dataset (IslamicAPI).
const DUA_BASE_URL =
  "https://cdn.jsdelivr.net/gh/islamicapi/masnun-dua@5b615c53c271f348432cc8913b81f7a220aea114";

export const DUA_LANGUAGES = ["en", "fr"];

const isRecord = (value) => value !== null && typeof value === "object";
const duaCache = new Map();

const assertLanguage = (language) => {
  if (!DUA_LANGUAGES.includes(language)) {
    throw new Error(`Unsupported Adhkar language: ${language}.`);
  }
};

const fetchJson = async (url, signal, errorMessage) => {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${errorMessage} (HTTP ${response.status}).`);
  return response.json();
};

const cleanText = (value) => (typeof value === "string" ? value.trim() : "");

export async function fetchDuaCategories(language, signal) {
  assertLanguage(language);
  const categories = await fetchJson(
    `${DUA_BASE_URL}/sub-categories/${language}.json`,
    signal,
    "Could not load Adhkar categories",
  );

  if (!Array.isArray(categories)) {
    throw new Error("The Adhkar dataset returned invalid categories.");
  }

  return categories.map((category) => {
    if (
      !isRecord(category) ||
      !Number.isInteger(category.id) ||
      typeof category.title !== "string" ||
      typeof category.category !== "string" ||
      !Array.isArray(category["dua-ids"]) ||
      category["dua-ids"].some((id) => !Number.isInteger(id))
    ) {
      throw new Error("The Adhkar dataset contains an invalid category.");
    }

    return {
      id: String(category.id),
      name: category.title,
      duaIds: category["dua-ids"],
    };
  });
}

const fetchDua = async (language, id, signal) => {
  const cacheKey = `${language}-${id}`;
  if (duaCache.has(cacheKey)) return duaCache.get(cacheKey);

  const dua = await fetchJson(
    `${DUA_BASE_URL}/translation/${language}/dua_${id}.json`,
    signal,
    `Could not load Adhkar item ${id}`,
  );
  const translation = cleanText(dua?.translation) || cleanText(dua?.introduction);
  if (
    !isRecord(dua) ||
    Number(dua.dua_id) !== id ||
    typeof dua.title !== "string" ||
    translation.length === 0
  ) {
    throw new Error(`The Adhkar dataset contains an invalid item (${id}).`);
  }

  const result = {
    id: String(id),
    title: dua.title,
    content: cleanText(dua.arabic),
    transliteration: cleanText(dua.transliteration),
    translation,
    reference: cleanText(dua.reference),
  };
  duaCache.set(cacheKey, result);
  return result;
};

export async function fetchDuaItems(language, duaIds, signal) {
  assertLanguage(language);
  if (!Array.isArray(duaIds) || duaIds.some((id) => !Number.isInteger(id))) {
    throw new Error("Adhkar item IDs are invalid.");
  }

  const items = [];
  for (let index = 0; index < duaIds.length; index += 5) {
    const batch = duaIds.slice(index, index + 5);
    items.push(...await Promise.all(batch.map((id) => fetchDua(language, id, signal))));
  }
  return items;
}
