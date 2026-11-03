export const HIFZ_STORAGE_KEY = "smartHifz.state.v1";
export const CHAPTERS_CACHE_KEY = "smartHifz.chapters.v1";
export const SMART_HIFZ_PROGRESS_ACTION_KEY = "smartHifz.progressAction.v1";

export const getLocalDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getHifzStats = (verseProgress, chapters, now = Date.now()) => {
  const records = Object.entries(verseProgress || {});
  const memorizedCount = records.filter(([, item]) => item?.status === "memorized").length;
  const learningCount = records.filter(([, item]) => item?.status && item.status !== "memorized").length;
  const dueCount = records.filter(([, item]) => item?.nextReviewAt && item.nextReviewAt <= now).length;
  const completedSurahs = (chapters || []).filter((chapter) => {
    const total = Number(chapter.verses_count);
    if (!Number.isInteger(total) || total < 1) return false;
    for (let verse = 1; verse <= total; verse += 1) {
      if (verseProgress[`${chapter.id}:${verse}`]?.status !== "memorized") return false;
    }
    return true;
  }).length;

  return { memorizedCount, learningCount, dueCount, completedSurahs };
};

export const getPracticeStreak = (activity, today = getLocalDateKey()) => {
  const dates = new Set(Object.keys(activity || {}).filter((date) => {
    const day = activity[date];
    return (day?.newAyatMemorized || 0) + (day?.successfulRevisions || 0) + (day?.completedSessions || 0) > 0;
  }));
  const cursor = new Date(`${today}T12:00:00`);
  if (!dates.has(today)) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (dates.has(getLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};

export const getAchievementDefinitions = (stats, activity, successfulVerseKeys) => {
  const successfulReviews = new Set(successfulVerseKeys || []).size;
  const sessionCount = Object.values(activity || {}).reduce(
    (total, day) => total + (Number(day?.completedSessions) || 0), 0
  );
  const streak = getPracticeStreak(activity);
  return [
    { id: "first-ayah", title: "First ayah", description: "Mark your first ayah as memorized.", unlocked: stats.memorizedCount >= 1 },
    { id: "ten-ayat", title: "10 ayat", description: "Memorize 10 distinct ayat.", unlocked: stats.memorizedCount >= 10 },
    { id: "fifty-ayat", title: "50 ayat", description: "Memorize 50 distinct ayat.", unlocked: stats.memorizedCount >= 50 },
    { id: "hundred-ayat", title: "100 ayat", description: "Memorize 100 distinct ayat.", unlocked: stats.memorizedCount >= 100 },
    { id: "first-surah", title: "First surah", description: "Complete every ayah in a surah.", unlocked: stats.completedSurahs >= 1 },
    { id: "five-surahs", title: "Five surahs", description: "Complete five surahs.", unlocked: stats.completedSurahs >= 5 },
    { id: "first-session", title: "First session", description: "Complete a memorization session.", unlocked: sessionCount >= 1 },
    { id: "three-day-streak", title: "Three-day practice", description: "Practice on three consecutive days.", unlocked: streak >= 3 },
    { id: "seven-day-streak", title: "Seven-day practice", description: "Practice on seven consecutive days.", unlocked: streak >= 7 },
    { id: "thirty-day-streak", title: "Thirty-day journey", description: "Practice on 30 consecutive days.", unlocked: streak >= 30 },
    { id: "first-revision", title: "First successful revision", description: "Successfully review an ayah.", unlocked: successfulReviews >= 1 },
    { id: "twenty-five-revisions", title: "Revision progress", description: "Successfully review 25 distinct ayat.", unlocked: successfulReviews >= 25 },
    { id: "hundred-revisions", title: "Revision master", description: "Successfully review 100 distinct ayat.", unlocked: successfulReviews >= 100 },
  ];
};

export const getWeeklyActivity = (activity, now = new Date()) => Array.from({ length: 7 }, (_, index) => {
  const date = new Date(now);
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - (6 - index));
  const key = getLocalDateKey(date);
  return { date: key, ...(activity?.[key] || {}) };
});
