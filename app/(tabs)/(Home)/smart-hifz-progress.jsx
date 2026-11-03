import {LocalizedText as Text, LocalizedTextInput as TextInput, LocalizedAlert as Alert} from "@/components/LocalizedText";
import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { MaterialIcons } from "@expo/vector-icons";
import { useGlobalContext } from "../../../context/GlobalProvider";
import { AudioColors } from "../../../constants/Colors";
import {
  CHAPTERS_CACHE_KEY,
  HIFZ_STORAGE_KEY,
  SMART_HIFZ_PROGRESS_ACTION_KEY,
  getAchievementDefinitions,
  getHifzStats,
  getWeeklyActivity,
} from "../../../constants/smartHifzProgress";
import { fetchChater } from "../../API/QuranApi";
import Goback from "../../../components/Goback";

const SmartHifzProgress = () => {
  const { languages, checked } = useGlobalContext();
  const chaptersCacheKey = checked === "fr" ? `${CHAPTERS_CACHE_KEY}.fr` : CHAPTERS_CACHE_KEY;
  const [chapters, setChapters] = useState([]);
  const [verseProgress, setVerseProgress] = useState({});
  const [activity, setActivity] = useState({});
  const [successfulVerseKeys, setSuccessfulVerseKeys] = useState([]);
  const [unlockedAchievements, setUnlockedAchievements] = useState({});
  const [notes, setNotes] = useState([]);
  const [noteSearch, setNoteSearch] = useState("");
  const [noteEditor, setNoteEditor] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const refreshProgress = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const [savedState, savedChapters] = await Promise.all([
        AsyncStorage.getItem(HIFZ_STORAGE_KEY),
        AsyncStorage.getItem(chaptersCacheKey),
      ]);
      const saved = savedState ? JSON.parse(savedState) : {};
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
        throw new Error("Saved Smart Hifz progress has an invalid format.");
      }

      setVerseProgress(saved.verseProgress && typeof saved.verseProgress === "object" ? saved.verseProgress : {});
      setActivity(saved.activity && typeof saved.activity === "object" ? saved.activity : {});
      setSuccessfulVerseKeys(Array.isArray(saved.successfulVerseKeys) ? saved.successfulVerseKeys : []);
      setUnlockedAchievements(saved.unlockedAchievements && typeof saved.unlockedAchievements === "object" ? saved.unlockedAchievements : {});
      setNotes(Array.isArray(saved.notes) ? saved.notes : []);

      let cachedChapters = [];
      if (savedChapters) {
        const parsed = JSON.parse(savedChapters);
        if (Array.isArray(parsed)) cachedChapters = parsed;
      }
      if (cachedChapters.length > 0) setChapters(cachedChapters);
      else {
        const response = await fetchChater(checked === "fr" ? "fr" : "ar");
        if (!Array.isArray(response?.chapters) || response.chapters.length === 0) {
          throw new Error(languages ? "تعذر تحميل السور." : "Surah data is unavailable.");
        }
        setChapters(response.chapters);
        await AsyncStorage.setItem(chaptersCacheKey, JSON.stringify(response.chapters));
      }
    } catch (error) {
      console.error("Could not load Smart Hifz progress details:", error);
      setLoadError(error instanceof Error ? error.message : (languages ? "تعذر تحميل التقدم." : "Could not load progress."));
    } finally {
      setIsLoading(false);
    }
  }, [checked, chaptersCacheKey, languages]);

  useFocusEffect(useCallback(() => {
    void refreshProgress();
  }, [refreshProgress]));

  const stats = useMemo(() => getHifzStats(verseProgress, chapters), [chapters, verseProgress]);
  const weeklyActivity = useMemo(() => getWeeklyActivity(activity), [activity]);
  const achievementDefinitions = useMemo(
    () => getAchievementDefinitions(stats, activity, successfulVerseKeys),
    [activity, stats, successfulVerseKeys]
  );
  const dueVerses = useMemo(() => Object.entries(verseProgress)
    .filter(([, progress]) => progress?.nextReviewAt && progress.nextReviewAt <= Date.now())
    .sort((first, second) => first[1].nextReviewAt - second[1].nextReviewAt), [verseProgress]);
  const filteredNotes = useMemo(() => notes.filter((note) => {
    const chapter = chapters.find((item) => Number(item.id) === Number(note.chapterId));
    const content = `${note.content} ${chapter?.name_simple || ""} ${chapter?.name_arabic || ""}`.toLowerCase();
    return content.includes(noteSearch.trim().toLowerCase());
  }), [chapters, noteSearch, notes]);

  const getChapterName = (chapter) => languages
    ? chapter?.name_arabic || chapter?.name_simple
    : chapter?.name_simple || chapter?.name_arabic;

  const getStatusLabel = (status) => ({
    difficult: languages ? "صعبة" : "Difficult",
    almost: languages ? "قريب من الحفظ" : "Almost memorized",
    memorized: languages ? "حفظتها" : "Memorized",
  }[status] || (languages ? "لم تقيّم" : "Not rated"));

  const openPractice = async (chapterId, verseNumber) => {
    try {
      await AsyncStorage.setItem(
        SMART_HIFZ_PROGRESS_ACTION_KEY,
        JSON.stringify({ chapterId: Number(chapterId), verseNumber: Number(verseNumber) || null })
      );
      router.back();
    } catch (error) {
      console.error("Could not open the selected Smart Hifz verse:", error);
      Alert.alert(
        languages ? "تعذر فتح المراجعة" : "Could not open practice",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    }
  };

  const updateNotes = async (nextNotes) => {
    const savedState = await AsyncStorage.getItem(HIFZ_STORAGE_KEY);
    const saved = savedState ? JSON.parse(savedState) : {};
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
      throw new Error("Saved Smart Hifz progress has an invalid format.");
    }
    await AsyncStorage.setItem(HIFZ_STORAGE_KEY, JSON.stringify({ ...saved, notes: nextNotes }));
    setNotes(nextNotes);
  };

  const saveNote = async () => {
    if (!noteEditor) return;
    const content = noteEditor.content.trim();
    const timestamp = new Date().toISOString();
    try {
      const nextNotes = content
        ? [
          ...notes.filter((note) => note.id !== noteEditor.id),
          {
            id: noteEditor.id,
            chapterId: noteEditor.chapterId,
            verseNumber: noteEditor.verseNumber,
            content,
            createdAt: notes.find((note) => note.id === noteEditor.id)?.createdAt || timestamp,
            updatedAt: timestamp,
          },
        ]
        : notes.filter((note) => note.id !== noteEditor.id);
      await updateNotes(nextNotes);
      setNoteEditor(null);
    } catch (error) {
      console.error("Could not save Smart Hifz note:", error);
      Alert.alert(
        languages ? "تعذر حفظ الملاحظة" : "Could not save note",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    }
  };

  const deleteNote = async () => {
    if (!noteEditor) return;
    try {
      await updateNotes(notes.filter((note) => note.id !== noteEditor.id));
      setNoteEditor(null);
    } catch (error) {
      console.error("Could not delete Smart Hifz note:", error);
      Alert.alert(
        languages ? "تعذر حذف الملاحظة" : "Could not delete note",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: AudioColors.background }} edges={["top"]}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 170, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center gap-3">
          <Goback inline />
          <View className="flex-1">
            <Text className="text-[22px] font-bold text-primary">{languages ? "التقدم والإنجازات" : "Hifz progress"}</Text>
            <Text className="mt-0.5 text-xs text-secondary">
              {languages ? "راجع إنجازاتك ونشاطك" : "Your achievements and practice history"}
            </Text>
          </View>
          <MaterialIcons name="insights" size={25} color={AudioColors.accent} />
        </View>

        {isLoading ? (
          <View className="min-h-32 items-center justify-center gap-3 rounded-[20px] bg-surface">
            <ActivityIndicator color={AudioColors.accent} />
            <Text className="text-sm text-secondary">{languages ? "جارٍ تحميل تقدمك..." : "Loading your progress..."}</Text>
          </View>
        ) : loadError ? (
          <View className="gap-3 rounded-[20px] bg-surface p-4">
            <Text className="text-sm text-secondary">{loadError}</Text>
            <Pressable onPress={() => void refreshProgress()} className="min-h-11 items-center justify-center rounded-xl bg-accent">
              <Text className="text-sm font-bold text-background">{languages ? "إعادة المحاولة" : "Retry"}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View className="rounded-[20px] border border-[rgba(255,255,255,0.08)] bg-surface p-4">
              <Text className="mb-3 text-sm font-semibold text-primary">{languages ? "النشاط الأسبوعي" : "This week"}</Text>
              <View className="flex-row items-end justify-between gap-2">
                {weeklyActivity.map((day) => {
                  const total = (Number(day.newAyatMemorized) || 0) + (Number(day.successfulRevisions) || 0) + (Number(day.completedSessions) || 0);
                  const height = Math.max(5, Math.min(38, total * 7));
                  return (
                    <View key={day.date} className="flex-1 items-center gap-1">
                      <View style={{ height, width: "100%", borderRadius: 6, backgroundColor: total ? AudioColors.accent : "rgba(255,255,255,0.1)" }} />
                      <Text className="text-[9px] text-secondary">{day.date.slice(8)}</Text>
                    </View>
                  );
                })}
              </View>
              <Text className="mt-3 text-xs text-secondary">
                {weeklyActivity.filter((day) => (day.newAyatMemorized || 0) + (day.successfulRevisions || 0) + (day.completedSessions || 0) > 0).length} {languages ? "أيام تدريب" : "days practiced"} · {weeklyActivity.reduce((sum, day) => sum + (Number(day.newAyatMemorized) || 0), 0)} {languages ? "آيات جديدة" : "new ayat"} · {weeklyActivity.reduce((sum, day) => sum + (Number(day.successfulRevisions) || 0), 0)} {languages ? "مراجعات ناجحة" : "successful reviews"}
              </Text>
            </View>

            <View className="rounded-[20px] border border-[rgba(255,255,255,0.08)] bg-surface p-4">
              <View className="mb-2 flex-row items-center justify-between">
                <Text className="text-sm font-semibold text-primary">{languages ? "إنجازاتك" : "Personal achievements"}</Text>
                <Text className="text-xs text-secondary">{Object.keys(unlockedAchievements).length}/{achievementDefinitions.length}</Text>
              </View>
              {achievementDefinitions.map((achievement) => {
                const unlockedAt = unlockedAchievements[achievement.id];
                return (
                  <View key={achievement.id} className="flex-row items-center gap-3 border-t border-[rgba(255,255,255,0.08)] py-3">
                    <MaterialIcons name={unlockedAt ? "workspace-premium" : "lock-outline"} size={22} color={unlockedAt ? AudioColors.accent : AudioColors.secondaryText} />
                    <View className="flex-1">
                      <Text className="text-sm font-semibold text-primary">{achievement.title}</Text>
                      <Text className="mt-0.5 text-xs text-secondary">{achievement.description}</Text>
                    </View>
                    {unlockedAt ? <Text className="text-[10px] text-accent">{new Date(unlockedAt).toLocaleDateString()}</Text> : null}
                  </View>
                );
              })}
            </View>

            <View className="rounded-[20px] border border-[rgba(255,255,255,0.08)] bg-surface p-4">
              <Text className="mb-2 text-sm font-semibold text-primary">{languages ? "تقدم السور" : "Surah progress"}</Text>
              {chapters.map((chapter) => {
                const total = Number(chapter.verses_count) || 0;
                const memorized = Array.from({ length: total }, (_, index) => verseProgress[`${chapter.id}:${index + 1}`]?.status === "memorized").filter(Boolean).length;
                const due = Object.entries(verseProgress).filter(([key, progress]) => key.startsWith(`${chapter.id}:`) && progress?.nextReviewAt <= Date.now()).length;
                const percent = total ? Math.round((memorized / total) * 100) : 0;
                return (
                  <Pressable key={chapter.id} accessibilityRole="button" onPress={() => void openPractice(chapter.id)} className="border-t border-[rgba(255,255,255,0.07)] py-2">
                    <View className="flex-row items-center justify-between">
                      <Text className="text-xs font-semibold text-primary">{getChapterName(chapter)}</Text>
                      <Text className="text-[10px] text-secondary">{memorized}/{total} · {percent}% · {due} due</Text>
                    </View>
                    <View className="mt-1.5 h-1 overflow-hidden rounded-full bg-[rgba(255,255,255,0.1)]"><View style={{ width: `${percent}%`, height: "100%", backgroundColor: AudioColors.accent }} /></View>
                  </Pressable>
                );
              })}
              <Text className="mt-2 text-[10px] text-secondary">{languages ? "بيانات حدود الأجزاء غير متاحة حاليًا." : "Juz' boundaries are not available from the current Quran data source."}</Text>
            </View>

            <View className="rounded-[20px] border border-[rgba(255,255,255,0.08)] bg-surface p-4">
              <View className="mb-2 flex-row items-center justify-between">
                <Text className="text-sm font-semibold text-primary">{languages ? "ملاحظاتك" : "Your notes"}</Text>
                <Text className="text-xs text-secondary">{notes.length}</Text>
              </View>
              <TextInput value={noteSearch} onChangeText={setNoteSearch} placeholder={languages ? "ابحث في الملاحظات" : "Search notes"} placeholderTextColor={AudioColors.secondaryText} className="mb-2 min-h-10 rounded-xl bg-background px-3 text-sm text-primary" />
              {filteredNotes.length === 0 ? <Text className="text-xs text-secondary">{languages ? "لا توجد ملاحظات بعد." : "No saved notes yet."}</Text> : filteredNotes.map((note) => {
                const chapter = chapters.find((item) => Number(item.id) === Number(note.chapterId));
                return (
                  <Pressable key={note.id} accessibilityRole="button" onPress={() => setNoteEditor({ ...note })} className="border-t border-[rgba(255,255,255,0.08)] py-3">
                    <Text className="text-xs font-semibold text-accent">{getChapterName(chapter)}{note.verseNumber ? ` · ${note.verseNumber}` : ` · ${languages ? "السورة" : "Surah"}`}</Text>
                    <Text numberOfLines={2} className="mt-1 text-sm text-primary">{note.content}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View className="rounded-[20px] border border-[rgba(255,255,255,0.08)] bg-surface p-4">
              <View className="mb-2 flex-row items-center justify-between">
                <Text className="text-sm font-semibold text-primary">{languages ? "مراجعة مستحقة" : "Due for revision"}</Text>
                <Text className="text-xs text-secondary">{dueVerses.length}</Text>
              </View>
              <Text className="mb-2 text-xs text-secondary">{languages ? "آيات صعبة" : "Difficult"}: {Object.values(verseProgress).filter((item) => item?.lastAssessment === "difficult").length} · {languages ? "مراجعات ناجحة" : "Successfully reviewed"}: {successfulVerseKeys.length}</Text>
              {dueVerses.length > 0 ? (
                <Pressable accessibilityRole="button" onPress={() => {
                  const [chapterId, verseNumber] = dueVerses[0][0].split(":").map(Number);
                  void openPractice(chapterId, verseNumber);
                }} className="mb-2 min-h-10 flex-row items-center justify-center gap-2 rounded-xl bg-elevated">
                  <MaterialIcons name="play-arrow" size={18} color={AudioColors.accent} />
                  <Text className="text-xs font-semibold text-primary">{languages ? "بدء المراجعة" : "Start revision"}</Text>
                </Pressable>
              ) : null}
              {dueVerses.length === 0 ? (
                <Text className="text-sm text-secondary">{languages ? "لا توجد آيات مستحقة الآن." : "No verses are due right now."}</Text>
              ) : dueVerses.map(([verseKey, progress]) => {
                const [chapterId, verseNumber] = verseKey.split(":").map(Number);
                const chapter = chapters.find((item) => Number(item.id) === chapterId);
                return (
                  <Pressable key={verseKey} accessibilityRole="button" onPress={() => void openPractice(chapterId, verseNumber)} className="min-h-11 flex-row items-center justify-between border-t border-[rgba(255,255,255,0.08)]">
                    <Text className="flex-1 text-sm text-primary">{getChapterName(chapter) || `Surah ${chapterId}`} · {verseNumber}</Text>
                    <Text className="text-xs text-secondary">{getStatusLabel(progress.lastAssessment || progress.status)}</Text>
                    <MaterialIcons name={languages ? "chevron-left" : "chevron-right"} size={19} color={AudioColors.secondaryText} />
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      <Modal visible={Boolean(noteEditor)} transparent animationType="fade" onRequestClose={() => setNoteEditor(null)}>
        <View style={{ flex: 1, justifyContent: "center", paddingHorizontal: 22, backgroundColor: "rgba(0,0,0,0.72)" }}>
          <View className="rounded-[22px] border border-theme-border bg-surface p-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-base font-bold text-primary">
                {noteEditor?.verseNumber
                  ? (languages ? "ملاحظة الآية" : `Note for ${noteEditor.chapterId}:${noteEditor.verseNumber}`)
                  : (languages ? "ملاحظة السورة" : "Surah note")}
              </Text>
              <Pressable accessibilityRole="button" onPress={() => setNoteEditor(null)} className="h-9 w-9 items-center justify-center rounded-full bg-[rgba(255,255,255,0.06)]">
                <MaterialIcons name="close" size={20} color={AudioColors.text} />
              </Pressable>
            </View>
            <TextInput
              value={noteEditor?.content || ""}
              onChangeText={(content) => setNoteEditor((current) => current ? { ...current, content } : current)}
              multiline
              textAlignVertical="top"
              placeholder={languages ? "اكتب ملاحظة خاصة" : "Write a private note"}
              placeholderTextColor={AudioColors.secondaryText}
              style={{ minHeight: 130, padding: 12, borderRadius: 14, backgroundColor: AudioColors.background, color: AudioColors.text, textAlign: languages ? "right" : "left", writingDirection: languages ? "rtl" : "ltr" }}
            />
            <View className="mt-3 flex-row gap-2">
              <Pressable accessibilityRole="button" onPress={() => void deleteNote()} className="min-h-11 flex-1 items-center justify-center rounded-xl bg-[rgba(255,255,255,0.08)]">
                <Text className="text-sm font-semibold text-primary">{languages ? "حذف" : "Delete"}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => void saveNote()} className="min-h-11 flex-1 items-center justify-center rounded-xl bg-accent">
                <Text className="text-sm font-bold text-background">{languages ? "حفظ" : "Save note"}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default SmartHifzProgress;
