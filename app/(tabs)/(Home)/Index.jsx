import {LocalizedText as Text, LocalizedTextInput as TextInput, LocalizedAlert as Alert} from "@/components/LocalizedText";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image, ImageBackground } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { useProgress } from "react-native-track-player";
import { router } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import { useGlobalContext } from "@/context/GlobalProvider";
import { AudioColors, getThemePalette } from "../../../constants/Colors";
import { images } from "../../../constants/images";
import { NewData } from "../../../constants/NewData";
import {
  downloadRecitation,
  getDownloadedAudioUri,
  getDownloadedRecitation,
} from "../../../constants/offlineDownloads";
import { getReciterImage } from "../../../constants/reciterArtwork";
import { fetchAudio, fetchChater, fetchChapterReciter, fetchChapterReciters, fetchSuwar } from "../../API/QuranApi";
import PrayerTimes from "../../../components/CustomAdan.jsx";
import QiblaShortcut from "../../../components/QiblaShortcut";
import SmartHifzShortcut from "../../../components/smart-hifz-shortcut";
import { useScrollToTop } from "../../../context/ScrollToTopProvider";
import { isTrackSelected } from "../../../constants/trackSelection";
import { translateUiText } from "../../../constants/translations";
import TasbihIcon from "../../../components/TasbihIcon";

const USER_NAME_KEY = "userName";
const START_LISTENING_RECITERS_KEY = "home.startListening.reciterIds.v1";
const ONBOARDING_COMPLETE_KEY = "firstRunOnboardingCompleteV1";
const LANGUAGE_STORAGE_KEY = "checked";
const DHIKR_REMINDERS = [
  {
    arabic: "سُبْحَانَ اللهِ وَبِحَمْدِهِ",
    english: "Glory be to Allah and praise Him.",
    french: "Gloire et louange à Allah.",
  },
  {
    arabic: "الْحَمْدُ لِلَّهِ",
    english: "All praise is for Allah.",
    french: "Louange à Allah.",
  },
  {
    arabic: "أَسْتَغْفِرُ اللهَ",
    english: "I seek forgiveness from Allah.",
    french: "Je demande pardon à Allah.",
  },
  {
    arabic: "لَا إِلٰهَ إِلَّا اللهُ",
    english: "There is no deity worthy of worship except Allah.",
    french: "Il n’y a de divinité digne d’adoration qu’Allah.",
  },
];
const OFFLINE_START_LISTENING_CHAPTERS = [
  {
    id: 1,
    name_simple: "Al-Fatihah",
    name_arabic: "الفاتحة",
    translated_name: { name: "The Opening" },
    verses_count: 7,
    revelation_place: "makkah",
  },
  {
    id: 55,
    name_simple: "Ar-Rahman",
    name_arabic: "الرحمن",
    translated_name: { name: "The Most Merciful" },
    verses_count: 78,
    revelation_place: "madinah",
  },
  {
    id: 67,
    name_simple: "Al-Mulk",
    name_arabic: "الملك",
    translated_name: { name: "The Sovereignty" },
    verses_count: 30,
    revelation_place: "makkah",
  },
];

const createFallbackListeningItems = () => NewData.recitations
  .filter((reciter) => Number(reciter.id) !== 8
    && reciter.status !== "inactive"
    && Array.isArray(reciter.audio_files)
    && reciter.audio_files.length > 0)
  .slice(0, 2)
  .flatMap((reciter) => OFFLINE_START_LISTENING_CHAPTERS.map((chapter) => {
    const audio = reciter.audio_files.find(
      (item) => Number(item.chapter_id) === chapter.id && item.audio_url
    );
    return audio ? {
      type: "reciter",
      id: `${reciter.id}-${chapter.id}`,
      reciter,
      chapter,
      audioUrl: audio.audio_url,
    } : null;
  }))
  .filter(Boolean);

const Colors = {
  get background() { return AudioColors.background; },
  get barbottom() { return AudioColors.elevated; },
  get blue() { return AudioColors.accent; },
  get text() { return AudioColors.text; },
  get textGray() { return AudioColors.secondaryText; },
};

