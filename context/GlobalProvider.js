import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  memo,
  useMemo,
  useRef,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { I18nManager } from "react-native";
import * as Expo from "expo";
import TrackPlayer, { Event, RepeatMode, State } from "react-native-track-player";
import { getReciterImage } from "../constants/reciterArtwork";
import { images } from "../constants/images";
import {
  navigateToAdjacentSurah,
  navigateToSurah,
} from "../constants/trackNavigation";
import { getDownloadedAudioUri } from "../constants/offlineDownloads";
import { resolveAudioUrl } from "../constants/audioUrl";
import { SLEEP_TIMER_STORAGE_KEY } from "../constants/sleepTimer";
import { LanguageProvider } from "../constants/languageContext";
import {
  getActiveThemePalette,
  isThemePaletteId,
  setActiveThemePalette,
} from "../constants/Colors";

const GlobalContext = createContext();
export const useGlobalContext = () => useContext(GlobalContext);
const audioUrlCache = new Map();
const LANGUAGE_STORAGE_KEY = "checked";
const THEME_STORAGE_KEY = "themePalette";

const normalizeLanguage = (value) => {
  if (value === "ar" || value === "first") return "ar";
  if (value === "fr") return "fr";
  return "en";
};

const createShuffledChapters = (excludeChapter) => {
  const chapters = Array.from({ length: 114 }, (_, index) => index + 1).filter(
    (chapter) => chapter !== excludeChapter
  );

  for (let index = chapters.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [chapters[index], chapters[randomIndex]] = [
      chapters[randomIndex],
      chapters[index],
    ];
  }

  return chapters;
};

const readUserPlaylists = async (fallback = []) => {
  const storedPlaylists = await AsyncStorage.getItem("userPlaylists");
  if (!storedPlaylists) return fallback;

  const parsedPlaylists = JSON.parse(storedPlaylists);
  return Array.isArray(parsedPlaylists)
    ? parsedPlaylists.map((playlist) => ({
        ...playlist,
        id: String(playlist.id),
        items: Array.isArray(playlist.items) ? playlist.items : [],
      }))
    : fallback;
};

