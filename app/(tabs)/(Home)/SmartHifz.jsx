import {LocalizedText as Text, LocalizedTextInput as TextInput, LocalizedAlert as Alert} from "@/components/LocalizedText";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, AccessibilityInfo, FlatList, Modal, Pressable, ScrollView, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { MaterialIcons } from "@expo/vector-icons";
import TrackPlayer, { RepeatMode } from "react-native-track-player";
import { router, useFocusEffect } from "expo-router";
import { useGlobalContext } from "../../../context/GlobalProvider";
import { AudioColors } from "../../../constants/Colors";
import { NewData } from "../../../constants/NewData";
import {
  CHAPTERS_CACHE_KEY,
  HIFZ_STORAGE_KEY,
  SMART_HIFZ_PROGRESS_ACTION_KEY,
  getAchievementDefinitions,
  getHifzStats,
  getLocalDateKey,
} from "../../../constants/smartHifzProgress";
import Goback from "../../../components/Goback";
import {
  fetchChapterReciter,
  fetchChater,
  fetchSuwar,
  fetchVersesByChapter,
} from "../../API/QuranApi";

const VERSE_CACHE_KEY = "smartHifz.verses.v1";
const VERSES_PER_PAGE = 50;
const DEFAULT_RANGE_SIZE = 5;
const REVIEW_DAYS = { difficult: 1, almost: 3, memorized: 7 };
const LOCAL_RECITERS = NewData.recitations.filter(
  (reciter) => reciter?.id && Array.isArray(reciter.audio_files) && reciter.audio_files.length > 0
);

const uniqueById = (items) => {
  const result = new Map();
  items.forEach((item) => {
    if (item?.id && item.status !== "inactive" && !result.has(Number(item.id))) {
      result.set(Number(item.id), { ...item, id: Number(item.id) });
    }
  });
  return [...result.values()];
};

