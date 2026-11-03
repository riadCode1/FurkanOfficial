import {
  getAchievementDefinitions,
  getHifzStats,
  getLocalDateKey,
  getPracticeStreak,
  getWeeklyActivity,
} from "./smartHifzProgress";

describe("Smart Hifz progress calculations", () => {
  it("counts distinct memorized ayat and only fully completed Surahs", () => {
    const progress = {
      "1:1": { status: "memorized" },
      "1:2": { status: "memorized" },
      "2:1": { status: "learning" },
      "1:3": { status: "learning", nextReviewAt: 10 },
    };
    const chapters = [
      { id: 1, verses_count: 2 },
      { id: 2, verses_count: 1 },
    ];

    expect(getHifzStats(progress, chapters, 20)).toEqual({
      memorizedCount: 2,
      learningCount: 2,
      dueCount: 1,
      completedSurahs: 1,
    });
  });

  it("counts consecutive local calendar dates and keeps weekly activity ordered", () => {
    const activity = {
      "2026-01-01": { completedSessions: 1 },
      "2026-01-02": { successfulRevisions: 2 },
      "2026-01-04": { newAyatMemorized: 1 },
    };

    expect(getLocalDateKey(new Date(2026, 0, 2, 23))).toBe("2026-01-02");
    expect(getPracticeStreak(activity, "2026-01-04")).toBe(1);
    expect(getWeeklyActivity(activity, new Date(2026, 0, 4))[6]).toMatchObject({
      date: "2026-01-04",
      newAyatMemorized: 1,
    });
  });

  it("unlocks milestones from saved progress and counts successful reviews by distinct ayah", () => {
    const stats = { memorizedCount: 10, completedSurahs: 1 };
    const activity = { "2026-01-01": { completedSessions: 1 } };
    const achievements = getAchievementDefinitions(stats, activity, ["1:1", "1:1"]);

    expect(achievements.find((item) => item.id === "first-ayah").unlocked).toBe(true);
    expect(achievements.find((item) => item.id === "ten-ayat").unlocked).toBe(true);
    expect(achievements.find((item) => item.id === "first-session").unlocked).toBe(true);
    expect(achievements.find((item) => item.id === "first-revision").unlocked).toBe(true);
    expect(achievements.find((item) => item.id === "twenty-five-revisions").unlocked).toBe(false);
  });
});