const Index = () => {
  const [isOnboardingCheckComplete, setIsOnboardingCheckComplete] = useState(false);
  const [onboardingCheckError, setOnboardingCheckError] = useState("");
  const [onboardingCheckAttempt, setOnboardingCheckAttempt] = useState(0);
  const scrollRef = useRef(null);
  const handleScroll = useScrollToTop(scrollRef);
  const isFocused = useIsFocused();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= 700;
  const [reciters, setReciters] = useState(() => NewData.recitations);
  const [chapterReciters, setChapterReciters] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [listeningItems, setListeningItems] = useState(createFallbackListeningItems);
  const [previousListeningReciterIds, setPreviousListeningReciterIds] = useState(null);
  const [currentHour, setCurrentHour] = useState(() => new Date().getHours());
  const [dhikrIndex] = useState(() => Math.floor(Math.random() * DHIKR_REMINDERS.length));
  const [userName, setUserName] = useState("");
  const [savedPosition, setSavedPosition] = useState(0);
  const [listeningItem, setListeningItem] = useState(null);
  const [actionSheetVisible, setActionSheetVisible] = useState(false);
  const [playlistPickerVisible, setPlaylistPickerVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [isListeningItemSaved, setIsListeningItemSaved] = useState(false);
  const [isListeningItemDownloaded, setIsListeningItemDownloaded] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const playbackProgress = useProgress(5000);
  const {
    languages,
    checked,
    themePalette,
    reciter,
    reciterAR,
    chapterId,
    arabicCH,
    isPlaying,
    track,
    togglePlayback,
    currentTrack,
    IDchapter,
    idReader,
    currentLocation,
    userPlaylists,
    createUserPlaylist,
    addItemToUserPlaylist,
    playTrack,
  } = useGlobalContext();
  const translate = (value) => translateUiText(checked, value);

  useEffect(() => {
    let isMounted = true;
    setOnboardingCheckError("");

    const checkOnboarding = async () => {
      try {
        const [onboardingComplete, savedLanguage] = await Promise.all([
          AsyncStorage.getItem(ONBOARDING_COMPLETE_KEY),
          AsyncStorage.getItem(LANGUAGE_STORAGE_KEY),
        ]);
        if (!isMounted) return;

        if (onboardingComplete !== "true" && savedLanguage === null) {
          router.replace("/onboarding");
          return;
        }

        setIsOnboardingCheckComplete(true);
      } catch (error) {
        console.error("Could not determine whether onboarding is complete:", error);
        if (isMounted) {
          setOnboardingCheckError(
            "We couldn't load your saved settings. Please try again.",
          );
        }
      }
    };

    void checkOnboarding();
    return () => {
      isMounted = false;
    };
  }, [onboardingCheckAttempt]);

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem(START_LISTENING_RECITERS_KEY)
      .then((value) => {
        if (!isMounted) return;
        const savedIds = value ? JSON.parse(value) : [];
        setPreviousListeningReciterIds(Array.isArray(savedIds) ? savedIds.map(Number) : []);
      })
      .catch((error) => {
        console.error("Failed to load previous listening suggestions:", error);
        if (isMounted) setPreviousListeningReciterIds([]);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem("currentTrackPosition")
      .then((value) => {
        if (isMounted && value) setSavedPosition(Number(value) || 0);
      })
      .catch((error) => console.error("Failed to load playback position:", error));

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isFocused) return undefined;
    let isMounted = true;
    AsyncStorage.getItem(USER_NAME_KEY)
      .then((savedName) => {
        if (isMounted) setUserName(savedName?.trim() ?? "");
      })
      .catch((error) => console.error("Failed to load the saved user name:", error));

    return () => {
      isMounted = false;
    };
  }, [isFocused]);

  useEffect(() => {
    if (!track || playbackProgress.position <= 0) return;

    setSavedPosition(playbackProgress.position);
    AsyncStorage.setItem("currentTrackPosition", String(playbackProgress.position))
      .catch((error) => console.error("Failed to save playback position:", error));
  }, [track, playbackProgress.position]);

  useEffect(() => {
    const greetingTimer = setInterval(() => {
      setCurrentHour(new Date().getHours());
    }, 60_000);
    return () => clearInterval(greetingTimer);
  }, []);

  const greeting = currentHour < 12
    ? { en: "Good morning,", ar: "\u0635\u0628\u0627\u062d \u0627\u0644\u062e\u064a\u0631" }
    : currentHour < 17
      ? { en: "Good afternoon,", ar: "\u0646\u0647\u0627\u0631\u0643 \u0633\u0639\u064a\u062f" }
      : { en: "Good evening,", ar: "\u0645\u0633\u0627\u0621 \u0627\u0644\u062e\u064a\u0631" };
  const dhikrReminder = DHIKR_REMINDERS[dhikrIndex];
  const dhikrTranslation = checked === "fr" ? dhikrReminder.french : dhikrReminder.english;

  const loadHomeData = useCallback(async () => {
    try {
      const [reciterData, chapterData, chapterReciterData] = await Promise.all([
        fetchSuwar(),
        fetchChater(checked === "fr" ? "fr" : "ar"),
        fetchChapterReciters(),
      ]);
      const uniqueReciters = new Map();
      [...(reciterData?.recitations || []), ...NewData.recitations].forEach((item) => {
        const reciterId = Number(item?.id);
        if (reciterId && reciterId !== 8 && item.status !== "inactive" && !uniqueReciters.has(reciterId)) {
          uniqueReciters.set(reciterId, { ...item, id: reciterId });
        }
      });
      setReciters(Array.from(uniqueReciters.values()));
      if (chapterData?.chapters) setChapters(chapterData.chapters);
      const availableChapterReciters = chapterReciterData?.chapter_reciters
        || chapterReciterData?.reciters
        || chapterReciterData?.recitations
        || [];
      setChapterReciters(availableChapterReciters.flatMap((item) => {
        const searchableReciter = uniqueReciters.get(Number(item?.id));
        if (!searchableReciter) return [];
        return [{
          ...item,
          ...searchableReciter,
          id: Number(searchableReciter.id),
          reciter_name: searchableReciter.reciter_name || item.name || "Quran reciter",
          translated_name: searchableReciter.translated_name || {
            name: item.name || searchableReciter.reciter_name || "قارئ قرآن",
          },
        }];
      }));
    } catch (error) {
      console.error("Failed to load Home data:", error);
    }
  }, [checked]);

  useEffect(() => {
    void loadHomeData();
  }, [loadHomeData]);

  const activeChapterNumber = Number(currentTrack || IDchapter);
  const randomReciters = useMemo(() => {
    if (previousListeningReciterIds === null) return [];

    const uniqueReciters = Array.from(
      new Map(chapterReciters.map((reciter) => [Number(reciter.id), reciter])).values(),
    );
    const previousIds = new Set(previousListeningReciterIds);
    const unseen = uniqueReciters.filter((reciter) => !previousIds.has(Number(reciter.id)));
    const shuffle = (items) => {
      const shuffled = [...items];
      for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
      }
      return shuffled;
    };

    const shuffledUnseen = shuffle(unseen);
    const shuffledPrevious = shuffle(uniqueReciters.filter((reciter) => previousIds.has(Number(reciter.id))));
    return [...shuffledUnseen, ...shuffledPrevious].slice(0, 6);
  }, [chapterReciters, previousListeningReciterIds]);
  const listeningMoods = useMemo(() => {
    const orderedChapters = [...chapters].sort((first, second) => first.id - second.id);
    const shortestSurah = [...orderedChapters].sort((first, second) => first.verses_count - second.verses_count)[0];
    const chapterById = (id) => orderedChapters.find((chapter) => chapter.id === id);
    return [
      { key: "quick", icon: "bolt", chapter: orderedChapters.find((chapter) => chapter.verses_count <= 10) || shortestSurah },
      { key: "night", icon: "bedtime", chapter: chapterById(67) || shortestSurah },
      { key: "reflect", icon: "auto-stories", chapter: chapterById(55) || orderedChapters[0] },
    ].filter((item) => item.chapter);
  }, [chapters]);
  useEffect(() => {
    let active = true;
    if (!randomReciters.length || !chapters.length) {
      return () => { active = false; };
    }

    Promise.all(randomReciters.map(async (reciter) => {
      try {
        const response = await fetchAudio(reciter.id);
        const audioFiles = response?.audio_files?.filter((audio) => audio?.audio_url) || [];
        if (!audioFiles.length) return null;

        const audioFile = audioFiles[Math.floor(Math.random() * audioFiles.length)];
        const chapter = chapters.find((item) => Number(item.id) === Number(audioFile.chapter_id));
        if (!chapter) return null;

        return {
          type: "reciter",
          id: reciter.id,
          reciter,
          chapter,
          audioUrl: audioFile.audio_url,
        };
      } catch (error) {
        console.warn(`Could not load listening suggestion for ${reciter.reciter_name}:`, error);
        return null;
      }
    }))
      .then((items) => {
        const availableItems = items.filter(Boolean);
        if (active && availableItems.length > 0) {
          setListeningItems(availableItems);
          void AsyncStorage.setItem(
            START_LISTENING_RECITERS_KEY,
            JSON.stringify(availableItems.map((item) => Number(item.reciter.id))),
          ).catch((error) => console.error("Failed to save listening suggestions:", error));
        }
      })
      .catch((error) => console.error("Failed to load reciter chapter audio:", error));

    return () => { active = false; };
  }, [chapters, randomReciters]);
  const listeningPages = useMemo(() => {
    const pages = [];
    for (let index = 0; index < listeningItems.length; index += 3) {
      pages.push(listeningItems.slice(index, index + 3));
    }
    return pages;
  }, [listeningItems]);
  const playingChapter = chapters.find(
    (chapter) => chapter.id === activeChapterNumber
  );
  const currentChapterNumber =
    playingChapter?.id || activeChapterNumber || 1;
  const getChapterDisplayName = (chapter) => {
    if (languages) {
      return chapter?.name_arabic || chapter?.translated_name?.name || chapter?.name_simple || "";
    }
    if (checked === "fr") {
      const name = chapter?.translated_name?.name || chapter?.name_simple || chapter?.name_arabic || "";
      return translate(name);
    }
    return chapter?.name_simple || chapter?.name_arabic || "";
  };
  const currentChapterName = languages
    ? getChapterDisplayName(playingChapter) || arabicCH || "سورة الفاتحة"
    : getChapterDisplayName(playingChapter) || chapterId || "Al-Fatiha";
  const currentReciterName = languages
    ? reciterAR || "مشاري راشد العفاسي"
    : reciter || "Mishary Rashid Alafasy";
  const continueChapter = playingChapter || chapters.find(
    (chapter) => chapter.id === currentChapterNumber
  );
  const displayedPosition = playbackProgress.position > 0
    ? playbackProgress.position
    : savedPosition;
  const progressPercent = playbackProgress.duration > 0
    ? Math.min(100, (displayedPosition / playbackProgress.duration) * 100)
    : 0;

  const handleContinueListening = () => {
    if (track) {
      void togglePlayback();
      return;
    }
    if (continueChapter) openChapter(continueChapter);
  };

  const openSearch = (section) => {
    router.push({
      pathname: "/(tabs)/(Search)/Searchs",
      params: section ? { section } : {},
    });
  };

  const openChapter = (chapter) => {
    if (!chapter) return;
    router.push({
      pathname: "/Readers",
      params: {
        chapter_arab: chapter.name_arabic,
        arab_name: chapter.translated_name?.name,
        name: chapter.name_simple,
        Chapterid: String(chapter.id),
      },
    });
  };

  const getListeningTarget = (item) => {
    const chapter = item.type === "chapter"
      ? item.chapter
      : item.chapter || continueChapter || chapters[0];
    const reciterData = item.type === "reciter"
      ? item.reciter
      : reciters.find((reader) => Number(reader.id) === Number(idReader))
        || reciters.find((reader) => reader.id === 7)
        || reciters[0];

    return chapter && reciterData
      ? { chapter, reciter: reciterData, audioUrl: item.audioUrl }
      : null;
  };

  const showListeningOptions = async (item) => {
    const target = getListeningTarget(item);
    if (!target) {
      Alert.alert(
        languages ? "غير متاح" : "Not available",
        languages ? "تعذر تحميل بيانات التلاوة." : "Recitation details are not available yet."
      );
      return;
    }

    setListeningItem(item);
    setPlaylistPickerVisible(false);
    setActionSheetVisible(true);
    try {
      const [savedItems, downloaded] = await Promise.all([
        AsyncStorage.getItem("playList"),
        getDownloadedRecitation(target.reciter.id, target.chapter.id),
      ]);
      const parsedSavedItems = JSON.parse(savedItems || "[]");
      const saved = Array.isArray(parsedSavedItems) ? parsedSavedItems : [];
      setIsListeningItemSaved(saved.some(
        (entry) =>
          Number(entry.reciterID) === Number(target.reciter.id)
          && Number(entry.id) === Number(target.chapter.id)
      ));
      setIsListeningItemDownloaded(Boolean(downloaded));
    } catch (error) {
      console.error("Could not load recitation actions:", error);
      Alert.alert(
        languages ? "تعذر تحميل الخيارات" : "Could not load options",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    }
  };

  const handleSaveListeningItem = async () => {
    const target = listeningItem && getListeningTarget(listeningItem);
    if (!target) return;

    try {
      const parsedSavedItems = JSON.parse(await AsyncStorage.getItem("playList") || "[]");
      const savedItems = Array.isArray(parsedSavedItems) ? parsedSavedItems : [];
      const isSaved = savedItems.some(
        (entry) =>
          Number(entry.reciterID) === Number(target.reciter.id)
          && Number(entry.id) === Number(target.chapter.id)
      );
      const updatedItems = isSaved
        ? savedItems.filter(
          (entry) =>
            Number(entry.reciterID) !== Number(target.reciter.id)
            || Number(entry.id) !== Number(target.chapter.id)
        )
        : [
          ...savedItems,
          {
            id: String(target.chapter.id),
            chapter: target.chapter.name_simple,
            chapterAr: target.chapter.name_arabic,
            reciterName: target.reciter.reciter_name,
            reciterID: String(target.reciter.id),
            arabName: target.reciter.translated_name?.name || target.reciter.reciter_name,
          },
        ];
      await AsyncStorage.setItem("playList", JSON.stringify(updatedItems));
      setIsListeningItemSaved(!isSaved);
    } catch (error) {
      console.error("Could not update saved recitations:", error);
      Alert.alert(
        languages ? "تعذر حفظ التلاوة" : "Could not save recitation",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    }
  };

  const handleAddListeningItemToPlaylist = async (playlistId) => {
    const target = listeningItem && getListeningTarget(listeningItem);
    if (!target) return;

    try {
      const result = await addItemToUserPlaylist(playlistId, {
        id: `${target.reciter.id}-${target.chapter.id}`,
        chapterId: Number(target.chapter.id),
        chapter: target.chapter.name_simple,
        chapterAr: target.chapter.name_arabic,
        reciterId: Number(target.reciter.id),
        reciterName: target.reciter.reciter_name,
        arabName: target.reciter.translated_name?.name || target.reciter.reciter_name,
      });
      if (!result.foundPlaylist || !result.added) {
        Alert.alert(
          result.foundPlaylist
            ? (languages ? "موجودة بالفعل" : "Already added")
            : (languages ? "قائمة التشغيل غير متاحة" : "Playlist unavailable"),
          result.foundPlaylist
            ? (languages ? "هذه التلاوة موجودة في القائمة." : "This recitation is already in the playlist.")
            : (languages ? "أنشئ قائمة تشغيل جديدة وحاول مرة أخرى." : "Create a playlist and try again.")
        );
        return;
      }
      setPlaylistPickerVisible(false);
      setActionSheetVisible(false);
    } catch (error) {
      console.error("Could not add recitation to playlist:", error);
      Alert.alert(
        languages ? "تعذر الإضافة" : "Could not add recitation",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    }
  };

  const handleCreateListeningPlaylist = async () => {
    if (!newPlaylistName.trim()) {
      Alert.alert(
        languages ? "سمِّ قائمة التشغيل" : "Name your playlist",
        languages ? "أدخل اسمًا قبل إنشاء القائمة." : "Enter a name before creating the playlist."
      );
      return;
    }

    try {
      const playlistId = await createUserPlaylist(newPlaylistName);
      if (playlistId) {
        await handleAddListeningItemToPlaylist(playlistId);
        setNewPlaylistName("");
      }
    } catch (error) {
      console.error("Could not create playlist:", error);
      Alert.alert(
        languages ? "تعذر إنشاء القائمة" : "Could not create playlist",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    }
  };

  const handlePlayListeningItem = async (item = listeningItem) => {
    const target = item && getListeningTarget(item);
    if (!target) return;
    const downloadedAudio = await getDownloadedAudioUri(target.reciter.id, target.chapter.id);
    const customAudio = target.audioUrl || target.reciter.audio_files?.find(
      (audio) => Number(audio.chapter_id) === Number(target.chapter.id)
    )?.audio_url;
    await playTrack(
      {
        id: Number(target.reciter.id),
        url: downloadedAudio || customAudio,
        chapter: target.chapter.name_simple,
        titleAR: target.chapter.name_arabic,
        artist: target.reciter.reciter_name,
        artistAR: target.reciter.translated_name?.name || target.reciter.reciter_name,
        image: target.reciter.image,
      },
      Number(target.chapter.id)
    );
    setActionSheetVisible(false);
  };

  const handleDownloadListeningItem = async () => {
    const target = listeningItem && getListeningTarget(listeningItem);
    if (!target || isDownloading) return;

    setIsDownloading(true);
    try {
      const customAudio = target.audioUrl || target.reciter.audio_files?.find(
        (audio) => Number(audio.chapter_id) === Number(target.chapter.id)
      )?.audio_url;
      const response = customAudio
        ? null
        : await fetchChapterReciter(target.reciter.id, target.chapter.id);
      const audioUrl = customAudio || response?.audio_file?.audio_url;
      if (!audioUrl) throw new Error("No audio URL was returned for this recitation.");

      await downloadRecitation({
        reciterId: Number(target.reciter.id),
        chapterId: Number(target.chapter.id),
        reciterName: target.reciter.reciter_name,
        reciterArabic: target.reciter.translated_name?.name || target.reciter.reciter_name,
        chapterName: target.chapter.name_simple,
        chapterArabic: target.chapter.name_arabic,
        audioUrl,
      });
      setIsListeningItemDownloaded(true);
      setActionSheetVisible(false);
      Alert.alert(
        languages ? "تم التنزيل" : "Downloaded",
        languages ? "أصبحت السورة متاحة للاستماع دون اتصال." : "This Surah is ready to listen to offline."
      );
    } catch (error) {
      console.error("Could not download recitation:", error);
      Alert.alert(
        languages ? "تعذر التنزيل" : "Download failed",
        languages ? "تحقق من اتصالك وحاول مرة أخرى." : "Check your connection and try again."
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const styles = useMemo(
    () => createStyles(isLargeScreen, themePalette),
    [isLargeScreen, themePalette],
  );

  if (!isOnboardingCheckComplete) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 28,
          backgroundColor: Colors.background,
        }}
      >
        {onboardingCheckError ? (
          <>
            <Text
              accessibilityRole="alert"
              style={{ color: Colors.text, fontSize: 15, lineHeight: 22, textAlign: "center" }}
            >
              {translate(onboardingCheckError)}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setOnboardingCheckAttempt((attempt) => attempt + 1)}
              style={({ pressed }) => ({
                minHeight: 46,
                justifyContent: "center",
                marginTop: 18,
                paddingHorizontal: 24,
                borderRadius: 15,
                backgroundColor: Colors.blue,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <Text style={{ color: Colors.background, fontWeight: "700" }}>
                {translate("Try again")}
              </Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator color={Colors.blue} size="large" />
        )}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["bottom,"]}>
      <ScrollView
        ref={scrollRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={{ backgroundColor: Colors.background }}>
          <View style={styles.header}>
            <View style={styles.headerActions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={translate(languages ? "ابحث عن السور أو القراء" : "Search surahs, reciters, or chapters")}
                onPress={() => openSearch()}
                style={styles.headerIconButton}
              >
                <MaterialIcons name="search" size={22} color={Colors.text} />
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={translate("Notifications")}
                onPress={() => Alert.alert("Notifications", "You’re all caught up.")}
                style={styles.headerIconButton}
              >
                <MaterialIcons name="notifications-none" size={22} color={Colors.text} />
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={translate(languages ? "فتح الإعدادات" : "Open settings")}
                onPress={() => router.replace("/(tabs)/(Settings)/Setting")}
                style={styles.headerIconButton}
              >
                <MaterialIcons name="tune" size={22} color={Colors.text} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.greeting}>
            <Text style={styles.greetingTitle}>{languages ? greeting.ar : greeting.en}</Text>
            <View style={styles.greetingNameRow}>
              <Text style={styles.greetingName}>
                {userName || (languages ? "أخي المسلم" : "Muslim Friend")}
              </Text>
              <MaterialIcons name="waving-hand" size={22} color={Colors.blue} />
            </View>
            <Text style={styles.greetingSubtitle}>{languages ? "نسأل الله أن يملأ يومك بالبركة." : "May your day be filled with barakah."}</Text>
          </View>

        </View>

        <View style={styles.prayerSection}>
          <SectionHeading title={languages ? " مواقيت الصلاة" : "Prayer times"} styles={styles} />
          <PrayerTimes />
        </View>

        <View style={styles.dailySection}>
          <SectionHeading title={languages ? "\u0627\u0644\u0639\u0628\u0627\u062f\u0627\u062a \u0627\u0644\u064a\u0648\u0645\u064a\u0629" : "Daily worship"} styles={styles} />
          <View style={styles.shortcutGrid}>
            <View style={styles.shortcutRow}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={translate(languages ? "فتح عداد التسبيح" : "Open Tasbeeh counter")}
              onPress={() => router.push("/(tabs)/Tasbeeh")}
              style={[styles.shortcutCard, styles.tasbeehCard]}
            >
              <View style={styles.shortcutIcon}>
                <TasbihIcon size={30} />
              </View>
              <View style={styles.shortcutCopy}>
                <Text numberOfLines={1} style={styles.shortcutTitle}>{languages ? "\u0627\u0644\u062a\u0633\u0628\u064a\u062d" : "Tasbeeh"}</Text>
                <Text numberOfLines={1} style={styles.shortcutSubtitle}>{languages ? "\u0639\u062f\u0627\u062f \u0627\u0644\u062a\u0633\u0628\u064a\u062d" : "Dhikr counter"}</Text>
              </View>
              <MaterialIcons name={languages ? "chevron-left" : "chevron-right"} size={20} color={AudioColors.mutedText} />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={translate(languages ? "فتح الأذكار" : "Open Adhkar")}
              onPress={() => router.push("/(tabs)/Adhkar")}
              style={[styles.shortcutCard, styles.adhkarCard]}
            >
              <View style={styles.shortcutIcon}>
                <MaterialCommunityIcons name="hands-pray" size={22} color={Colors.blue} />
              </View>
              <View style={styles.shortcutCopy}>
                <Text numberOfLines={1} style={styles.shortcutTitle}>{languages ? "\u0627\u0644\u0623\u0630\u0643\u0627\u0631" : "Adhkar"}</Text>
                <Text numberOfLines={1} style={styles.shortcutSubtitle}>{languages ? "الأذكار اليومية" : "Daily remembrance"}</Text>
              </View>
              <MaterialIcons name={languages ? "chevron-left" : "chevron-right"} size={20} color={AudioColors.mutedText} />
            </TouchableOpacity>
            </View>
            <View style={styles.shortcutRow}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={translate(languages ? "\u0641\u062a\u062d \u0627\u0644\u0631\u0642\u064a\u0629 \u0627\u0644\u0634\u0631\u0639\u064a\u0629" : "Open Ruqya Shariah")}
              onPress={() => router.push("/(tabs)/RuqyaShariya")}
              style={[styles.shortcutCard, styles.ruqyaCard]}
            >
              <View style={styles.shortcutIcon}>
                <MaterialCommunityIcons name="shield-moon" size={22} color={Colors.blue} />
              </View>
              <View style={styles.shortcutCopy}>
                <Text numberOfLines={1} style={styles.shortcutTitle}>{languages ? "رقية شرعية " : "Ruqya"}</Text>
                <Text numberOfLines={1} style={styles.shortcutSubtitle}>{languages ? "مكتوب ومسموعة" : "Written & audio"}</Text>
              </View>
              <MaterialIcons name={languages ? "chevron-left" : "chevron-right"} size={20} color={AudioColors.mutedText} />
            </TouchableOpacity>
            <QiblaShortcut languages={languages} currentLocation={currentLocation} />
            </View>
            <SmartHifzShortcut languages={languages} />
          </View>
        </View>

        <ImageBackground
          source={themePalette === "plum" ? images.ramadanMoodHero : images.moodHero}
          contentFit="cover"
          imageStyle={styles.heroImage}
          style={styles.heroCard}
        >
          <LinearGradient
            colors={themePalette === "plum"
              ? ["rgba(255, 247, 250, 0.08)", "rgba(255, 247, 250, 0.22)"]
              : ["rgba(18, 18, 18, 0.1)", "rgba(18, 18, 18, 0.4)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 0}}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroContent}>
            <View style={styles.discoverBadge}>
              <MaterialCommunityIcons name="headphones" size={15} color={Colors.blue} />
              <Text style={styles.nowPlayingText}>{languages ? "استمع حسب وقتك" : "LISTEN FOR THE MOMENT"}</Text>
            </View>
            <Text style={styles.moodTitle}>{languages ? "ماذا تود أن تستمع؟" : "What would you like to hear?"}</Text>
            <Text style={styles.moodDescription}>{languages ? "اختر أجواء التلاوة المناسبة لك." : "Choose a recitation for this moment."}</Text>
            <View style={styles.moodOptions}>
              {listeningMoods.map((mood) => {
                const title = mood.key === "quick"
                  ? (languages ? "قصيرة" : "Quick")
                  : mood.key === "night"
                    ? (languages ? "قبل النوم" : "Before bed")
                    : (languages ? "تأمل" : "Reflect");
                return (
                  <TouchableOpacity
                    key={mood.key}
                    accessibilityRole="button"
                    accessibilityLabel={translate(`${title}: ${getChapterDisplayName(mood.chapter)}`)}
                    onPress={() => openChapter(mood.chapter)}
                    style={styles.moodOption}
                  >
                    <MaterialIcons name={mood.icon} size={20} color={Colors.blue} />
                    <Text numberOfLines={1} style={styles.moodOptionTitle}>{title}</Text>
                    <Text numberOfLines={1} style={styles.moodOptionSurah}>{getChapterDisplayName(mood.chapter)}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ImageBackground>

        <View style={styles.section}>
          <SectionHeading
            title={languages ? "تابع الاستماع" : "Continue Listening"}
            action={languages ? "عرض الكل" : "See all"}
            onPress={() => openSearch("chapters")}
            styles={styles}
            rtl={languages}
          />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={translate(languages ? "استكمال الاستماع" : "Continue listening")}
            onPress={handleContinueListening}
            style={styles.continueCard}
          >
            <View style={styles.continueCoverWrap}>
              <Image source={images.quranCover} contentFit="cover" style={styles.continueCover} />
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
              </View>
            </View>
            <View style={styles.continueInfo}>
              <Text numberOfLines={1} style={styles.continueTitle}>{currentChapterName}</Text>
              <Text style={styles.continueMeta}>
                {languages ? "السورة" : "Chapter"} {currentChapterNumber} - {continueChapter?.verses_count || 0} {languages ? "آية" : "verses"}
              </Text>
              <Text numberOfLines={1} style={styles.continueReciter}>{currentReciterName}</Text>
            </View>
            <View style={styles.smallPlayButton}>
              <MaterialIcons
                name={track && isPlaying ? "pause" : "play-arrow"}
                size={23}
                color={themePalette === "plum" ? "#FFFFFF" : Colors.background}
              />
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <View style={styles.listeningHeading}>
            <Text style={styles.listeningSubtitle}>
              {languages ? "اختر سورة تناسب ذوقك" : "Jump into a session based on your tastes"}
            </Text>
            <Text style={styles.listeningTitle}>
              {languages ? "ابدأ الاستماع" : "Start listening"}
            </Text>
          </View>
          {listeningItems.length > 0 ? (
            <ScrollView
              horizontal
              nestedScrollEnabled
              decelerationRate="fast"
              snapToAlignment="start"
              snapToInterval={width - (isLargeScreen ? 64 : 40)}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.listeningList}
            >
              {listeningPages.map((page) => (
                <View
                  key={`${page[0].type}-${page[0].id}`}
                  style={[styles.listeningPage, { width: width - (isLargeScreen ? 64 : 40) - 12 }]}
                >
                  {page.map((item) => {
                    const isReciter = item.type === "reciter";
                    const title = isReciter
                      ? (languages
                        ? item.reciter.translated_name?.name || item.reciter.reciter_name
                        : item.reciter.reciter_name)
                      : getChapterDisplayName(item.chapter);
                    const subtitle = isReciter
                      ? getChapterDisplayName(item.chapter) || (languages ? "قارئ قرآن" : "Quran reciter")
                      : currentReciterName;
                    const selected = isTrackSelected(
                      idReader,
                      activeChapterNumber,
                      isReciter ? item.reciter.id : idReader,
                      isReciter ? activeChapterNumber : item.chapter.id
                    );

                    return (
                      <View
                        key={`${item.type}-${item.id}`}
                        style={[styles.listeningRow, selected && styles.listeningRowSelected]}
                      >
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={translate(`${languages ? "تشغيل" : "Play"} ${title}`)}
                          onPress={() => handlePlayListeningItem(item)}
                          style={styles.listeningTrack}
                        >
                          <Image
                            source={isReciter
                              ? (item.reciter.image
                                ? { uri: item.reciter.image }
                                : (getReciterImage(item.reciter.id)
                                  ? { uri: getReciterImage(item.reciter.id) }
                                  : images.reciterPlaceholder))
                              : images.quranCover}
                            contentFit="cover"
                            style={styles.listeningCover}
                          />
                          <View style={styles.listeningDetails}>
                            <Text numberOfLines={1} style={[styles.listeningTrackTitle, selected && styles.selectedListeningTrackTitle]}>{title}</Text>
                            <Text numberOfLines={1} style={styles.listeningTrackSubtitle}>{subtitle}</Text>
                          </View>
                        </TouchableOpacity>
                        <View style={styles.listeningActions}>
                          {selected ? (
                            <View style={styles.listeningSelected}>
                              <MaterialIcons name="check" size={15} color={Colors.background} />
                            </View>
                          ) : null}
                          <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={translate(`${languages ? "خيارات" : "Open options for"} ${title}`)}
                            onPress={() => showListeningOptions(item)}
                            style={styles.listeningMoreButton}
                          >
                            <MaterialIcons name="more-vert" size={23} color={AudioColors.secondaryText} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.emptyChapters}>
              {languages ? "ستظهر السور والقراء عند الاتصال بالإنترنت." : "Surahs and reciters will appear when you’re online."}
            </Text>
          )}
        </View>

        <Modal
          visible={actionSheetVisible}
          transparent
          animationType="slide"
          statusBarTranslucent
          onRequestClose={() => {
            setActionSheetVisible(false);
            setPlaylistPickerVisible(false);
          }}
        >
          <View style={styles.actionSheetOverlay}>
            <TouchableOpacity
              accessibilityLabel={translate(languages ? "إغلاق الخيارات" : "Close options")}
              onPress={() => {
                setActionSheetVisible(false);
                setPlaylistPickerVisible(false);
              }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.actionSheet}>
              <View style={styles.actionSheetHandle} />
              <View style={styles.actionSheetHeader}>
                <Image
                  source={listeningItem?.type === "reciter"
                    ? (listeningItem.reciter.image
                      ? { uri: listeningItem.reciter.image }
                      : (getReciterImage(listeningItem.reciter.id)
                        ? { uri: getReciterImage(listeningItem.reciter.id) }
                        : images.reciterPlaceholder))
                    : images.quranCover}
                  contentFit="cover"
                  style={styles.actionSheetCover}
                />
                <View style={styles.actionSheetInfo}>
                  <Text numberOfLines={1} style={styles.actionSheetTitle}>
                    {listeningItem
                      ? (listeningItem.type === "reciter"
                        ? (languages
                          ? listeningItem.reciter.translated_name?.name
                            || listeningItem.reciter.reciter_name
                          : listeningItem.reciter.reciter_name)
                        : getChapterDisplayName(listeningItem.chapter))
                      : ""}
                  </Text>
                  <Text numberOfLines={1} style={styles.actionSheetSubtitle}>
                    {listeningItem
                      ? (languages
                        ? getListeningTarget(listeningItem)?.reciter.translated_name?.name
                          || getListeningTarget(listeningItem)?.reciter.reciter_name
                        : getListeningTarget(listeningItem)?.reciter.reciter_name)
                      : ""}
                  </Text>
                </View>
                <TouchableOpacity
                  accessibilityLabel={translate(languages ? "إغلاق" : "Close")}
                  onPress={() => {
                    setActionSheetVisible(false);
                    setPlaylistPickerVisible(false);
                  }}
                  style={styles.actionSheetClose}
                >
                  <MaterialIcons name="close" size={22} color={AudioColors.secondaryText} />
                </TouchableOpacity>
              </View>

              {playlistPickerVisible ? (
                <View>
                  <Text style={styles.actionSheetSectionTitle}>
                    {languages ? "إضافة إلى قائمة تشغيل" : "Add to playlist"}
                  </Text>
                  <ScrollView style={styles.playlistOptions} showsVerticalScrollIndicator={false}>
                    {userPlaylists.map((playlist) => (
                      <TouchableOpacity
                        key={playlist.id}
                        accessibilityRole="button"
                        onPress={() => handleAddListeningItemToPlaylist(playlist.id)}
                        style={styles.playlistOption}
                      >
                        <MaterialIcons name="queue-music" size={22} color={Colors.blue} />
                        <Text numberOfLines={1} style={styles.playlistOptionText}>{playlist.name}</Text>
                        <Text style={styles.playlistOptionCount}>{playlist.items?.length || 0}</Text>
                      </TouchableOpacity>
                    ))}
                    {!userPlaylists.length ? (
                      <Text style={styles.playlistEmptyText}>
                        {languages ? "لم تنشئ قائمة تشغيل بعد." : "You haven’t created a playlist yet."}
                      </Text>
                    ) : null}
                  </ScrollView>
                  <TextInput
                    value={newPlaylistName}
                    onChangeText={setNewPlaylistName}
                    placeholder={languages ? "اسم قائمة جديدة" : "New playlist name"}
                    placeholderTextColor={AudioColors.mutedText}
                    maxLength={40}
                    returnKeyType="done"
                    style={styles.playlistNameInput}
                  />
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={handleCreateListeningPlaylist}
                    style={styles.createPlaylistButton}
                  >
                    <MaterialIcons name="add" size={21} color={Colors.background} />
                    <Text style={styles.createPlaylistText}>
                      {languages ? "إنشاء وإضافة" : "Create and add"}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.actionOptions}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={handleSaveListeningItem}
                    style={styles.actionOption}
                  >
                    <MaterialIcons
                      name={isListeningItemSaved ? "bookmark" : "bookmark-outline"}
                      size={24}
                      color={isListeningItemSaved ? Colors.blue : Colors.text}
                    />
                    <Text style={styles.actionOptionText}>
                      {isListeningItemSaved
                        ? (languages ? "إزالة من المحفوظات" : "Remove from saved")
                        : (languages ? "حفظ" : "Save")}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => setPlaylistPickerVisible(true)}
                    style={styles.actionOption}
                  >
                    <MaterialIcons name="playlist-add" size={24} color={Colors.text} />
                    <Text style={styles.actionOptionText}>
                      {languages ? "إضافة إلى قائمة تشغيل" : "Add to playlist"}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    disabled={isListeningItemDownloaded || isDownloading}
                    onPress={handleDownloadListeningItem}
                    style={styles.actionOption}
                  >
                    <MaterialIcons
                      name={isDownloading ? "downloading" : isListeningItemDownloaded ? "download-done" : "file-download"}
                      size={24}
                      color={isListeningItemDownloaded ? Colors.blue : Colors.text}
                    />
                    <Text style={styles.actionOptionText}>
                      {isDownloading
                        ? (languages ? "جارٍ التنزيل..." : "Downloading...")
                        : isListeningItemDownloaded
                          ? (languages ? "تم التنزيل" : "Downloaded")
                          : (languages ? "تنزيل" : "Download")}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={handlePlayListeningItem}
                    style={styles.actionOption}
                  >
                    <MaterialIcons name="play-arrow" size={24} color={Colors.text} />
                    <Text style={styles.actionOptionText}>
                      {languages ? "تشغيل" : "Play"}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </Modal>

        <View style={styles.section}>
          <View style={styles.reminderHeading}>
            <View style={styles.reminderHeadingIcon}>
              <MaterialCommunityIcons name="meditation" size={18} color={Colors.blue} />
            </View>
            <View>
              <Text style={styles.reminderTitle}>
                {languages ? "ذِكْرُ الْيَوْمِ" : checked === "fr" ? "LE DHIKR DU JOUR" : "TODAY’S DHIKR"}
              </Text>
              <Text style={styles.reminderSubtitle}>
                {languages ? "لحظة سكينة في يومك" : checked === "fr" ? "Une pause de sérénité" : "A peaceful pause in your day"}
              </Text>
            </View>
          </View>
          <ImageBackground
            source={themePalette === "plum" ? images.ramadanMoodHero : images.moodHero}
            contentFit="cover"
            imageStyle={styles.dhikrImage}
            style={styles.dhikrCard}
          >
            <LinearGradient
              colors={themePalette === "plum"
                ? ["rgba(255, 247, 250, 0.82)", "rgba(251, 232, 239, 0.94)"]
                : ["rgba(5, 18, 14, 0.66)", "rgba(5, 18, 14, 0.92)"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={translate(languages ? "افتح الأذكار" : "Open Adhkar")}
              onPress={() => router.push("/(tabs)/Adhkar")}
              style={styles.dhikrContent}
            >
              <Text style={styles.dhikrArabic}>{dhikrReminder.arabic}</Text>
              <Text style={styles.dhikrTranslation}>{dhikrTranslation}</Text>
             
            </TouchableOpacity>
          </ImageBackground>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const SectionHeading = ({ title, action, onPress, styles, rtl }) => (
  <View style={styles.sectionHeading}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {action ? (
      <TouchableOpacity accessibilityRole="button" onPress={onPress} style={styles.seeAllButton}>
        <Text style={[styles.seeAllText, { color: Colors.text }]}>{action}</Text>
        <MaterialIcons name={rtl ? "chevron-left" : "chevron-right"} size={19} color={Colors.text} />
      </TouchableOpacity>
    ) : null}
  </View>
);

const createStyles = (isLargeScreen, themePalette) => {
  const horizontalInset = isLargeScreen ? 32 : 20;
  const palette = getThemePalette(themePalette);
  return StyleSheet.create({
    screen: {  flex: 1, backgroundColor: palette.audioColors.background },
    scrollContent: { paddingBottom: 230 },
    header: {
      height: 64,
      marginTop: 50,
      paddingHorizontal: horizontalInset,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    logo: { width: isLargeScreen ? 184 : 158, height: 54 },
    headerActions: { flexDirection: "row", gap: 12 },
    headerIconButton: {
      width: 40,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 20,
      backgroundColor: AudioColors.surface,
      borderWidth: 1,
      borderColor: AudioColors.separator,
    },
    greeting: { marginTop: 12, paddingHorizontal: horizontalInset },
    greetingTitle: { color: AudioColors.secondaryText, fontSize: isLargeScreen ? 26 : 16 },
    greetingNameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    greetingName: { color: Colors.text, fontSize: isLargeScreen ? 34 : 24, fontWeight: "700" },
    greetingSubtitle: { color: AudioColors.secondaryText, fontSize: isLargeScreen ? 18 : 13, marginTop: 4 },
    dailySection: { marginTop: 25 },
    shortcutGrid: { gap: 9, marginHorizontal: horizontalInset },
    shortcutRow: { flexDirection: "row", gap: 9 },
    shortcutCard: {
      flex: 1,
      minWidth: 0,
      minHeight: 78,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 9,
      paddingVertical: 10,
      borderRadius: 17,
      borderWidth: 1,
      borderColor: AudioColors.separator,
      backgroundColor: AudioColors.surface,
    },
    tasbeehCard: { backgroundColor: AudioColors.surface, borderColor: AudioColors.separator },
    adhkarCard: { backgroundColor: AudioColors.surface, borderColor: AudioColors.separator },
    ruqyaCard: { backgroundColor: AudioColors.surface, borderColor: AudioColors.separator },
    shortcutIcon: {
      width: 38,
      height: 38,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: AudioColors.accentMuted,
    },
    shortcutCopy: { flex: 1, minWidth: 0, gap: 4 },
    shortcutTitle: { color: Colors.text, fontSize: 13, fontWeight: "700" },
    shortcutSubtitle: { color: AudioColors.secondaryText, fontSize: 10 },
    prayerSection: { marginTop: 25 },
    heroCard: {
      height: isLargeScreen ? 240 : 220,
      marginTop: 22,
      marginHorizontal: horizontalInset,
      borderRadius: 20,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: AudioColors.separator,
      backgroundColor: AudioColors.surface,
    },
    heroImage: { borderRadius: 20 },
    heroContent: { flex: 1, padding: isLargeScreen ? 26 : 15, justifyContent: "center" },
    dhikrCard: {
      minHeight: isLargeScreen ? 220 : 196,
      marginTop: 0,
      marginHorizontal: horizontalInset,
      borderRadius: 22,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: AudioColors.separator,
      backgroundColor: AudioColors.surface,
    },
    dhikrImage: { borderRadius: 22 },
    reminderHeading: {
      marginBottom: 13,
      paddingHorizontal: horizontalInset,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    reminderHeadingIcon: {
      width: 38,
      height: 38,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 13,
      backgroundColor: AudioColors.accentMuted,
    },
    reminderTitle: { color: AudioColors.text, fontSize: 15, fontWeight: "700" },
    reminderSubtitle: { color: AudioColors.secondaryText, fontSize: 11, marginTop: 3 },
    dhikrContent: {
      flex: 1,
      minHeight: isLargeScreen ? 220 : 196,
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: isLargeScreen ? 28 : 20,
      paddingVertical: 20,
    },
    dhikrArabic: {
      color: palette.audioColors.text,
      fontSize: isLargeScreen ? 32 : 27,
      fontWeight: "700",
      textAlign: "center",
      writingDirection: "rtl",
    },
    dhikrTranslation: {
      marginTop: 10,
      color: palette.audioColors.secondaryText,
      fontSize: isLargeScreen ? 16 : 14,
      lineHeight: isLargeScreen ? 24 : 21,
      textAlign: "center",
    },
    dhikrAction: { flexDirection: "row", alignItems: "center", gap: 2, marginTop: 14 },
    dhikrActionText: { color: Colors.blue, fontSize: 12, fontWeight: "700" },
    discoverBadge: {
      alignSelf: "flex-start",
      height: 28,
      paddingHorizontal: 10,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      borderRadius: 15,
      backgroundColor: AudioColors.accentMuted,
    },
    nowPlayingText: { color: Colors.blue, fontSize: 10, fontWeight: "700", letterSpacing: 0.3 },
    heroChapter: { color: Colors.text, fontSize: isLargeScreen ? 34 : 22, fontWeight: "700", marginTop: 9, marginBottom: 12, textAlign: "left", writingDirection: "ltr" },
    moodTitle: { color: Colors.text, fontSize: isLargeScreen ? 26 : 19, fontWeight: "700", marginTop: 10 },
    moodDescription: { color: AudioColors.secondaryText, fontSize: isLargeScreen ? 14 : 11, marginTop: 3 },
    moodOptions: { flexDirection: "row", gap: 8, marginTop: 11 },
    moodOption: {
      flex: 1,
      minWidth: 0,
      minHeight: 72,
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      paddingHorizontal: 5,
      borderWidth: 1,
      borderColor: themePalette === "plum" ? AudioColors.separator : "rgba(255,255,255,0.12)",
      borderRadius: 14,
      backgroundColor: themePalette === "plum" ? AudioColors.surface : "rgba(18,18,18,0.62)",
    },
    moodOptionTitle: { color: Colors.text, fontSize: isLargeScreen ? 12 : 10, fontWeight: "700" },
    moodOptionSurah: { color: AudioColors.secondaryText, fontSize: isLargeScreen ? 11 : 9 },
    section: { marginTop: isLargeScreen ? 32 : 24 },
    sectionHeading: {
      marginBottom: 13,
      paddingHorizontal: horizontalInset,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    sectionTitle: { color: Colors.text, fontSize: isLargeScreen ? 25 : 19, fontWeight: "700" },
    seeAllButton: { flexDirection: "row", alignItems: "center" },
    seeAllText: { color: Colors.blue, fontSize: 12, fontWeight: "600" },
    listeningHeading: { marginBottom: 13, paddingHorizontal: horizontalInset },
    listeningSubtitle: { color: AudioColors.secondaryText, fontSize: isLargeScreen ? 16 : 13 },
    listeningTitle: { color: Colors.text, fontSize: isLargeScreen ? 30 : 23, fontWeight: "700", marginTop: 3 },
    listeningList: { paddingHorizontal: horizontalInset, gap: 12 },
    listeningPage: { gap: 4, paddingEnd: 12 },
    listeningRow: {
      minHeight: 64,
      paddingHorizontal: 2,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: Colors.background,
    },
    listeningRowSelected: { backgroundColor: AudioColors.surface },
    listeningTrack: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center" },
    listeningCover: { width: 48, height: 48, borderRadius: 5 },
    listeningDetails: { flex: 1, minWidth: 0, paddingStart: 12 },
    listeningTrackTitle: { color: Colors.text, fontSize: isLargeScreen ? 17 : 15, fontWeight: "600" },
    selectedListeningTrackTitle: {
      color: themePalette === "plum" ? palette.audioColors.accentPressed : Colors.text,
      fontWeight: "700",
    },
    listeningTrackSubtitle: { color: AudioColors.secondaryText, fontSize: isLargeScreen ? 15 : 13, marginTop: 3 },
    listeningActions: { flexDirection: "row", alignItems: "center", marginStart: 8 },
    listeningSelected: {
      width: 19,
      height: 19,
      marginEnd: 8,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 10,
      backgroundColor: Colors.blue,
    },
    listeningMoreButton: { width: 40, height: 48, alignItems: "center", justifyContent: "center" },
    actionSheetOverlay: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: "rgba(0, 0, 0, 0.62)",
    },
    actionSheet: {
      paddingHorizontal: horizontalInset,
      paddingTop: 11,
      paddingBottom: 30,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      backgroundColor: AudioColors.surface,
    },
    actionSheetHandle: {
      alignSelf: "center",
      width: 38,
      height: 4,
      marginBottom: 18,
      borderRadius: 2,
      backgroundColor: AudioColors.mutedText,
    },
    actionSheetHeader: { flexDirection: "row", alignItems: "center", marginBottom: 18 },
    actionSheetCover: { width: 48, height: 48, borderRadius: 6 },
    actionSheetInfo: { flex: 1, minWidth: 0, paddingHorizontal: 12 },
    actionSheetTitle: { color: Colors.text, fontSize: 16, fontWeight: "700" },
    actionSheetSubtitle: { color: AudioColors.secondaryText, fontSize: 13, marginTop: 3 },
    actionSheetClose: { width: 42, height: 42, alignItems: "center", justifyContent: "center" },
    actionOptions: { gap: 2 },
    actionOption: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 16 },
    actionOptionText: { color: Colors.text, fontSize: 15 },
    actionSheetSectionTitle: { color: Colors.text, fontSize: 16, fontWeight: "700", marginBottom: 6 },
    playlistOptions: { maxHeight: 180 },
    playlistOption: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 },
    playlistOptionText: { flex: 1, color: Colors.text, fontSize: 14 },
    playlistOptionCount: { color: AudioColors.secondaryText, fontSize: 12 },
    playlistEmptyText: { color: AudioColors.secondaryText, paddingVertical: 10, fontSize: 13 },
    playlistNameInput: {
      minHeight: 48,
      marginTop: 8,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: AudioColors.separator,
      borderRadius: 10,
      color: Colors.text,
      backgroundColor: AudioColors.elevated,
    },
    createPlaylistButton: {
      minHeight: 48,
      marginTop: 10,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      borderRadius: 12,
      backgroundColor: Colors.blue,
    },
    createPlaylistText: { color: Colors.background, fontSize: 14, fontWeight: "700" },
    continueCard: {
      minHeight: isLargeScreen ? 138 : 76,
      marginHorizontal: horizontalInset,
      padding: 8,
      flexDirection: "row",
      alignItems: "center",
      borderRadius: 18,
      borderWidth: 1,
      borderColor: AudioColors.separator,
      backgroundColor: AudioColors.surface,
    },
    continueCoverWrap: {
      width: isLargeScreen ? 118 : 78,
      height: isLargeScreen ? 118 : 62,
      borderRadius: 12,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: AudioColors.separator,
    },
    continueCover: { width: "100%", height: "100%" },
    progressTrack: { position: "absolute", bottom: 0, left: 0, right: 0, height: 4, backgroundColor: AudioColors.elevated },
    progressFill: { width: "38%", height: "100%", backgroundColor: Colors.blue, borderRadius: 2 },
    continueInfo: { flex: 1, minWidth: 0, paddingHorizontal: 14 },
    continueTitle: { color: Colors.text, fontSize: isLargeScreen ? 20 : 15, fontWeight: "600" },
    continueMeta: { color: AudioColors.secondaryText, fontSize: isLargeScreen ? 15 : 12, marginTop: 3 },
    continueReciter: { color: AudioColors.secondaryText, fontSize: isLargeScreen ? 14 : 11, marginTop: 5 },
    smallPlayButton: {
      width: isLargeScreen ? 48 : 38,
      height: isLargeScreen ? 48 : 38,
      borderRadius: 24,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: themePalette === "plum" ? Colors.blue : "white",
      marginStart: 8,
    },
    emptyChapters: { color: Colors.textGray, marginHorizontal: horizontalInset },
  });
};

export default Index;