const SmartHifz = () => {
  const { languages, checked, idReader, playTrack, repeatTrack } = useGlobalContext();
  const chaptersCacheKey = checked === "fr" ? `${CHAPTERS_CACHE_KEY}.fr` : CHAPTERS_CACHE_KEY;
  const requestIdRef = useRef(0);
  const [chapters, setChapters] = useState([]);
  const [reciters, setReciters] = useState(LOCAL_RECITERS);
  const [selectedSurahId, setSelectedSurahId] = useState(1);
  const [selectedReciterId, setSelectedReciterId] = useState(null);
  const [startVerse, setStartVerse] = useState("1");
  const [endVerse, setEndVerse] = useState(String(DEFAULT_RANGE_SIZE));
  const verseRangeRef = useRef({ startVerse, endVerse });
  verseRangeRef.current = { startVerse, endVerse };
  const [memorizationMode, setMemorizationMode] = useState(true);
  const [repeatVerse, setRepeatVerse] = useState(false);
  const [verseProgress, setVerseProgress] = useState({});
  const [notes, setNotes] = useState([]);
  const [activity, setActivity] = useState({});
  const [successfulVerseKeys, setSuccessfulVerseKeys] = useState([]);
  const [unlockedAchievements, setUnlockedAchievements] = useState({});
  const [dailyGoal, setDailyGoal] = useState({ newAyat: 3, revisions: 5, sessions: 1 });
  const [noteEditor, setNoteEditor] = useState(null);
  const [celebration, setCelebration] = useState(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const celebrationTimeoutRef = useRef(null);
  const [verses, setVerses] = useState([]);
  const [revealedVerses, setRevealedVerses] = useState({});
  const [activeVerseKey, setActiveVerseKey] = useState(null);
  const [selectionType, setSelectionType] = useState(null);
  const [chapterSearchQuery, setChapterSearchQuery] = useState("");
  const [isHydrated, setIsHydrated] = useState(false);
  const [isLoadingChapters, setIsLoadingChapters] = useState(true);
  const [isLoadingVerses, setIsLoadingVerses] = useState(false);
  const [chapterError, setChapterError] = useState("");
  const [verseError, setVerseError] = useState("");

  const selectedSurah = chapters.find((chapter) => Number(chapter.id) === Number(selectedSurahId));
  const selectedReciter = reciters.find((reciter) => Number(reciter.id) === Number(selectedReciterId));
  const filteredChapters = useMemo(() => {
    const query = chapterSearchQuery.trim().toLocaleLowerCase();
    if (!query) return chapters;
    return chapters.filter((chapter) => [
      chapter.id,
      chapter.name_simple,
      chapter.name_arabic,
      chapter.translated_name?.name,
    ].some((value) => String(value || "").toLocaleLowerCase().includes(query)));
  }, [chapterSearchQuery, chapters]);

  useEffect(() => {
    let active = true;
    const hydrateAndLoad = async () => {
      let cachedChapters = [];
      try {
        const [savedState, savedChapters] = await Promise.all([
          AsyncStorage.getItem(HIFZ_STORAGE_KEY),
          AsyncStorage.getItem(chaptersCacheKey),
        ]);
        if (!active) return;
        if (savedState) {
          const saved = JSON.parse(savedState);
          setSelectedSurahId(Number(saved.selectedSurahId) || 1);
          setStartVerse(String(saved.startVerse || 1));
          setEndVerse(String(saved.endVerse || DEFAULT_RANGE_SIZE));
          setSelectedReciterId(Number(saved.selectedReciterId) || Number(idReader) || null);
          setMemorizationMode(saved.memorizationMode !== false);
          setRepeatVerse(Boolean(saved.repeatVerse));
          setVerseProgress(saved.verseProgress && typeof saved.verseProgress === "object" ? saved.verseProgress : {});
          setNotes(Array.isArray(saved.notes) ? saved.notes : []);
          setActivity(saved.activity && typeof saved.activity === "object" ? saved.activity : {});
          setSuccessfulVerseKeys(Array.isArray(saved.successfulVerseKeys) ? saved.successfulVerseKeys : []);
          setUnlockedAchievements(saved.unlockedAchievements && typeof saved.unlockedAchievements === "object" ? saved.unlockedAchievements : {});
          setDailyGoal({ newAyat: 3, revisions: 5, sessions: 1, ...(saved.dailyGoal || {}) });
        } else if (idReader) {
          setSelectedReciterId(Number(idReader));
        }
        if (savedChapters) {
          const parsed = JSON.parse(savedChapters);
          if (Array.isArray(parsed)) {
            cachedChapters = parsed;
            setChapters(parsed);
            setSelectedSurahId((current) => parsed.some((chapter) => Number(chapter.id) === Number(current))
              ? Number(current)
              : Number(parsed[0]?.id) || 1);
          }
        }
      } catch (error) {
        console.warn("Could not restore Smart Hifz progress:", error);
      } finally {
        if (active) {
          setIsHydrated(true);
          setIsLoadingChapters(cachedChapters.length === 0);
        }
      }

      const chapterTask = fetchChater(checked === "fr" ? "fr" : "ar")
        .then(async (response) => {
          if (!active) return;
          if (!Array.isArray(response?.chapters) || response.chapters.length === 0) {
            if (cachedChapters.length === 0) {
              setChapterError(languages ? "تعذر تحميل السور. تحقق من اتصالك وحاول مرة أخرى." : "Surahs are unavailable. Check your connection and retry.");
            }
            return;
          }
          setChapters(response.chapters);
          setSelectedSurahId((current) => response.chapters.some((chapter) => Number(chapter.id) === Number(current))
            ? Number(current)
            : Number(response.chapters[0]?.id) || 1);
          setChapterError("");
          await AsyncStorage.setItem(chaptersCacheKey, JSON.stringify(response.chapters));
        })
        .catch((error) => {
          console.warn("Could not load Smart Hifz Surahs:", error);
          if (active && cachedChapters.length === 0) {
            setChapterError(languages ? "تعذر تحميل السور. تحقق من اتصالك وحاول مرة أخرى." : "Surahs are unavailable. Check your connection and retry.");
          }
        })
        .finally(() => {
          if (active) setIsLoadingChapters(false);
        });

      const reciterTask = fetchSuwar()
        .then((response) => {
          if (!active) return;
          const nextReciters = uniqueById([...(response?.recitations || []), ...LOCAL_RECITERS]);
          if (nextReciters.length > 0) {
            setReciters(nextReciters);
            setSelectedReciterId((current) => nextReciters.some((reciter) => reciter.id === Number(current))
              ? Number(current)
              : nextReciters.find((reciter) => reciter.id === Number(idReader))?.id || nextReciters[0].id);
          }
        })
        .catch((error) => console.warn("Could not load Smart Hifz reciters:", error));

      await Promise.allSettled([chapterTask, reciterTask]);
    };

    void hydrateAndLoad();
    return () => {
      active = false;
      requestIdRef.current += 1;
    };
  }, [checked, chaptersCacheKey, idReader, languages]);

  useEffect(() => {
    if (!isHydrated) return;
    const saved = {
      selectedSurahId,
      startVerse: Number(startVerse) || 1,
      endVerse: Number(endVerse) || 1,
      selectedReciterId,
      memorizationMode,
      repeatVerse,
      verseProgress,
      notes,
      activity,
      successfulVerseKeys,
      unlockedAchievements,
      dailyGoal,
    };
    AsyncStorage.setItem(HIFZ_STORAGE_KEY, JSON.stringify(saved)).catch((error) => {
      console.warn("Could not save Smart Hifz progress:", error);
    });
  }, [
    endVerse,
    isHydrated,
    memorizationMode,
    repeatVerse,
    selectedReciterId,
    selectedSurahId,
    startVerse,
    verseProgress,
    notes,
    activity,
    successfulVerseKeys,
    unlockedAchievements,
    dailyGoal,
  ]);

  useEffect(() => () => {
    if (celebrationTimeoutRef.current) clearTimeout(celebrationTimeoutRef.current);
  }, []);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const loadVerseRange = useCallback(async (chapterId, fromVerse, toVerse, reciterId) => {
    const chapter = chapters.find((item) => Number(item.id) === Number(chapterId));
    const verseCount = Number(chapter?.verses_count);
    const from = Number(fromVerse);
    const to = Number(toVerse);
    if (!chapter || !Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from || to > verseCount) {
      setVerseError(languages ? "أدخل نطاق آيات صالحًا لهذه السورة." : "Enter a valid verse range for this Surah.");
      return;
    }

    const requestId = ++requestIdRef.current;
    setIsLoadingVerses(true);
    setVerseError("");
    setRevealedVerses({});
    const cacheKey = `${VERSE_CACHE_KEY}.${chapterId}.${reciterId || "text"}`;

    let cachedRange = [];
    try {
      const cachedValue = await AsyncStorage.getItem(cacheKey);
      const cachedVerses = cachedValue ? JSON.parse(cachedValue) : [];
      cachedRange = Array.isArray(cachedVerses)
        ? cachedVerses.filter((verse) => verse.verse_number >= from && verse.verse_number <= to)
        : [];
      if (cachedRange.length === to - from + 1 && requestId === requestIdRef.current) {
        setVerses(cachedRange);
      }

      const firstPage = Math.floor((from - 1) / VERSES_PER_PAGE) + 1;
      const lastPage = Math.floor((to - 1) / VERSES_PER_PAGE) + 1;
      const pageResponses = await Promise.all(Array.from(
        { length: lastPage - firstPage + 1 },
        (_, index) => fetchVersesByChapter(chapterId, {
          page: firstPage + index,
          per_page: VERSES_PER_PAGE,
          translations: 57,
          ...(reciterId ? { audio: reciterId } : {}),
        })
      ));
      if (requestId !== requestIdRef.current) return;

      const freshVerses = pageResponses.flatMap((response) => response?.verses || [])
        .filter((verse) => verse.verse_number >= from && verse.verse_number <= to)
        .sort((first, second) => first.verse_number - second.verse_number);
      const merged = new Map((Array.isArray(cachedVerses) ? cachedVerses : []).map((verse) => [verse.verse_key, verse]));
      freshVerses.forEach((verse) => merged.set(verse.verse_key, verse));
      const mergedRange = [...merged.values()]
        .filter((verse) => verse.verse_number >= from && verse.verse_number <= to)
        .sort((first, second) => first.verse_number - second.verse_number);
      if (mergedRange.length === 0) {
        throw new Error(languages ? "لم يتم العثور على الآيات. حاول الاتصال بالإنترنت ثم أعد المحاولة." : "No verses were returned. Connect to the internet and retry.");
      }

      setVerses(mergedRange);
      setVerseError(mergedRange.length < to - from + 1
        ? (languages ? "بعض الآيات غير متاحة. حاول تحديث النطاق." : "Some verses are unavailable. Try reloading this range.")
        : "");
      await AsyncStorage.setItem(cacheKey, JSON.stringify([...merged.values()]));
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      console.warn("Could not load Smart Hifz verses:", error);
      if (cachedRange.length === 0) {
        setVerseError(error instanceof Error
          ? error.message
          : (languages ? "تعذر تحميل الآيات." : "Could not load verses."));
        setVerses([]);
      } else {
        setVerses(cachedRange);
        setVerseError(languages ? "تعرض الآيات المحفوظة دون اتصال." : "Showing saved verses offline.");
      }
    } finally {
      if (requestId === requestIdRef.current) setIsLoadingVerses(false);
    }
  }, [chapters, languages]);

  useEffect(() => {
    if (!isHydrated || chapters.length === 0 || !selectedSurahId) return;
    void loadVerseRange(
      selectedSurahId,
      Number(verseRangeRef.current.startVerse),
      Number(verseRangeRef.current.endVerse),
      selectedReciterId
    );
  }, [chapters.length, isHydrated, loadVerseRange, selectedReciterId, selectedSurahId]);

  useEffect(() => {
    if (!activeVerseKey) return undefined;
    void TrackPlayer.setRepeatMode(repeatVerse || repeatTrack ? RepeatMode.Track : RepeatMode.Off)
      .catch((error) => console.warn("Could not update verse repeat mode:", error));
    return () => {
      void TrackPlayer.setRepeatMode(repeatTrack ? RepeatMode.Track : RepeatMode.Off)
        .catch((error) => console.warn("Could not restore playback repeat mode:", error));
    };
  }, [activeVerseKey, repeatTrack, repeatVerse]);

  const dueVerses = useMemo(() => Object.entries(verseProgress)
    .filter(([, progress]) => progress?.nextReviewAt && progress.nextReviewAt <= Date.now())
    .sort((first, second) => first[1].nextReviewAt - second[1].nextReviewAt), [verseProgress]);
  const stats = useMemo(() => getHifzStats(verseProgress, chapters), [chapters, verseProgress]);
  const todayKey = getLocalDateKey();
  const todayActivity = activity[todayKey] || {};
  useFocusEffect(useCallback(() => {
    if (!isHydrated || chapters.length === 0) return undefined;
    let active = true;
    const restoreProgressAction = async () => {
      try {
        const actionValue = await AsyncStorage.getItem(SMART_HIFZ_PROGRESS_ACTION_KEY);
        if (!actionValue || !active) return;
        await AsyncStorage.removeItem(SMART_HIFZ_PROGRESS_ACTION_KEY);
        const action = JSON.parse(actionValue);
        const chapterId = Number(action.chapterId);
        const chapter = chapters.find((item) => Number(item.id) === chapterId);
        if (!chapter) return;

        const verseNumber = Number(action.verseNumber);
        const verse = Number.isInteger(verseNumber) && verseNumber > 0 ? verseNumber : null;
        const endVerse = verse || Math.min(DEFAULT_RANGE_SIZE, Number(chapter.verses_count) || DEFAULT_RANGE_SIZE);
        setSelectedSurahId(chapterId);
        setStartVerse(String(verse || 1));
        setEndVerse(String(endVerse));
        if (chapterId === Number(selectedSurahId)) {
          void loadVerseRange(chapterId, verse || 1, endVerse, selectedReciterId);
        }
      } catch (error) {
        console.warn("Could not open the selected Smart Hifz review:", error);
      }
    };

    void restoreProgressAction();
    return () => {
      active = false;
    };
  }, [chapters, isHydrated, loadVerseRange, selectedReciterId, selectedSurahId]));

  useFocusEffect(useCallback(() => {
    let active = true;
    const refreshNotes = async () => {
      try {
        const savedState = await AsyncStorage.getItem(HIFZ_STORAGE_KEY);
        if (!active || !savedState) return;
        const saved = JSON.parse(savedState);
        if (Array.isArray(saved.notes)) setNotes(saved.notes);
      } catch (error) {
        console.warn("Could not refresh Smart Hifz notes:", error);
      }
    };

    void refreshNotes();
    return () => {
      active = false;
    };
  }, []));

  const showCelebration = (title, message) => {
    setCelebration({ title, message });
    if (celebrationTimeoutRef.current) clearTimeout(celebrationTimeoutRef.current);
    celebrationTimeoutRef.current = setTimeout(() => setCelebration(null), 4500);
  };

  const unlockAchievements = (nextProgress, nextActivity, nextSuccesses) => {
    const nextStats = getHifzStats(nextProgress, chapters);
    const unlocked = getAchievementDefinitions(nextStats, nextActivity, nextSuccesses);
    const newAchievements = unlocked.filter((item) => item.unlocked && !unlockedAchievements[item.id]);
    if (newAchievements.length === 0) return null;
    const now = new Date().toISOString();
    const updated = { ...unlockedAchievements };
    newAchievements.forEach((item) => { updated[item.id] = now; });
    setUnlockedAchievements(updated);
    showCelebration(newAchievements[0].title, "A meaningful step in your memorization journey.");
    return newAchievements[0];
  };

  const addActivity = (field, verseKey) => {
    const current = activity[todayKey] || {};
    const next = { ...activity };
    const nextDay = { ...current };
    if (field === "completedSessions") {
      nextDay.completedSessions = (Number(nextDay.completedSessions) || 0) + 1;
    } else {
      const keysField = field === "newAyatMemorized" ? "memorizedVerseKeys" : "revisionVerseKeys";
      const keys = Array.isArray(nextDay[keysField]) ? nextDay[keysField] : [];
      if (!keys.includes(verseKey)) {
        nextDay[keysField] = [...keys, verseKey];
        nextDay[field] = (Number(nextDay[field]) || 0) + 1;
      }
    }
    next[todayKey] = nextDay;
    setActivity(next);
    return next;
  };

  const selectSurah = (chapter) => {
    const nextEnd = Math.min(DEFAULT_RANGE_SIZE, Number(chapter.verses_count) || DEFAULT_RANGE_SIZE);
    setSelectedSurahId(Number(chapter.id));
    setStartVerse("1");
    setEndVerse(String(nextEnd));
    setSelectionType(null);
    setChapterSearchQuery("");
    if (Number(chapter.id) === Number(selectedSurahId)) {
      void loadVerseRange(Number(chapter.id), 1, nextEnd, selectedReciterId);
    }
  };

  const markVerse = (verse, assessment) => {
    const now = new Date();
    const nextReview = new Date(now);
    nextReview.setDate(nextReview.getDate() + REVIEW_DAYS[assessment]);
    const previous = verseProgress[verse.verse_key] || {};
    const isFirstMemorization = assessment === "memorized" && previous.status !== "memorized";
    const nextProgress = {
      ...verseProgress,
      [verse.verse_key]: {
        ...previous,
        status: assessment === "memorized" || previous.status === "memorized" ? "memorized" : "learning",
        lastAssessment: assessment,
        lastPracticedAt: now.toISOString(),
        firstMemorizedAt: isFirstMemorization ? now.toISOString() : previous.firstMemorizedAt,
        successfulReviews: (Number(previous.successfulReviews) || 0) + (assessment === "memorized" && previous.status === "memorized" ? 1 : 0),
        nextReviewAt: nextReview.getTime(),
      },
    };
    setVerseProgress(nextProgress);

    let nextActivity = activity;
    if (isFirstMemorization && !previous.firstMemorizedAt) {
      nextActivity = addActivity("newAyatMemorized", verse.verse_key);
    }

    let nextSuccesses = successfulVerseKeys;
    if (assessment === "memorized" && previous.status === "memorized") {
      nextSuccesses = successfulVerseKeys.includes(verse.verse_key)
        ? successfulVerseKeys
        : [...successfulVerseKeys, verse.verse_key];
      setSuccessfulVerseKeys(nextSuccesses);
      nextActivity = addActivity("successfulRevisions", verse.verse_key);
    }

    const earnedAchievement = unlockAchievements(nextProgress, nextActivity, nextSuccesses);
    if (isFirstMemorization) {
      const count = verses.length ? verses.filter((item) => nextProgress[item.verse_key]?.status === "memorized").length : 0;
      const chapter = chapters.find((item) => Number(item.id) === Number(selectedSurahId));
      const complete = chapter && Array.from({ length: Number(chapter.verses_count) }, (_, index) => `${chapter.id}:${index + 1}`)
        .every((key) => nextProgress[key]?.status === "memorized");
      if (complete) showCelebration(`${getChapterName(chapter)} completed`, "Keep revising what you have learned.");
      else if (earnedAchievement) showCelebration(earnedAchievement.title, "A meaningful step in your memorization journey.");
      else showCelebration("Ayah memorized", `${count} ayat in this session are memorized.`);
    }
    if (assessment === "memorized" && Number(dailyGoal.newAyat) > 0
      && (Number(activity[todayKey]?.newAyatMemorized) || 0) < Number(dailyGoal.newAyat)
      && (Number(nextActivity[todayKey]?.newAyatMemorized) || 0) >= Number(dailyGoal.newAyat)) {
      showCelebration("Today's goal completed", "Your daily memorization goal is complete. You can continue with revision when ready.");
    }
  };

  const completeSession = () => {
    const previousSessions = Number(activity[todayKey]?.completedSessions) || 0;
    const next = { ...activity, [todayKey]: { ...(activity[todayKey] || {}), completedSessions: (Number(activity[todayKey]?.completedSessions) || 0) + 1 } };
    setActivity(next);
    unlockAchievements(verseProgress, next, successfulVerseKeys);
    if (Number(dailyGoal.sessions) > 0 && previousSessions < Number(dailyGoal.sessions) && next[todayKey].completedSessions >= Number(dailyGoal.sessions)) {
      showCelebration("Today's goal completed", "Your daily practice goal is complete. You can continue with revision when ready.");
    } else {
      showCelebration("Session completed", "Your practice has been saved.");
    }
  };

  const openNoteEditor = (chapterId, verseNumber) => {
    const id = verseNumber ? `${chapterId}:${verseNumber}` : `${chapterId}:surah`;
    const existing = notes.find((note) => note.id === id);
    setNoteEditor({ id, chapterId, verseNumber, content: existing?.content || "" });
  };

  const saveNote = () => {
    if (!noteEditor) return;
    const content = noteEditor.content.trim();
    const timestamp = new Date().toISOString();
    if (!content) {
      setNotes((current) => current.filter((note) => note.id !== noteEditor.id));
    } else {
      setNotes((current) => {
        const existing = current.find((note) => note.id === noteEditor.id);
        const next = {
          id: noteEditor.id,
          chapterId: noteEditor.chapterId,
          verseNumber: noteEditor.verseNumber,
          content,
          createdAt: existing?.createdAt || timestamp,
          updatedAt: timestamp,
        };
        return [...current.filter((note) => note.id !== next.id), next];
      });
    }
    setNoteEditor(null);
  };

  const playChapter = async () => {
    if (!selectedSurah || !selectedReciter) {
      Alert.alert(languages ? "القارئ غير متاح" : "Reciter unavailable", languages ? "اختر قارئًا متاحًا أولًا." : "Choose an available reciter first.");
      return;
    }
    try {
      const localAudio = selectedReciter.audio_files?.find(
        (audio) => Number(audio.chapter_id) === Number(selectedSurah.id)
      )?.audio_url;
      const response = localAudio
        ? null
        : await fetchChapterReciter(selectedReciter.id, selectedSurah.id);
      const audioUrl = localAudio || response?.audio_file?.audio_url;
      if (!audioUrl) throw new Error("Audio is unavailable for this reciter and Surah.");
      setActiveVerseKey(null);
      await playTrack({
        id: selectedReciter.id,
        url: audioUrl,
        chapter: selectedSurah.name_simple,
        titleAR: selectedSurah.name_arabic,
        artist: selectedReciter.reciter_name,
        artistAR: selectedReciter.translated_name?.name || selectedReciter.reciter_name,
      }, Number(selectedSurah.id));
    } catch (error) {
      console.warn("Could not play the Smart Hifz Surah:", error);
      Alert.alert(languages ? "الصوت غير متاح" : "Audio unavailable", languages ? "تعذر العثور على تسجيل لهذه السورة." : "No audio recording is available for this Surah.");
    }
  };

  const playVerse = async (verse) => {
    const audioUrl = verse.audio?.url;
    if (!audioUrl || !selectedReciter) {
      Alert.alert(languages ? "صوت الآية غير متاح" : "Verse audio unavailable", languages ? "يمكنك قراءة الآية، لكن لا يتوفر صوت منفصل لها." : "You can read this verse, but separate verse audio is unavailable.");
      return;
    }
    setActiveVerseKey(verse.verse_key);
    await playTrack({
      id: selectedReciter.id,
      url: audioUrl,
      chapter: `${selectedSurah?.name_simple} ${verse.verse_number}`,
      titleAR: `${selectedSurah?.name_arabic} ${verse.verse_number}`,
      artist: selectedReciter.reciter_name,
      artistAR: selectedReciter.translated_name?.name || selectedReciter.reciter_name,
    }, Number(selectedSurahId));
    await TrackPlayer.setRepeatMode(repeatVerse || repeatTrack ? RepeatMode.Track : RepeatMode.Off);
  };

  const getChapterName = (chapter) => languages
    ? chapter?.name_arabic || chapter?.name_simple
    : chapter?.name_simple || chapter?.name_arabic;
  const getStatusLabel = (status) => ({
    difficult: languages ? "صعبة" : "Difficult",
    almost: languages ? "قريب من الحفظ" : "Almost memorized",
    memorized: languages ? "حفظتها" : "Memorized",
  }[status] || (languages ? "لم تقيّم" : "Not rated"));
  const closeSelectionModal = () => {
    setSelectionType(null);
    setChapterSearchQuery("");
  };

  const renderSelectionItem = ({ item }) => {
    const isSurah = selectionType === "surah";
    const label = isSurah
      ? `${String(item.id).padStart(3, "0")}  ${getChapterName(item)}`
      : item.reciter_name;
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          if (isSurah) selectSurah(item);
          else {
            setSelectedReciterId(Number(item.id));
            closeSelectionModal();
          }
        }}
        className="min-h-12 flex-row items-center justify-between border-b border-[rgba(255,255,255,0.08)] px-4"
      >
        <Text className="flex-1 text-sm text-primary">{label}</Text>
        {Number(item.id) === Number(isSurah ? selectedSurahId : selectedReciterId) && (
          <MaterialIcons name="check" size={20} color={AudioColors.accent} />
        )}
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: AudioColors.background }} edges={["top"]}>
      <StatusBar style="light" />
      <Goback  />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 170, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row justify-between items-center gap-3">
          <View className=' w-10 h-10'  />
          <View className="">
            <Text className="text-[22px] font-bold text-primary">{languages ? "حفظ القرآن" : "Smart Hifz"}</Text>
            <Text className="mt-0.5 text-xs text-secondary">
              {languages ? "احفظ الآيات وراجعها" : "Memorize and revise Quran verses."}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={languages ? "عرض التقدم والإنجازات" : "View progress and achievements"}
            onPress={() => router.push("/(tabs)/(Home)/smart-hifz-progress")}
            className="h-10 w-10 items-center justify-center rounded-full bg-[rgba(255,255,255,0.08)]"
          >
            <MaterialIcons name="insights" size={25} color={AudioColors.accent} />
            
          </Pressable>
          
         
        </View>

        <View className="rounded-[22px] border border-theme-border bg-surface p-4">
          <Text className="mb-3 text-sm font-bold text-primary">{languages ? "رحلتك في الحفظ" : "Your memorization journey"}</Text>
          <View className="flex-row flex-wrap gap-2">
            {[
              [String(stats.memorizedCount), languages ? "آياتٌ حُفِظَت" : "Ayat memorized", "menu-book"],
              [String(stats.completedSurahs), languages ? "السور المُنجَزة" : "Surahs completed", "check-circle"],
              [String(stats.learningCount), languages ? "الآيات المُتعلَّمة" : "Being learned", "school"],
              [String(stats.dueCount), languages ? "المراجعات المستحقة" : "Due for review", "event-repeat"],
            ].map(([value, label, icon]) => (
              <View key={label} className="min-h-[74px] flex-1 basis-[45%] rounded-2xl bg-background p-3">
                <View className="flex-row items-center justify-between">
                  <Text className="text-xl font-bold text-accent">{value}</Text>
                  <MaterialIcons name={icon} size={18} color={AudioColors.accent} />
                </View>
                <Text className="mt-1 text-[11px] text-secondary">{label}</Text>
              </View>
            ))}
          </View>
          <View className="mt-3 rounded-xl bg-background p-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-semibold text-primary">{languages ? "هدف اليوم" : "Today's goal"}</Text>
              <View className="flex-row items-center gap-2">
                <Pressable accessibilityRole="button" accessibilityLabel="Decrease daily goal" onPress={() => setDailyGoal((goal) => ({ ...goal, newAyat: Math.max(0, Number(goal.newAyat) - 1) }))} className="h-8 w-8 items-center justify-center rounded-full bg-[rgba(255,255,255,0.08)]"><MaterialIcons name="remove" size={16} color="white" /></Pressable>
                <Text className="text-sm font-bold text-primary">{todayActivity.newAyatMemorized || 0}/{dailyGoal.newAyat}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Increase daily goal" onPress={() => setDailyGoal((goal) => ({ ...goal, newAyat: Number(goal.newAyat) + 1 }))} className="h-8 w-8 items-center justify-center rounded-full bg-[rgba(255,255,255,0.08)]"><MaterialIcons name="add" size={16} color="white" /></Pressable>
              </View>
            </View>
            <View className="mt-2 h-1.5 overflow-hidden rounded-full bg-[rgba(255,255,255,0.1)]">
              <View style={{ width: `${dailyGoal.newAyat === 0 ? 100 : Math.min(100, (Number(todayActivity.newAyatMemorized || 0) / Number(dailyGoal.newAyat)) * 100)}%`, height: "100%", backgroundColor: AudioColors.accent }} />
            </View>
            <View className="mt-2 flex-row items-center justify-between">
              <Text className="text-[11px] text-secondary">{languages ? `مراجعات ناجحة: ${todayActivity.successfulRevisions || 0}/${dailyGoal.revisions}` : `Successful revisions: ${todayActivity.successfulRevisions || 0}/${dailyGoal.revisions}`}</Text>
              <View className="flex-row gap-1">
                <Pressable accessibilityRole="button" accessibilityLabel="Decrease revision goal" onPress={() => setDailyGoal((goal) => ({ ...goal, revisions: Math.max(0, Number(goal.revisions) - 1) }))} className="h-7 w-7 items-center justify-center rounded-full bg-[rgba(255,255,255,0.08)]"><MaterialIcons name="remove" size={14} color="white" /></Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Increase revision goal" onPress={() => setDailyGoal((goal) => ({ ...goal, revisions: Number(goal.revisions) + 1 }))} className="h-7 w-7 items-center justify-center rounded-full bg-[rgba(255,255,255,0.08)]"><MaterialIcons name="add" size={14} color="white" /></Pressable>
              </View>
            </View>
            <View className="mt-1.5 h-1 overflow-hidden rounded-full bg-[rgba(255,255,255,0.1)]"><View style={{ width: `${dailyGoal.revisions === 0 ? 100 : Math.min(100, (Number(todayActivity.successfulRevisions || 0) / Number(dailyGoal.revisions)) * 100)}%`, height: "100%", backgroundColor: AudioColors.accent }} /></View>
            <View className="mt-2 flex-row items-center justify-between">
              <Text className="text-[11px] text-secondary">{languages ? `جلسات اليوم: ${todayActivity.completedSessions || 0}/${dailyGoal.sessions}` : `Sessions today: ${todayActivity.completedSessions || 0}/${dailyGoal.sessions}`}</Text>
              <View className="flex-row gap-1">
                <Pressable accessibilityRole="button" accessibilityLabel="Decrease session goal" onPress={() => setDailyGoal((goal) => ({ ...goal, sessions: Math.max(0, Number(goal.sessions) - 1) }))} className="h-7 w-7 items-center justify-center rounded-full bg-[rgba(255,255,255,0.08)]"><MaterialIcons name="remove" size={14} color="white" /></Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Increase session goal" onPress={() => setDailyGoal((goal) => ({ ...goal, sessions: Number(goal.sessions) + 1 }))} className="h-7 w-7 items-center justify-center rounded-full bg-[rgba(255,255,255,0.08)]"><MaterialIcons name="add" size={14} color="white" /></Pressable>
              </View>
            </View>
          </View>
          <Text className="mt-2 text-[11px] text-secondary">
            {Object.keys(activity).length ? Object.values(activity).reduce((total, day) => total + (Number(day.completedSessions) || 0), 0) : 0} {languages ? "جلسات مكتملة" : "completed sessions"} · {Object.keys(unlockedAchievements).length} {languages ? "إنجازات" : "achievements"}
          </Text>
        </View>

        <View className="rounded-[22px] border border-theme-border bg-surface p-4">
          <Text className="mb-3 text-sm font-bold text-primary">{languages ? "جلسة الحفظ" : "Practice setup"}</Text>
          {isLoadingChapters && chapters.length === 0 ? (
            <View className="min-h-20 flex-row items-center justify-center gap-3">
              <ActivityIndicator color={AudioColors.accent} />
              <Text className="text-sm text-secondary">{languages ? "تحميل السور..." : "Loading Surahs…"}</Text>
            </View>
          ) : chapters.length === 0 ? (
            <View className="gap-3">
              <Text className="text-sm leading-5 text-secondary">
                {chapterError || (languages ? "لا توجد بيانات للسور حاليًا." : "Surah data is not available right now.")}
              </Text>
              <Pressable onPress={() => {
                setChapterError("");
                setIsLoadingChapters(true);
                Promise.all([fetchChater(checked === "fr" ? "fr" : "ar"), fetchSuwar()]).then(([chapterResponse, reciterResponse]) => {
                  if (Array.isArray(chapterResponse?.chapters)) {
                    setChapters(chapterResponse.chapters);
                    setSelectedSurahId((current) => chapterResponse.chapters.some((chapter) => Number(chapter.id) === Number(current))
                      ? Number(current)
                      : Number(chapterResponse.chapters[0]?.id) || 1);
                    void AsyncStorage.setItem(chaptersCacheKey, JSON.stringify(chapterResponse.chapters));
                  }
                  const nextReciters = uniqueById([...(reciterResponse?.recitations || []), ...LOCAL_RECITERS]);
                  setReciters(nextReciters);
                  setSelectedReciterId((current) => nextReciters.some((reciter) => reciter.id === Number(current))
                    ? Number(current)
                    : nextReciters.find((reciter) => reciter.id === Number(idReader))?.id || nextReciters[0]?.id || null);
                }).catch((error) => {
                  console.warn("Could not retry Smart Hifz data:", error);
                }).finally(() => setIsLoadingChapters(false));
              }} className="min-h-11 items-center justify-center rounded-xl bg-accent">
                <Text className="font-bold text-background">{languages ? "إعادة المحاولة" : "Retry"}</Text>
              </Pressable>
            </View>
          ) : (
            <View className="gap-3">
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setChapterSearchQuery("");
                  setSelectionType("surah");
                }}
                className="min-h-12 flex-row items-center justify-between rounded-xl border border-theme-border bg-background px-3"
              >
                <Text className="text-sm text-primary">{getChapterName(selectedSurah) || (languages ? "اختر سورة" : "Select a Surah")}</Text>
                <MaterialIcons name="expand-more" size={22} color={AudioColors.secondaryText} />
              </Pressable>

              {selectedSurah ? (
                <Pressable accessibilityRole="button" onPress={() => openNoteEditor(selectedSurah.id)} className="min-h-10 flex-row items-center gap-2 self-start rounded-xl bg-[rgba(255,255,255,0.06)] px-3">
                  <MaterialIcons name="note-alt" size={17} color={AudioColors.accent} />
                  <Text className="text-xs font-semibold text-primary">{languages ? "ملاحظة السورة" : "Surah note"}</Text>
                </Pressable>
              ) : null}
              <View className="flex-row items-center gap-3">
                <View className="flex-1">
                  <Text className="mb-1 text-xs text-secondary">{languages ? "من آية" : "From verse"}</Text>
                  <TextInput
                    accessibilityLabel={languages ? "من آية" : "Start verse"}
                    keyboardType="number-pad"
                    value={startVerse}
                    onChangeText={setStartVerse}
                    style={{ minHeight: 46, paddingHorizontal: 12, borderRadius: 12, backgroundColor: AudioColors.background, color: AudioColors.text, textAlign: languages ? "right" : "left", writingDirection: languages ? "rtl" : "ltr", borderWidth: 1, borderColor: AudioColors.separator }}
                  />
                </View>
                <View className="flex-1">
                  <Text className="mb-1 text-xs text-secondary">{languages ? "إلى آية" : "To verse"}</Text>
                  <TextInput
                    accessibilityLabel={languages ? "إلى آية" : "End verse"}
                    keyboardType="number-pad"
                    value={endVerse}
                    onChangeText={setEndVerse}
                    style={{ minHeight: 46, paddingHorizontal: 12, borderRadius: 12, backgroundColor: AudioColors.background, color: AudioColors.text, textAlign: languages ? "right" : "left", writingDirection: languages ? "rtl" : "ltr", borderWidth: 1, borderColor: AudioColors.separator }}
                  />
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() => setSelectionType("reciter")}
                className="min-h-11 flex-row items-center justify-between rounded-xl bg-[rgba(255,255,255,0.05)] px-3"
              >
                <Text numberOfLines={1} className="flex-1 text-sm text-secondary">
                  {selectedReciter?.reciter_name || (languages ? "اختر قارئًا" : "Select a reciter")}
                </Text>
                <MaterialIcons name="expand-more" size={21} color={AudioColors.secondaryText} />
              </Pressable>

              <View className="flex-row gap-2">
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setMemorizationMode((current) => !current)}
                  className={`min-h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl ${memorizationMode ? "bg-elevated" : "bg-[rgba(255,255,255,0.06)]"}`}
                >
                  <MaterialIcons name={memorizationMode ? "visibility-off" : "visibility"} size={18} color={AudioColors.accent} />
                  <Text className="text-xs font-semibold text-primary">
                    {memorizationMode ? (languages ? "إخفاء الآيات" : "Hide verses") : (languages ? "إظهار الآيات" : "Show verses")}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setRepeatVerse((current) => !current)}
                  className={`min-h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl ${repeatVerse ? "bg-elevated" : "bg-[rgba(255,255,255,0.06)]"}`}
                >
                  <MaterialIcons name="repeat-one" size={18} color={AudioColors.accent} />
                  <Text className="text-xs font-semibold text-primary">
                    {repeatVerse ? (languages ? "تكرار الآية مفعل" : "Verse repeat on") : (languages ? "تكرار الآية" : "Repeat verse")}
                  </Text>
                </Pressable>
              </View>

              <View className="flex-row gap-2">
                <Pressable
                  accessibilityRole="button"
                  disabled={isLoadingVerses}
                  onPress={() => void loadVerseRange(selectedSurahId, Number(startVerse), Number(endVerse), selectedReciterId)}
                  className="min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-accent"
                >
                  {isLoadingVerses ? <ActivityIndicator size="small" color="#171612" /> : <MaterialIcons name="menu-book" size={19} color="#171612" />}
                  <Text className="font-bold text-background">{languages ? "تحميل الآيات" : "Load verses"}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={completeSession} className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-elevated px-3">
                  <MaterialIcons name="check-circle" size={18} color={AudioColors.accent} />
                  <Text className="text-xs font-semibold text-primary">{languages ? "إنهاء الجلسة" : "Finish session"}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void playChapter()}
                  className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-elevated px-4"
                >
                  <MaterialIcons name="play-arrow" size={21} color={AudioColors.accent} />
                  <Text className="font-semibold text-primary">{languages ? "استمع" : "Listen"}</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>

        {chapterError && chapters.length > 0 ? (
          <Text className="text-xs text-secondary">{languages ? "تعذر التحديث؛ تُستخدم السور المحفوظة." : "Could not refresh; using saved Surahs."}</Text>
        ) : null}
        {verseError ? (
          <Text className="rounded-xl bg-[rgba(255,255,255,0.05)] p-3 text-sm text-secondary">{verseError}</Text>
        ) : null}

        <View className="rounded-[20px] border border-[rgba(255,255,255,0.08)] bg-surface px-4 py-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-semibold text-primary">{languages ? "تقدم الجلسة" : "Session progress"}</Text>
            <Text className="text-sm font-bold text-accent">{verses.filter((verse) => verseProgress[verse.verse_key]?.status === "memorized").length}/{verses.length}</Text>
          </View>
          <Text className="mt-1 text-xs text-secondary">
            {languages ? `آيات للمراجعة: ${dueVerses.length}` : `Verses due for review: ${dueVerses.length}`}
          </Text>
        </View>

        {verses.map((verse) => {
          const isRevealed = !memorizationMode || revealedVerses[verse.verse_key];
          const status = verseProgress[verse.verse_key]?.status;
          const transliteration = verse.translations
            ?.find((translation) => Number(translation.resource_id) === 57)
            ?.text?.replace(/<[^>]*>/g, "")
            .trim();
          return (
            <View key={verse.verse_key} className="rounded-[20px] border border-theme-border bg-surface p-4">
              <View className="mb-3 flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Text className="text-xs font-semibold text-accent">{verse.verse_key}</Text>
                  {status === "memorized" ? (
                    <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(180)}>
                      <MaterialIcons name="check-circle" size={16} color={AudioColors.accent} />
                    </Animated.View>
                  ) : null}
                </View>
                <View className="flex-row items-center gap-2">
                  {verse.audio?.url ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={`${languages ? "استمع إلى الآية" : "Play verse"} ${verse.verse_number}`} onPress={() => void playVerse(verse)} className="h-9 w-9 items-center justify-center rounded-full bg-elevated">
                      <MaterialIcons name={activeVerseKey === verse.verse_key ? "repeat-one" : "play-arrow"} size={21} color={AudioColors.accent} />
                    </Pressable>
                  ) : null}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={isRevealed ? (languages ? "إخفاء الآية" : "Hide verse") : (languages ? "إظهار الآية" : "Reveal verse")}
                    onPress={() => setRevealedVerses((previous) => ({ ...previous, [verse.verse_key]: !previous[verse.verse_key] }))}
                    className="h-9 w-9 items-center justify-center rounded-full bg-elevated"
                  >
                    <MaterialIcons name={isRevealed ? "visibility-off" : "visibility"} size={19} color={AudioColors.secondaryText} />
                  </Pressable>
                </View>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={languages ? "ملاحظة الآية" : "Verse note"} onPress={() => openNoteEditor(selectedSurahId, verse.verse_number)} className="mt-3 min-h-9 flex-row items-center gap-2 self-start rounded-xl bg-elevated px-3">
                <MaterialIcons name="note-alt" size={17} color={AudioColors.accent} />
                <Text className="text-xs font-semibold text-primary">{languages ? "ملاحظة الآية" : "Verse note"}</Text>
              </Pressable>
              {isRevealed ? (
                <>
                  <Text className="text-right text-[23px] leading-[42px] text-primary" selectable>{verse.text_uthmani}</Text>
                  {transliteration ? (
                    <View className="mt-2">
                      <Text className="text-xs font-semibold uppercase tracking-wide text-accent">
                        {languages ? "النطق اللاتيني" : "Latin pronunciation"}
                      </Text>
                      <Text className="mt-1 text-base leading-7 text-secondary" selectable>{transliteration}</Text>
                    </View>
                  ) : null}
                </>
              ) : (
                <Pressable accessibilityRole="button" onPress={() => setRevealedVerses((previous) => ({ ...previous, [verse.verse_key]: true }))} className="min-h-[92px] items-center justify-center rounded-xl bg-elevated">
                  <MaterialIcons name="visibility" size={22} color={AudioColors.accent} />
                  <Text className="mt-1 text-xs text-secondary">{languages ? "اضغط لإظهار الآية" : "Tap to reveal verse"}</Text>
                </Pressable>
              )}
              <Text className="mt-3 text-xs text-secondary">{languages ? "التقييم" : "Self assessment"}: {getStatusLabel(verseProgress[verse.verse_key]?.lastAssessment || status)}</Text>
              <View className="mt-2 flex-row gap-2">
                {[
                  { key: "difficult", label: languages ? "صعبة" : "Difficult" },
                  { key: "almost", label: languages ? "قريب من الحفظ" : "Almost memorized" },
                  { key: "memorized", label: languages ? "حفظتها" : "Memorized" },
                ].map((option) => (
                  <Pressable
                    key={option.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected: (verseProgress[verse.verse_key]?.lastAssessment || status) === option.key }}
                    onPress={() => markVerse(verse, option.key)}
                    className={`min-h-10 flex-1 items-center justify-center rounded-xl px-1 ${(verseProgress[verse.verse_key]?.lastAssessment || status) === option.key ? "bg-accent" : "bg-[rgba(255,255,255,0.06)]"}`}
                  >
                    <Text numberOfLines={1} className={`text-[10px] font-semibold ${(verseProgress[verse.verse_key]?.lastAssessment || status) === option.key ? "text-background" : "text-primary"}`}>{option.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          );
        })}

      </ScrollView>

      <Modal visible={Boolean(selectionType)} transparent animationType="fade" onRequestClose={closeSelectionModal}>
        <View style={{ flex: 1, justifyContent: "center", paddingHorizontal: 22, backgroundColor: "rgba(0,0,0,0.72)" }}>
          <View className="max-h-[78%] overflow-hidden rounded-[22px] border border-theme-border bg-surface">
            <View className="flex-row items-center justify-between px-4 py-4">
              <Text className="text-base font-bold text-primary">
                {selectionType === "surah"
                  ? (languages ? "اختر سورة" : "Choose a Surah")
                  : (languages ? "اختر قارئًا" : "Choose a reciter")}
              </Text>
              <Pressable accessibilityRole="button" onPress={closeSelectionModal} className="h-9 w-9 items-center justify-center rounded-full bg-elevated">
                <MaterialIcons name="close" size={20} color={AudioColors.text} />
              </Pressable>
            </View>
            {selectionType === "surah" ? (
              <View className="mx-4 mb-3 min-h-12 flex-row items-center gap-2 rounded-xl border border-theme-border bg-elevated px-3">
                <MaterialIcons name="search" size={20} color={AudioColors.secondaryText} />
                <TextInput
                  accessibilityLabel={languages ? "ابحث عن سورة" : checked === "fr" ? "Rechercher une sourate" : "Search Surahs"}
                  placeholder={languages ? "ابحث عن سورة..." : checked === "fr" ? "Rechercher une sourate..." : "Search Surahs..."}
                  placeholderTextColor={AudioColors.secondaryText}
                  value={chapterSearchQuery}
                  onChangeText={setChapterSearchQuery}
                  returnKeyType="search"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    paddingVertical: 8,
                    color: AudioColors.text,
                    textAlign: languages ? "right" : "left",
                    writingDirection: languages ? "rtl" : "ltr",
                  }}
                />
                {chapterSearchQuery.length > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={languages ? "مسح البحث" : "Clear search"}
                    onPress={() => setChapterSearchQuery("")}
                    className="h-8 w-8 items-center justify-center"
                  >
                    <MaterialIcons name="close" size={18} color={AudioColors.secondaryText} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}
            <FlatList
              data={selectionType === "surah" ? filteredChapters : reciters}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderSelectionItem}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 12 }}
              ListEmptyComponent={selectionType === "surah" ? (
                <Text className="px-4 py-6 text-center text-sm text-secondary">
                  {languages ? "لا توجد سورة مطابقة" : checked === "fr" ? "Aucune sourate trouvée." : "No Surahs found."}
                </Text>
              ) : null}
            />
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(noteEditor)} transparent animationType="fade" onRequestClose={() => setNoteEditor(null)}>
        <View style={{ flex: 1, justifyContent: "center", paddingHorizontal: 22, backgroundColor: "rgba(0,0,0,0.72)" }}>
          <View className="rounded-[22px] border border-theme-border bg-surface p-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-base font-bold text-primary">{noteEditor?.verseNumber ? (languages ? "ملاحظة الآية" : `Note for ${noteEditor.chapterId}:${noteEditor.verseNumber}`) : (languages ? "ملاحظة السورة" : "Surah note")}</Text>
              <Pressable accessibilityRole="button" onPress={() => setNoteEditor(null)} className="h-9 w-9 items-center justify-center rounded-full bg-[rgba(255,255,255,0.06)]"><MaterialIcons name="close" size={20} color={AudioColors.text} /></Pressable>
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
              {notes.some((note) => note.id === noteEditor?.id) ? <Pressable accessibilityRole="button" onPress={() => { setNotes((current) => current.filter((note) => note.id !== noteEditor?.id)); setNoteEditor(null); }} className="min-h-11 flex-1 items-center justify-center rounded-xl bg-[rgba(255,255,255,0.08)]"><Text className="text-sm font-semibold text-primary">{languages ? "حذف" : "Delete"}</Text></Pressable> : null}
              <Pressable accessibilityRole="button" onPress={saveNote} className="min-h-11 flex-1 items-center justify-center rounded-xl bg-accent"><Text className="text-sm font-bold text-background">{languages ? "حفظ" : "Save note"}</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {celebration ? (
        <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(220)} className="absolute left-4 right-4 top-16 z-50">
          <Pressable accessibilityRole="button" accessibilityLabel="Dismiss celebration" onPress={() => setCelebration(null)} className="flex-row items-center gap-3 rounded-2xl border border-[rgba(214,179,106,0.4)] bg-surface p-4">
            <MaterialIcons name="workspace-premium" size={28} color={AudioColors.accent} />
            <View className="flex-1">
              <Text className="text-sm font-bold text-accent">{celebration.title}</Text>
              <Text className="mt-1 text-xs text-primary">{celebration.message}</Text>
            </View>
            <MaterialIcons name="close" size={18} color={AudioColors.secondaryText} />
          </Pressable>
        </Animated.View>
      ) : null}
    </SafeAreaView>
  );
};

export default SmartHifz;