const GlobalProvider = memo(function GlobalProvider({ children }) {
  // Persisted user and Quran selection state.
  const [reciter, setReciter] = useState("");
  const [IDchapter, setIDchapter] = useState(0);
  const [reciterAR, setReciterAR] = useState("");
  const [languages, setLanguages] = useState(false);
  const [idReader, setIDreader] = useState(null);
  const [chapterId, setChapterID] = useState(null);
  const [arabicCH, setArabicCH] = useState(null);
  const [checked, setChecked] = useState("en");
  const [themePalette, setThemePalette] = useState(getActiveThemePalette);

  // Audio playback state.
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrackId, setCurrentTrackId] = useState(null);
  const [shuffle, setShuffle] = useState(false);
  const [repeatTrack, setRepeatTrack] = useState(true);
  const [sleepTimerEndAt, setSleepTimerEndAt] = useState(null);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(-1);
  const [track, setTrack] = useState(null);
  const [isRuqya, setIsRuqya] = useState(false);
  const [isAdhkarAudio, setIsAdhkarAudio] = useState(false);

  // Shared UI and location state.
  const [playlist, setPlaylist] = useState([]);
  const [userPlaylists, setUserPlaylists] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [color, setColor] = useState(0);
  const [color2, setColor2] = useState(0);
  const [loading, setLoading] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const currentLocationHasChanged = useRef(false);
  const shuffleOrder = useRef([]);
  const shuffleHistory = useRef([]);
  const shuffleHistoryIndex = useRef(-1);
  const isNavigating = useRef(false);

  const persistCurrentLocation = useCallback((location) => {
    currentLocationHasChanged.current = true;
    setCurrentLocation(location);
    const storageTask = location
      ? AsyncStorage.setItem("currentLocation", JSON.stringify(location))
      : AsyncStorage.removeItem("currentLocation");
    storageTask.catch((error) => console.warn("Could not save the current location:", error));
  }, []);

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem("currentLocation")
      .then((value) => {
        if (!isMounted || currentLocationHasChanged.current || !value) return;
        const savedLocation = JSON.parse(value);
        const hasCoordinates = Number.isFinite(Number(savedLocation?.latitude))
          && Number.isFinite(Number(savedLocation?.longitude));
        const hasAddress = Boolean(savedLocation?.city && savedLocation?.country);
        if (hasCoordinates || hasAddress) setCurrentLocation(savedLocation);
      })
      .catch((error) => console.warn("Could not restore the saved location:", error));

    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem(SLEEP_TIMER_STORAGE_KEY)
      .then((value) => {
        const endAt = Number(value);
        if (isMounted && endAt > Date.now()) setSleepTimerEndAt(endAt);
      })
      .catch((error) => console.warn("Could not restore sleep timer:", error));

    return () => { isMounted = false; };
  }, []);

  const setSleepTimer = useCallback(async (minutes) => {
    try {
      if (minutes == null) {
        await AsyncStorage.removeItem(SLEEP_TIMER_STORAGE_KEY);
        setSleepTimerEndAt(null);
        return;
      }

      const endAt = Date.now() + minutes * 60_000;
      await AsyncStorage.setItem(SLEEP_TIMER_STORAGE_KEY, String(endAt));
      setSleepTimerEndAt(endAt);
    } catch (error) {
      console.warn("Could not update sleep timer:", error);
    }
  }, []);

  // Restore saved language and playback selection on app launch.
  useEffect(() => {
    const initializeState = async () => {
      try {
        const [
          savedChecked,
          savedThemePalette,
          savedReciter,
          savedChapter,
          savedIdReader,
          savedReciterAR,
          savedChapterID,
          savedChapterAr,
          savedTrack,
          savedPlaylists,
        ] = await Promise.all([
          AsyncStorage.getItem(LANGUAGE_STORAGE_KEY),
          AsyncStorage.getItem(THEME_STORAGE_KEY),
          AsyncStorage.getItem("reciter"),
          AsyncStorage.getItem("chapterId"),
          AsyncStorage.getItem("idReader"),
          AsyncStorage.getItem("reciterAR"),
          AsyncStorage.getItem("idChapter"),
          AsyncStorage.getItem("chapterAR"),
          AsyncStorage.getItem("currentTrackUrl"),
          AsyncStorage.getItem("userPlaylists"),
        ]);

        const language = normalizeLanguage(savedChecked);
        const palette = isThemePaletteId(savedThemePalette)
          ? savedThemePalette
          : "forest";
        setActiveThemePalette(palette);
        setThemePalette(palette);
        const isArabic = language === "ar";
        setChecked(language);
        setLanguages(isArabic);
        if (I18nManager.isRTL !== isArabic) {
          I18nManager.allowRTL(isArabic);
          I18nManager.forceRTL(isArabic);
          await Expo.reloadAppAsync("Applying saved language direction");
          return;
        }
        if (savedReciter) setReciter(savedReciter);
        if (savedReciterAR) setReciterAR(savedReciterAR);
        if (savedChapter) setChapterID(savedChapter);
        if (savedIdReader) {
          const reciterId = Number(savedIdReader);
          setIDreader(reciterId);
          setColor(reciterId);
        }
        if (savedChapterID) {
          const chapterNumber = Number(savedChapterID);
          setIDchapter(chapterNumber);
          setColor2(chapterNumber);
        }
        if (savedChapterAr) setArabicCH(savedChapterAr);
        if (savedTrack) setTrack(savedTrack);
        if (savedPlaylists) {
          const parsedPlaylists = JSON.parse(savedPlaylists);
          setUserPlaylists(
            Array.isArray(parsedPlaylists)
              ? parsedPlaylists.map((savedPlaylist) => ({
                  ...savedPlaylist,
                  id: String(savedPlaylist.id),
                  items: Array.isArray(savedPlaylist.items)
                    ? savedPlaylist.items
                    : [],
                }))
              : []
          );
        }
      } catch (error) {
        console.error("Error loading data from AsyncStorage:", error);
      }
    };

    initializeState();
  }, []);

  // Persist selection changes alongside their in-memory state.
  const saveCheck = useCallback(async (newName) => {
    const language = normalizeLanguage(newName);
    setChecked(language);
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  }, []);

  const changeThemePalette = useCallback(async (paletteId) => {
    if (!isThemePaletteId(paletteId)) {
      throw new Error(`Unknown theme palette: ${paletteId}`);
    }

    await AsyncStorage.setItem(THEME_STORAGE_KEY, paletteId);
    setActiveThemePalette(paletteId);
    setThemePalette(paletteId);
  }, []);

  const changeLanguage = useCallback(async (value) => {
    const language = typeof value === "boolean"
      ? (value ? "ar" : "en")
      : normalizeLanguage(value);
    const isArabic = language === "ar";
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    setChecked(language);
    setLanguages(isArabic);

    if (I18nManager.isRTL !== isArabic) {
      I18nManager.allowRTL(isArabic);
      I18nManager.forceRTL(isArabic);
      await Expo.reloadAppAsync("Applying language direction");
    }
  }, []);

  const reciterSaved = useCallback(async (newName) => {
    try {
      if (newName == null) {
        console.warn(
          "reciterSaved: Passed value is null or undefined. Skipping save."
        );
        return;
      }
      setReciter(newName);
      await AsyncStorage.setItem("reciter", newName);
    } catch (error) {
      console.error("Error saving name to AsyncStorage:", error);
    }
  }, []);

  const reciterARSaved = useCallback(async (newName) => {
    try {
      if (newName == null) {
        console.warn(
          "reciterSaved: Passed value is null or undefined. Skipping save."
        );
        return;
      }
      setReciterAR(newName);
      await AsyncStorage.setItem("reciterAR", newName);
    } catch (error) {
      console.error("Error saving name to AsyncStorage:", error);
    }
  }, []);

  const chapterSaved = useCallback(async (newName) => {
    try {
      setChapterID(newName);
      await AsyncStorage.setItem("chapterId", newName);
    } catch (error) {
      console.error("Error saving name to AsyncStorage:", error);
    }
  }, []);

  const chapterArSaved = useCallback(async (newName) => {
    try {
      setArabicCH(newName);
      await AsyncStorage.setItem("chapterAR", newName);
    } catch (error) {
      console.error("Error saving name to AsyncStorage:", error);
    }
  }, []);

  const idReciterSaved = useCallback(async (newName) => {
    try {
      setIDreader(newName);
      await AsyncStorage.setItem("idReader", String(newName));
    } catch (error) {
      console.error("Error saving name to AsyncStorage:", error);
    }
  }, []);

  const idChapterSaved = useCallback(async (newName) => {
    try {
      setIDchapter(newName);
      await AsyncStorage.setItem("idChapter", String(newName));
    } catch (error) {
      console.error("Error saving name to AsyncStorage:", error);
    }
  }, []);

  const setShuffleMode = useCallback(async (value) => {
    const nextShuffle = typeof value === "function" ? value(shuffle) : Boolean(value);
    const activeChapter = Number(currentTrack || IDchapter);

    if (nextShuffle) {
      try {
        await TrackPlayer.setRepeatMode(RepeatMode.Off);
      } catch (error) {
        console.warn("Could not turn off repeat while enabling shuffle:", error);
        return;
      }
      setRepeatTrack(false);
    }

    setShuffle(nextShuffle);
    shuffleHistory.current = [];
    shuffleHistoryIndex.current = -1;
    shuffleOrder.current = nextShuffle
      ? createShuffledChapters(activeChapter)
      : [];

    if (nextShuffle && activeChapter >= 1 && activeChapter <= 114) {
      shuffleHistory.current = [activeChapter];
      shuffleHistoryIndex.current = 0;
    }
  }, [shuffle, currentTrack, IDchapter]);

  const toggleRepeat = useCallback(async () => {
    const nextRepeatTrack = !repeatTrack;
    try {
      await TrackPlayer.setRepeatMode(
        nextRepeatTrack ? RepeatMode.Track : RepeatMode.Off
      );
      if (nextRepeatTrack) {
        setShuffle(false);
        shuffleOrder.current = [];
        shuffleHistory.current = [];
        shuffleHistoryIndex.current = -1;
      }
      setRepeatTrack(nextRepeatTrack);
    } catch (error) {
      console.warn("Could not change repeat mode:", error);
    }
  }, [repeatTrack]);

  const createUserPlaylist = useCallback(async (name) => {
    const trimmedName = name.trim();
    if (!trimmedName) return null;

    const currentPlaylists = await readUserPlaylists(userPlaylists);
    const createdPlaylist = {
      id: `${Date.now()}`,
      name: trimmedName,
      items: [],
    };
    const updatedPlaylists = [...currentPlaylists, createdPlaylist];
    setUserPlaylists(updatedPlaylists);
    await AsyncStorage.setItem("userPlaylists", JSON.stringify(updatedPlaylists));
    return createdPlaylist.id;
  }, [userPlaylists]);

  const addItemToUserPlaylist = useCallback(async (playlistId, item) => {
    let didAdd = false;
    let foundPlaylist = false;
    const currentPlaylists = await readUserPlaylists(userPlaylists);
    const updatedPlaylists = currentPlaylists.map((savedPlaylist) => {
      if (String(savedPlaylist.id) !== String(playlistId)) return savedPlaylist;
      foundPlaylist = true;

      const alreadyAdded = (savedPlaylist.items || []).some(
        (savedItem) =>
          savedItem.chapterId === item.chapterId &&
          savedItem.reciterId === item.reciterId
      );
      if (alreadyAdded) return savedPlaylist;

      didAdd = true;
      return { ...savedPlaylist, items: [...(savedPlaylist.items || []), item] };
    });

    setUserPlaylists(updatedPlaylists);
    await AsyncStorage.setItem("userPlaylists", JSON.stringify(updatedPlaylists));
    return { added: didAdd, foundPlaylist };
  }, [userPlaylists]);

  const removeItemFromUserPlaylist = useCallback(async (playlistId, itemId) => {
    const updatedPlaylists = userPlaylists.map((savedPlaylist) =>
      String(savedPlaylist.id) === String(playlistId)
        ? { ...savedPlaylist, items: savedPlaylist.items.filter((item) => item.id !== itemId) }
        : savedPlaylist
    );
    setUserPlaylists(updatedPlaylists);
    await AsyncStorage.setItem("userPlaylists", JSON.stringify(updatedPlaylists));
  }, [userPlaylists]);

  const removeUserPlaylist = useCallback(async (playlistId) => {
    const updatedPlaylists = userPlaylists.filter(
      (item) => String(item.id) !== String(playlistId)
    );
    setUserPlaylists(updatedPlaylists);
    await AsyncStorage.setItem("userPlaylists", JSON.stringify(updatedPlaylists));
  }, [userPlaylists]);

  // Resolve the audio URL for a reciter and chapter.
  const getAudio = useCallback(async (reciterId, chapterId) => {
    try {
      if (!reciterId || !chapterId) {
        console.warn("getAudio: Missing reciterId or chapterId");
        return null;
      }

      const cacheKey = `${reciterId}:${chapterId}`;
      const cachedUrl = audioUrlCache.get(cacheKey);
      if (cachedUrl) return cachedUrl;
      
      const response = await fetch(
        `https://api.quran.com/api/v4/chapter_recitations/${reciterId}/${chapterId}`
      );
      
      if (!response.ok) {
        console.error(`API error: ${response.status} ${response.statusText}`);
        return null;
      }
      
      const data = await response.json();
      const audioUrl = resolveAudioUrl(data?.audio_file?.audio_url);
      
      if (!audioUrl) {
        console.warn("No audio URL found in response");
        return null;
      }
      
      audioUrlCache.set(cacheKey, audioUrl);
      return audioUrl;
    } catch (error) {
      console.error("Error fetching audio URL:", error);
      return null;
    }
  }, []);

  // Playback actions.
  const playTrack = useCallback(async (track, index) => {
    try {
      if (!track || !track.id) {
        console.error("Invalid track object");
        return;
      }

      setColor2(index);
      setColor(track.id);
      idReciterSaved(track.id);
      setIsRuqya(false);
      setLoading(true);

      // Safely get chapter name with null checks
      const chapterName = track.title?.[index - 1]?.name_simple || track.chapter;
      const chapterNameAR = track.title?.[index - 1]?.name_arabic || track.titleAR;
      const chapterTitles = Array.isArray(track.title)
        ? track.title.map((chapter) => ({
            title: languages
              ? chapter.name_arabic || chapter.name_simple
              : chapter.name_simple || chapter.name_arabic,
            titleEnglish: chapter.name_simple,
            titleArabic: chapter.name_arabic,
          }))
        : undefined;
      
      chapterSaved(chapterName);
      chapterArSaved(chapterNameAR);
      reciterSaved(track.artist);
      reciterARSaved(track.artistAR);
      idChapterSaved(index);

      // Reciter pages already provide audio URLs. Reuse them instead of
      // making another network request before playback.
      const downloadedUri = track.url
        ? null
        : await getDownloadedAudioUri(track.id, index);
      const uri = resolveAudioUrl(track.url || downloadedUri || await getAudio(track.id, index));
      
      if (!uri) {
        console.error("Failed to get audio URL");
        return;
      }

      const tracker = {
        id: `${track.id}-${index}`,
        url: uri,
        title: languages ? chapterNameAR : chapterName,
        artist: languages ? track.artistAR : track.artist,
        artwork: track.image || getReciterImage(track.id) || images.trackPlayerIcon,
        reciterId: Number(track.id),
        chapterNumber: Number(index),
        titleEnglish: chapterName,
        titleArabic: chapterNameAR,
        artistEnglish: track.artist,
        artistArabic: track.artistAR,
        chapterTitles,
      };

      await TrackPlayer.reset();
      await TrackPlayer.add(tracker);
      await TrackPlayer.setRepeatMode(
        repeatTrack ? RepeatMode.Track : RepeatMode.Off
      );
      await TrackPlayer.play();
      void AsyncStorage.multiSet([
        ["currentTrackUrl", uri],
        ["currentTrackPosition", "0"],
      ]).catch((error) => console.error("Error saving current playback:", error));
      setCurrentTrackIndex(index);
      setTrack(uri);
      setCurrentTrack(Number(index));
      setIsPlaying(true);
      if (shuffle) {
        shuffleHistory.current = [Number(index)];
        shuffleHistoryIndex.current = 0;
        shuffleOrder.current = createShuffledChapters(Number(index));
      }
    } catch (error) {
      console.error("Error playing track:", error);
    } finally {
      setLoading(false);
    }
  }, [getAudio, idReciterSaved, chapterSaved, chapterArSaved, reciterSaved, reciterARSaved, idChapterSaved, languages, repeatTrack, shuffle]);

  const playRuqyaAudio = useCallback(async (audio) => {
    if (!audio?.url) return;
    setLoading(true);
    try {
      const audioTrack = {
        id: `ruqya-${audio.id}`,
        url: audio.url,
        title: audio.reciter,
        artist: "Ruqya Shariah",
        artwork: images.quranCover,
        chapterNumber: 1,
        titleEnglish: `Ruqya Shariah · ${audio.reciter}`,
        titleArabic: `الرقية الشرعية · ${audio.reciterArabic}`,
        artistEnglish: "Ruqya Shariah",
        artistArabic: "الرقية الشرعية",
        isRuqya: true,
      };
      await TrackPlayer.reset();
      await TrackPlayer.add(audioTrack);
      await TrackPlayer.setRepeatMode(
        repeatTrack ? RepeatMode.Track : RepeatMode.Off
      );
      await TrackPlayer.play();
      setTrack(audio.url);
      setCurrentTrackId(audioTrack.id);
      setCurrentTrackIndex(0);
      setCurrentTrack(1);
      setIsRuqya(true);
      setIsPlaying(true);
      setChapterID(audioTrack.titleEnglish);
      setArabicCH(audioTrack.titleArabic);
      setReciter("Ruqya Shariah");
      setReciterAR("الرقية الشرعية");
      await AsyncStorage.multiSet([["currentTrackUrl", audio.url], ["currentTrackPosition", "0"]]);
    } catch (error) {
      console.error("Error playing ruqya audio:", error);
    } finally {
      setLoading(false);
    }
  }, [repeatTrack]);

  const playNext = useCallback(async () => {
    if (isNavigating.current) return;
    isNavigating.current = true;
    try {
      const activeTrack = await TrackPlayer.getActiveTrack();
      if (activeTrack?.isRuqya) return;
      const fallbackTrack = {
        reciterId: idReader,
        chapterNumber: currentTrack || IDchapter,
        artist: reciter,
        artistAR: reciterAR,
        repeatTrack,
        languages,
      };

      if (shuffle) {
        const activeChapter = Number(
          activeTrack?.chapterNumber || currentTrack || IDchapter
        );
        let nextHistoryIndex = shuffleHistoryIndex.current + 1;
        let nextChapter = shuffleHistory.current[nextHistoryIndex];
        let isNewShuffleChapter = false;

        if (!nextChapter) {
          if (shuffleOrder.current.length === 0) {
            shuffleOrder.current = createShuffledChapters(activeChapter);
          }
          nextChapter = shuffleOrder.current[0];
          isNewShuffleChapter = true;
        }

        await navigateToSurah(nextChapter, fallbackTrack);
        if (isNewShuffleChapter) {
          shuffleOrder.current.shift();
          shuffleHistory.current = shuffleHistory.current.slice(
            0,
            shuffleHistoryIndex.current + 1
          );
          shuffleHistory.current.push(nextChapter);
        }
        shuffleHistoryIndex.current = nextHistoryIndex;
      } else {
        await navigateToAdjacentSurah(1, fallbackTrack);
      }
    } catch (error) {
      console.error("Error playing next track:", error);
    } finally {
      isNavigating.current = false;
    }
  }, [idReader, currentTrack, IDchapter, reciter, reciterAR, languages, repeatTrack, shuffle]);

  const playPrevious = useCallback(async () => {
    if (isNavigating.current) return;
    isNavigating.current = true;
    try {
      const activeTrack = await TrackPlayer.getActiveTrack();
      if (activeTrack?.isRuqya) return;
      const fallbackTrack = {
        reciterId: idReader,
        chapterNumber: currentTrack || IDchapter,
        artist: reciter,
        artistAR: reciterAR,
        repeatTrack,
        languages,
      };

      if (shuffle && shuffleHistoryIndex.current > 0) {
        const previousHistoryIndex = shuffleHistoryIndex.current - 1;
        await navigateToSurah(
          shuffleHistory.current[previousHistoryIndex],
          fallbackTrack
        );
        shuffleHistoryIndex.current = previousHistoryIndex;
      } else {
        await navigateToAdjacentSurah(-1, fallbackTrack);
      }
    } catch (error) {
      console.error("Error playing previous track:", error);
    } finally {
      isNavigating.current = false;
    }
  }, [idReader, currentTrack, IDchapter, reciter, reciterAR, languages, repeatTrack, shuffle]);

  const setTrackList = useCallback((trackList) => {
    setTracks(trackList);
  }, []);

  const togglePlayback = useCallback(async () => {
    if (isPlaying) {
      await TrackPlayer.pause();
    } else {
      const queue = await TrackPlayer.getQueue();

      // A force-closed app may have saved the mini-player metadata but no queue.
      if (queue.length === 0 && track) {
        const savedPosition = Number(
          await AsyncStorage.getItem("currentTrackPosition")
        ) || 0;
        await TrackPlayer.add({
          id: String(idReader ?? "restored-track"),
          url: track,
          title: languages ? arabicCH : chapterId,
          artist: languages ? reciterAR : reciter,
          artwork: getReciterImage(idReader) || images.trackPlayerIcon,
          reciterId: Number(idReader),
          chapterNumber: Number(IDchapter),
          titleEnglish: chapterId,
          titleArabic: arabicCH,
          artistEnglish: reciter,
          artistArabic: reciterAR,
        });
        if (savedPosition > 0) await TrackPlayer.seekTo(savedPosition);
      }

      await TrackPlayer.play();
    }
    setIsPlaying(!isPlaying);
  }, [
    isPlaying,
    track,
    idReader,
    IDchapter,
    languages,
    arabicCH,
    chapterId,
    reciterAR,
    reciter,
  ]);

  // Advance the current Surah when it ends, and route remote skips through the same controls.
  useEffect(() => {
    const endedListener = TrackPlayer.addEventListener(
      Event.PlaybackQueueEnded,
      async ({ track: trackIndex }) => {
        const endedTrack = await TrackPlayer.getTrack(trackIndex);
        if (
          !endedTrack?.isAdhanPreview &&
          !endedTrack?.isAdhkarAudio &&
          !repeatTrack
        ) {
          void playNext();
        }
      }
    );
    const remoteNextListener = TrackPlayer.addEventListener(
      Event.RemoteNext,
      async () => {
        const activeTrack = await TrackPlayer.getActiveTrack();
        if (!activeTrack?.isAdhkarAudio) void playNext();
      }
    );
    const remotePreviousListener = TrackPlayer.addEventListener(
      Event.RemotePrevious,
      async () => {
        const activeTrack = await TrackPlayer.getActiveTrack();
        if (!activeTrack?.isAdhkarAudio) void playPrevious();
      }
    );
    const playbackStateListener = TrackPlayer.addEventListener(
      Event.PlaybackState,
      ({ state }) => setIsPlaying(state === State.Playing)
    );
    const playbackErrorListener = TrackPlayer.addEventListener(
      Event.PlaybackError,
      async ({ code, message }) => {
        const activeTrack = await TrackPlayer.getActiveTrack().catch(() => null);
        console.error("Audio playback failed:", {
          code,
          message,
          trackId: activeTrack?.id,
          url: activeTrack?.url,
        });
        setIsPlaying(false);
      }
    );
    const activeTrackListener = TrackPlayer.addEventListener(
      Event.PlaybackActiveTrackChanged,
      async ({ track: activeTrack, index }) => {
        if (!activeTrack) {
          setIsAdhkarAudio(false);
          setIsRuqya(false);
          return;
        }

        if (activeTrack.isAdhkarAudio) {
          setIsAdhkarAudio(true);
          setIsRuqya(false);
          setIsPlaying(true);
          return;
        }

        setIsAdhkarAudio(false);
        const chapterNumber = Number(activeTrack?.chapterNumber);
        if (!chapterNumber) return;

        if (activeTrack.isRuqya) {
          setIsRuqya(true);
          setCurrentTrack(chapterNumber);
          setCurrentTrackIndex(index ?? 0);
          setCurrentTrackId(activeTrack.id);
          setTrack(activeTrack.url);
          setIsPlaying(true);
          setChapterID(activeTrack.titleEnglish || activeTrack.title);
          setArabicCH(activeTrack.titleArabic || activeTrack.title);
          setReciter(activeTrack.artistEnglish || activeTrack.artist);
          setReciterAR(activeTrack.artistArabic || activeTrack.artist);
          await AsyncStorage.multiSet([["currentTrackUrl", activeTrack.url], ["currentTrackPosition", "0"]]);
          return;
        }
        setIsRuqya(false);

        setCurrentTrack(chapterNumber);
        setCurrentTrackIndex(index ?? chapterNumber - 1);
        setTrack(activeTrack.url);
        setCurrentTrackId(activeTrack.id);
        setIsPlaying(true);
        if (activeTrack.reciterId) {
          setColor(activeTrack.reciterId);
          idReciterSaved(activeTrack.reciterId);
        }
        setColor2(chapterNumber);
        await AsyncStorage.setItem("currentTrackUrl", activeTrack.url);
        await idChapterSaved(chapterNumber);
        await AsyncStorage.setItem("currentTrackPosition", "0");
        await chapterSaved(activeTrack.titleEnglish || activeTrack.title);
        if (activeTrack.titleArabic) await chapterArSaved(activeTrack.titleArabic);
        if (activeTrack.artistEnglish || activeTrack.artist) {
          await reciterSaved(activeTrack.artistEnglish || activeTrack.artist);
        }
        if (activeTrack.artistArabic) await reciterARSaved(activeTrack.artistArabic);
      }
    );

    return () => {
      endedListener.remove();
      remoteNextListener.remove();
      remotePreviousListener.remove();
      playbackStateListener.remove();
      playbackErrorListener.remove();
      activeTrackListener.remove();
    };
  }, [
    repeatTrack,
    playNext,
    playPrevious,
    idReciterSaved,
    idChapterSaved,
    chapterSaved,
    chapterArSaved,
    reciterSaved,
    reciterARSaved,
    setColor,
    setColor2,
  ]);

  // Preserve the existing flat context API for current screen consumers.
  const contextValue = useMemo(() => ({
    reciter,
    setReciter: reciterSaved,
    currentTrackId,
    setCurrentTrackId,
    reciterAR,
    setReciterAR,
    idReader,
    setIDreader: idReciterSaved,
    languages,
    setLanguages: changeLanguage,
    chapterId,
    setChapterID: chapterSaved,
    modalVisible,
    setModalVisible,
    arabicCH,
    setArabicCH,
    saveCheck,
    checked,
    themePalette,
    setThemePalette: changeThemePalette,
    playlist,
    setPlaylist,
    userPlaylists,
    createUserPlaylist,
    addItemToUserPlaylist,
    removeItemFromUserPlaylist,
    removeUserPlaylist,
    IDchapter,
    setIDchapter,
    shuffle,
    setShuffle: setShuffleMode,
    repeatTrack,
    toggleRepeat,
    sleepTimerEndAt,
    setSleepTimer,
    togglePlayback,
    currentTrack,
    tracks,
    currentTrackIndex,
    playTrack,
    playRuqyaAudio,
    playNext,
    playPrevious,
    setTrackList,
    isPlaying,
    isRuqya,
    isAdhkarAudio,
    setIsPlaying,
    color,
    setColor,
    color2,
    setColor2,
    loading,
    setLoading,
    track,
    setTrack,
    currentLocation,
    setCurrentLocation: persistCurrentLocation,
  }), [
    reciter, reciterSaved, currentTrackId, reciterAR, idReader,
    idReciterSaved, languages, changeLanguage, chapterId, chapterSaved, modalVisible, arabicCH,
    saveCheck, checked, themePalette, changeThemePalette, playlist, userPlaylists, createUserPlaylist,
    addItemToUserPlaylist, removeItemFromUserPlaylist, removeUserPlaylist,
    IDchapter, shuffle, setShuffleMode, repeatTrack, toggleRepeat, sleepTimerEndAt, setSleepTimer, togglePlayback, currentTrack,
    tracks, currentTrackIndex, playTrack, playRuqyaAudio, playNext, playPrevious, setTrackList,
    isPlaying, isRuqya, color, color2, loading, track, currentLocation, persistCurrentLocation,
  ]);

  return (
    <LanguageProvider language={checked}>
      <GlobalContext.Provider value={contextValue}>
        {children}
      </GlobalContext.Provider>
    </LanguageProvider>
  );
});

export default GlobalProvider;
