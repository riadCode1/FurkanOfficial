const QURAN_AUDIO_BASE_URL = "https://audio.qurancdn.com/";

export const resolveAudioUrl = (audioUrl) => {
  if (typeof audioUrl !== "string" || !audioUrl.trim()) return null;

  const value = audioUrl.trim();
  if (/^(https?:|file:|content:|asset:)/i.test(value)) return value;
  if (value.startsWith("//")) return `https:${value}`;

  return `${QURAN_AUDIO_BASE_URL}${value.replace(/^\/+/, "")}`;
};
