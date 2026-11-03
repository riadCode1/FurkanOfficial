const FRENCH_ADHKAR_BASE_URL =
  "https://cdn.jsdelivr.net/gh/islamicapi/masnun-dua@5b615c53c271f348432cc8913b81f7a220aea114";

const isRecord = (value) => value !== null && typeof value === "object";
const frenchDuaCache = new Map();

const fetchJson = async (url, signal, errorMessage) => {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${errorMessage} (HTTP ${response.status}).`);
  return response.json();
};

export async function fetchFrenchAdhkarCategories(signal) {
  const categories = await fetchJson(
    `${FRENCH_ADHKAR_BASE_URL}/sub-categories/fr.json`,
    signal,
    "Could not load French Adhkar categories",
  );

  if (!Array.isArray(categories)) {
    throw new Error("The French Adhkar dataset returned invalid categories.");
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
      throw new Error("The French Adhkar dataset contains an invalid category.");
    }

    return {
      id: String(category.id),
      frenchName: category.title,
      duaIds: category["dua-ids"],
    };
  });
}

const fetchFrenchDua = async (id, signal) => {
  if (frenchDuaCache.has(id)) return frenchDuaCache.get(id);

  const dua = await fetchJson(
    `${FRENCH_ADHKAR_BASE_URL}/translation/fr/dua_${id}.json`,
    signal,
    `Could not load French Adhkar item ${id}`,
  );
  const translation = dua?.translation?.trim() || dua?.introduction?.trim();
  if (
    !isRecord(dua) ||
    Number(dua.dua_id) !== id ||
    typeof dua.title !== "string" ||
    typeof translation !== "string" ||
    translation.length === 0
  ) {
    throw new Error(`The French Adhkar dataset contains an invalid item (${id}).`);
  }

  const result = {
    id: String(id),
    title: dua.title,
    content: typeof dua.arabic === "string" ? dua.arabic : "",
    translation,
    reference: typeof dua.reference === "string" ? dua.reference : "",
  };
  frenchDuaCache.set(id, result);
  return result;
};

export async function fetchFrenchAdhkarItems(duaIds, signal) {
  if (!Array.isArray(duaIds) || duaIds.some((id) => !Number.isInteger(id))) {
    throw new Error("French Adhkar item IDs are invalid.");
  }

  const items = [];
  for (let index = 0; index < duaIds.length; index += 5) {
    const batch = duaIds.slice(index, index + 5);
    items.push(...await Promise.all(batch.map((id) => fetchFrenchDua(id, signal))));
  }
  return items;
}