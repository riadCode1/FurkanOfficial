import { LocalizedText as Text } from "@/components/LocalizedText";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Modal, Pressable, View, TouchableOpacity, BackHandler, I18nManager, useWindowDimensions, StyleSheet } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TouchableRipple } from "react-native-paper";
import TrackPlayer, { useProgress } from "react-native-track-player";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useGlobalContext } from "../context/GlobalProvider";
import Dropmenu from "./Dropmenu";
import { AudioColors, getThemePalette } from "../constants/Colors";
import { images } from "../constants/images";
import { getReciterImage } from "../constants/reciterArtwork";
import { Image } from "expo-image";
import ImageColors from "react-native-image-colors";
import MultiSlider from "@ptomasroos/react-native-multi-slider";
import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { translateUiText } from "../constants/translations";

const Colors = {
  get background() { return AudioColors.background; },
  get blue() { return AudioColors.accent; },
  get text() { return AudioColors.text; },
  get textGray() { return AudioColors.secondaryText; },
};

const Modals = ({ handleCloseBottomSheet }) => {
  const {
    setModalVisible,
    chapterId,
    reciter,
    reciterAR,
    isPlaying,
    setIsPlaying,
    languages,
    checked,
    setShuffle,
    repeatTrack,
    toggleRepeat,
    sleepTimerEndAt,
    setSleepTimer,
    arabicCH,
    playNext,
    playPrevious,
    togglePlayback,
    shuffle,
    IDchapter,
    idReader,
    modalVisible,
    isRuqya,
    themePalette,
  } = useGlobalContext();

  const styles = useMemo(() => createStyles(themePalette), [themePalette]);
  const progress = useProgress();
  const [backgroundColor, setBackgroundColor] = useState(AudioColors.background);
  const [verses, setVerses] = useState([]);
  const [versesLoading, setVersesLoading] = useState(false);
  const [versesError, setVersesError] = useState("");
  const [versesRetry, setVersesRetry] = useState(0);
  const [verseLanguage, setVerseLanguage] = useState("ar");
  const [timerNow, setTimerNow] = useState(Date.now());
  const [sleepTimerModalVisible, setSleepTimerModalVisible] = useState(false);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const chapterNumber = Number(IDchapter);
    if (isRuqya || !Number.isInteger(chapterNumber) || chapterNumber < 1 || chapterNumber > 114) {
      setVerses([]);
      setVersesLoading(false);
      setVersesError("");
      return;
    }

    const controller = new AbortController();
    setVerses([]);
    setVersesLoading(true);
    setVersesError("");

    const translationIds = verseLanguage === "en" ? "20,57" : verseLanguage === "fr" ? "31,57" : "";
    const translationQuery = translationIds ? `&translations=${translationIds}` : "";

    fetch(
      `https://api.quran.com/api/v4/verses/by_chapter/${chapterNumber}?fields=text_uthmani${translationQuery}&per_page=300`,
      { signal: controller.signal }
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Could not load this Surah's verses (${response.status}).`);
        }
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data?.verses)) {
          throw new Error("The verse data is unavailable.");
        }
        if (!controller.signal.aborted) setVerses(data.verses);
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setVersesError(error.message || "Could not load this Surah's verses.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setVersesLoading(false);
      });

    return () => controller.abort();
  }, [IDchapter, isRuqya, verseLanguage, versesRetry]);

  // Fetch dominant image color
  useEffect(() => {
    const fetchColors = async () => {
      if (isRuqya || themePalette === "plum") {
        setBackgroundColor(AudioColors.background);
        return;
      }
      const uri = getReciterImage(idReader);
      if (!uri) return;

      try {
        const result = await ImageColors.getColors(uri, {
          fallback: AudioColors.background,
          cache: true,
          key: idReader.toString(),
        });

        setBackgroundColor(
          result.platform === "android"
            ? result.dominant || AudioColors.background
            : result.background || AudioColors.background
        );
      } catch (error) {
        console.warn("Failed to fetch image colors:", error);
      }
    };
    fetchColors();
  }, [idReader, isRuqya, themePalette]);

  const handleBackPress = useCallback(() => {
    if (modalVisible) {
      setModalVisible(false);
      return true;
    }
    return false;
  }, [modalVisible, setModalVisible]);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      handleBackPress
    );
    return () => backHandler.remove();
  }, [handleBackPress]);

  useEffect(() => {
    const playListener = TrackPlayer.addEventListener("remote-play", () =>
      setIsPlaying(true)
    );
    const pauseListener = TrackPlayer.addEventListener("remote-pause", () =>
      setIsPlaying(false)
    );
    return () => {
      playListener.remove();
      pauseListener.remove();
    };
  }, [setIsPlaying]);

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const availableHeight = height - insets.top - insets.bottom;
  const imageSize = Math.min(width * (width > 700 ? 0.48 : 0.78), availableHeight * 0.36, 360);
  const controlPadding = width > 768 ? 64 : 8;
  const sleepTimerMinutes = [5, 10, 15, 30, 45, 60];
  const remainingSeconds = sleepTimerEndAt
    ? Math.max(0, Math.ceil((sleepTimerEndAt - timerNow) / 1000))
    : 0;

  useEffect(() => {
    if (!sleepTimerEndAt) return undefined;
    const timer = setInterval(() => {
      const now = Date.now();
      setTimerNow(now);
      if (now >= sleepTimerEndAt) void setSleepTimer(null);
    }, 1000);
    return () => clearInterval(timer);
  }, [sleepTimerEndAt, setSleepTimer]);

  return (
    <SafeAreaView
      style={[
        styles.container,
        {
          paddingTop: insets.top + 2,
          backgroundColor: AudioColors.background,
        },
      ]}
      edges={["bottom"]}
    >
      {isRuqya ? (
        <Image
          pointerEvents="none"
          source={images.quranCover}
          contentFit="cover"
          style={styles.backgroundArtwork}
        />
      ) : null}
      <LinearGradient
        pointerEvents="none"
        colors={[backgroundColor, AudioColors.background, AudioColors.background]}
        locations={[0, 0.42, 1]}
        style={StyleSheet.absoluteFill}
      />
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingHorizontal: width > 768 ? 32 : 16 },
        ]}
      >
        <TouchableRipple
          onPress={handleCloseBottomSheet}
          rippleColor="rgba(255, 255, 255, 0.2)"
          style={styles.backButton}
          borderless
          accessibilityLabel="Close player"
        >
          <MaterialIcons name="keyboard-arrow-down" size={28} color="white" />
        </TouchableRipple>
        <View style={styles.headerTitle}>
          <Text style={styles.nowPlayingEyebrow}>{languages ? "\u064a\u064f\u0634\u063a\u0651\u0644 \u0627\u0644\u0622\u0646" : "PLAYING FROM"}</Text>
          <Text numberOfLines={1} style={styles.nowPlayingLabel}>{languages ? reciterAR : reciter}</Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      {/* Image */}
      <View style={styles.imageContainer}>
        <View
          style={[
            styles.imageWrapper,
            { width: imageSize, height: imageSize },
          ]}
        >
          <Image
            style={styles.image}
            source={isRuqya ? images.quranCover : {
              uri:
                getReciterImage(idReader) ||
                "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRzCTMhnLo43ZCkuSoHwfvO8sj3nLMJLU9_EA&s",
            }}
            contentFit="cover"
          />
        </View>
      </View>

      {/* Progress & Info */}
      <View style={styles.progressContainer}>
        <View style={styles.trackInfoRow}>
          <View style={styles.textContainer}>
            <Text numberOfLines={1} style={[styles.chapterText, { textAlign: languages ? "right" : "left" }]}>
              {languages ? arabicCH : chapterId}
            </Text>
            <Text numberOfLines={1} style={styles.reciterText}>
              {languages ? reciterAR : reciter}
            </Text>
          </View>
          <View style={styles.menuActions}>
            <Dropmenu
              chapter={chapterId}
              reciterName={reciter}
              reciterID={idReader}
              arabName={reciterAR}
              chapterAr={arabicCH}
              chapteID={IDchapter}
            />
          </View>
        </View>

        <MultiSlider
          values={[progress.position]}
          min={0}
          max={progress.duration || 1}
          step={2}
          sliderLength={width * 0.9}
          onValuesChangeFinish={async (values) =>
            await TrackPlayer.seekTo(values[0])
          }
          selectedStyle={{ backgroundColor: AudioColors.accent }}
          unselectedStyle={{ backgroundColor: AudioColors.mutedText }}
          trackStyle={{
            height: 4,
            transform: [{ scaleX: I18nManager.isRTL ? 0.91 : 0.91 }],
          }}
          containerStyle={{
            alignItems: "center",
            justifyContent: "center",
          }}
          customMarker={() => (
            <View
              style={{
                width: 20,
                height: 20,
                top: 2,
                borderRadius: 10,
              backgroundColor: AudioColors.accent,
              }}
            />
          )}
        />

        <View style={styles.timeContainer}>
          <Text style={styles.timeText}>{formatTime(progress.position)}</Text>
          <Text style={styles.timeText}>{formatTime(progress.duration)}</Text>
        </View>

        {/* Controls */}
        <View
          style={[styles.controlsContainer, { paddingHorizontal: controlPadding }]}
        >
          {/* Shuffle */}
          <TouchableRipple
            accessibilityRole="button"
            accessibilityLabel={shuffle ? "Turn shuffle off" : "Turn shuffle on"}
            accessibilityState={{ selected: shuffle }}
            onPress={() => setShuffle((enabled) => !enabled)}
            borderless
            rippleColor="rgba(255, 255, 255, 0.3)"
            style={[
              styles.controlButton,
              { backgroundColor: "transparent" },
            ]}
          >
            <MaterialIcons name="shuffle" size={28} color={shuffle ? AudioColors.accent : AudioColors.secondaryText} />
          </TouchableRipple>

          {/* Previous */}
          <TouchableRipple
            onPress={playPrevious}
            accessibilityLabel="Previous surah"
            borderless
            rippleColor="rgba(255, 255, 255, 0.3)"
            style={styles.iconControl}
          >
            <MaterialIcons
              name={I18nManager.isRTL ? "skip-next" : "skip-previous"}
              size={38}
              color="white"
            />
          </TouchableRipple>

          {/* Play / Pause */}
          <TouchableRipple
            onPress={togglePlayback}
            borderless
            rippleColor="rgba(255, 255, 255, 0.3)"
            style={styles.playPauseButton}
          >
            {isPlaying ? (
              <MaterialIcons name="pause" size={38} color={AudioColors.background} />
            ) : (
              <MaterialIcons
                name="play-arrow"
                size={35}
                color={AudioColors.background}
              />
            )}
          </TouchableRipple>

          {/* Next */}
          <TouchableRipple
            onPress={playNext}
            accessibilityLabel="Next surah"
            borderless
            rippleColor="rgba(255, 255, 255, 0.3)"
            style={styles.iconControl}
          >
            <MaterialIcons
              name={I18nManager.isRTL ? "skip-previous" : "skip-next"}
              size={38}
              color="white"
            />
          </TouchableRipple>

          {/* Repeat */}
          <TouchableRipple
            onPress={toggleRepeat}
            accessibilityRole="button"
            accessibilityLabel={repeatTrack ? "Turn off repeat" : "Repeat current Surah"}
            accessibilityState={{ selected: repeatTrack }}
            borderless
            rippleColor="rgba(255, 255, 255, 0.3)"
            style={[
              styles.controlButton,
              { backgroundColor: "transparent" },
            ]}
          >
            <MaterialIcons name={repeatTrack ? "repeat-one" : "repeat"} size={28} color={repeatTrack ? AudioColors.accent : AudioColors.secondaryText} />
          </TouchableRipple>
        </View>
      </View>

      <View style={styles.sleepTimerRow}>
        <TouchableRipple
          accessibilityRole="button"
          accessibilityLabel={languages ? "\u0627\u062e\u062a\u064a\u0627\u0631 \u0645\u0624\u0642\u062a \u0627\u0644\u0646\u0648\u0645" : "Open sleep timer options"}
          accessibilityState={{ expanded: sleepTimerModalVisible }}
          onPress={() => setSleepTimerModalVisible(true)}
          borderless
          style={[styles.sleepTimerButton, sleepTimerEndAt && styles.sleepTimerButtonActive]}
        >
          <MaterialIcons name="timer" size={22} color={sleepTimerEndAt ? AudioColors.background : AudioColors.text} />
        </TouchableRipple>
      </View>

      <Modal
        visible={sleepTimerModalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setSleepTimerModalVisible(false)}
      >
        <View style={styles.sleepModalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={languages ? "\u0625\u063a\u0644\u0627\u0642" : "Close sleep timer options"}
            onPress={() => setSleepTimerModalVisible(false)}
            style={styles.sleepModalBackdrop}
          />
          <View style={[styles.sleepModalPanel, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.sleepModalHandle} />
            <View style={styles.sleepModalHeader}>
              <View style={styles.sleepModalTitleGroup}>
                <MaterialIcons name="timer" size={24} color={AudioColors.accent} />
                <Text style={styles.sleepModalTitle}>{languages ? "\u0645\u0624\u0642\u062a \u0627\u0644\u0646\u0648\u0645" : "Sleep timer"}</Text>
              </View>
              <TouchableRipple
                accessibilityRole="button"
                accessibilityLabel={languages ? "\u0625\u063a\u0644\u0627\u0642" : "Close"}
                onPress={() => setSleepTimerModalVisible(false)}
                borderless
                style={styles.sleepModalClose}
              >
                <MaterialIcons name="close" size={22} color={AudioColors.text} />
              </TouchableRipple>
            </View>
            <Text style={styles.sleepModalSubtitle}>
              {languages ? "\u0623\u0648\u0642\u0641 \u0627\u0644\u062a\u0634\u063a\u064a\u0644 \u0628\u0639\u062f" : "Stop playback after"}
            </Text>
            {sleepTimerMinutes.map((minutes) => {
              const selected = remainingSeconds > 0 && Math.ceil(remainingSeconds / 60) === minutes;
              const title = languages
                ? (minutes === 60 ? "\u0633\u0627\u0639\u0629 \u0648\u0627\u062d\u062f\u0629" : `${minutes} \u062f\u0642\u0627\u0626\u0642`)
                : (minutes === 60 ? "1 hour" : `${minutes} minutes`);
              return (
                <TouchableOpacity
                  key={minutes}
                  accessibilityRole="button"
                  accessibilityLabel={translateUiText(
                    checked,
                    languages
                      ? `\u0625\u064a\u0642\u0627\u0641 \u0628\u0639\u062f ${title}`
                      : `Stop after ${title}`,
                  )}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    void setSleepTimer(minutes);
                    setSleepTimerModalVisible(false);
                  }}
                  style={styles.sleepModalOption}
                >
                  <Text style={[styles.sleepModalOptionText, selected && styles.sleepModalOptionTextSelected]}>{title}</Text>
                  {selected ? <MaterialIcons name="check" size={21} color={AudioColors.accent} /> : null}
                </TouchableOpacity>
              );
            })}
            {sleepTimerEndAt ? (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  void setSleepTimer(null);
                  setSleepTimerModalVisible(false);
                }}
                style={styles.sleepModalCancel}
              >
                <Text style={styles.sleepModalCancelText}>{languages ? "\u0625\u0644\u063a\u0627\u0621 \u0627\u0644\u0645\u0624\u0642\u062a" : "Turn off timer"}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </Modal>

      {!isRuqya && (
        <View
          style={[
            styles.lyricsContainer,
            {
              backgroundColor: AudioColors.surface,
              minHeight: Math.min(height * 0.2, 160),
              maxHeight: Math.min(height * 0.3, 250),
            },
          ]}
        >
          <View style={styles.lyricsHeader}>
            <View style={styles.lyricsHeading}>
              <MaterialIcons name="menu-book" size={20} color={AudioColors.accent} />
              <Text style={styles.lyricsTitle}>
                {languages ? "\u0627\u0644\u0622\u064a\u0627\u062a" : "Lyrics"}
              </Text>
            </View>
            <View style={styles.lyricsActions}>
              {verses.length > 0 && (
                <Text style={styles.lyricsCount}>
                  {verses.length} {languages ? "\u0622\u064a\u0629" : "verses"}
                </Text>
              )}
              <View style={styles.languageSelector} accessibilityRole="tablist">
                {[
                  { key: "ar", label: "\u0639\u0631\u0628\u064a", accessibilityLabel: "Show Arabic verses" },
                  { key: "en", label: "EN", accessibilityLabel: "Show English translation" },
                  { key: "fr", label: "FR", accessibilityLabel: "Show French translation" },
                ].map((option) => (
                  <TouchableOpacity
                    key={option.key}
                    accessibilityRole="tab"
                    accessibilityLabel={option.accessibilityLabel}
                    accessibilityState={{ selected: verseLanguage === option.key }}
                    onPress={() => setVerseLanguage(option.key)}
                    style={[
                      styles.languageOption,
                      verseLanguage === option.key && styles.languageOptionSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.languageToggleText,
                        verseLanguage === option.key && styles.languageToggleTextSelected,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
          <Text numberOfLines={1} style={styles.lyricsSubtitle}>
            {languages ? arabicCH : chapterId}
          </Text>

          {versesLoading ? (
            <View style={styles.lyricsState}>
              <ActivityIndicator color={AudioColors.accent} />
              <Text style={styles.lyricsStateText}>
                {languages ? "\u062c\u0627\u0631\u064d \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0622\u064a\u0627\u062a" : "Loading verses..."}
              </Text>
            </View>
          ) : versesError ? (
            <View style={styles.lyricsState}>
              <Text style={styles.lyricsStateText}>{versesError}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setVersesRetry((retry) => retry + 1)}
                style={styles.retryButton}
              >
                <Text style={styles.retryText}>{languages ? "\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629" : "Try again"}</Text>
              </TouchableOpacity>
            </View>
          ) : verses.length === 0 ? (
            <View style={styles.lyricsState}>
              <Text style={styles.lyricsStateText}>
                {languages ? "\u0644\u0627 \u062a\u0648\u062c\u062f \u0622\u064a\u0627\u062a \u0645\u062a\u0627\u062d\u0629" : "No verses available."}
              </Text>
            </View>
          ) : (
            <BottomSheetScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.versesContent}
            >
              {verses.map((verse) => {
                const transliteration = verse.translations
                  ?.find((translation) => Number(translation.resource_id) === 57)
                  ?.text?.replace(/<[^>]*>/g, "")
                  .trim();
                const translation = verse.translations
                  ?.find((item) => Number(item.resource_id) === (verseLanguage === "en" ? 20 : 31))
                  ?.text?.replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "")
                  .replace(/<[^>]*>/g, "")
                  .trim();

                return (
                  <View
                    key={verse.id}
                    style={[
                      styles.verseRow,
                      verseLanguage === "ar" && styles.arabicVerseRow,
                    ]}
                  >
                    <View style={styles.verseContent}>
                      {verseLanguage === "ar" ? (
                        <Text style={styles.verseText}>{verse.text_uthmani}</Text>
                      ) : (
                        <>
                          <Text style={styles.verseText}>{verse.text_uthmani}</Text>
                          {transliteration ? (
                            <Text style={styles.transliterationText}>{transliteration}</Text>
                          ) : null}
                          {translation ? (
                            <Text style={styles.englishVerseText}>{translation}</Text>
                          ) : null}
                        </>
                      )}
                    </View>
                    <View style={styles.verseNumber}>
                      <Text style={styles.verseNumberText}>{verse.verse_number}</Text>
                    </View>
                  </View>
                );
              })}
            </BottomSheetScrollView>
          )}
        </View>
      )}

    </SafeAreaView>
  );
};

export default Modals;

const createStyles = (themePalette) => {
  const palette = getThemePalette(themePalette).audioColors;
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AudioColors.background,
  },
  backgroundArtwork: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.12,
  },
  header: {
    width: "100%",
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  backButton: {
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    width: 44,
    height: 44,
    backgroundColor: "transparent",
  },
  headerSpacer: { width: 44, height: 44 },
  headerTitle: { flex: 1, marginBottom: 12, minWidth: 0, alignItems: "center", paddingHorizontal: 12 },
  nowPlayingEyebrow: {
    color: AudioColors.secondaryText,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  nowPlayingLabel: {
    color: AudioColors.text,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 3,
  },
  menuActions: {
    width: 88,
    height: 44,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  imageContainer: {
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 1,
  },
  imageWrapper: {
    alignItems: "center",
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.04)",
    elevation: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
  },
  image: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  trackInfoRow: {
    width: "90%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 18,
  },
  textContainer: {
    flex: 1,
    minWidth: 0,
    alignItems: "flex-start",
    paddingEnd: 8,
  },
  chapterText: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "bold",
  },
  reciterText: {
    color: AudioColors.secondaryText,
    fontSize: 16,
    marginTop: 5,
  },
  progressContainer: {
    alignItems: "center",
    paddingTop: 4,
  },
  timeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
    width: "90%",
  },
  timeText: {
    color: Colors.textGray,
    fontSize: 12,
  },
  sleepTimerRow: {
    width: "90%",
    alignSelf: "center",
    minHeight: 42,
    marginTop: 4,
    marginBottom: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  sleepTimerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  sleepTimerButtonActive: {
    backgroundColor: AudioColors.accent,
  },
  sleepModalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sleepModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.62)",
  },
  sleepModalPanel: {
    paddingHorizontal: 22,
    paddingTop: 12,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: palette.surface,
  },
  sleepModalHandle: {
    width: 38,
    height: 4,
    alignSelf: "center",
    marginBottom: 18,
    borderRadius: 2,
    backgroundColor: AudioColors.mutedText,
  },
  sleepModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  sleepModalTitleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sleepModalTitle: {
    color: AudioColors.text,
    fontSize: 20,
    fontWeight: "700",
  },
  sleepModalClose: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  sleepModalSubtitle: {
    marginBottom: 10,
    color: AudioColors.secondaryText,
    fontSize: 14,
  },
  sleepModalOption: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  sleepModalOptionText: {
    color: AudioColors.text,
    fontSize: 16,
  },
  sleepModalOptionTextSelected: {
    color: AudioColors.accent,
    fontWeight: "700",
  },
  sleepModalCancel: {
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  sleepModalCancelText: {
    color: "#FF6B6B",
    fontSize: 15,
    fontWeight: "600",
  },
  controlsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginTop: 6,
  },
  playPauseButton: {
    backgroundColor: AudioColors.accent,
    width: 64,
    height: 64,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 90,
  },
  controlButton: {
    padding: 9,
    alignItems: "center",
    borderRadius: 50,
  },
  iconControl: {
    borderRadius: 50,
    padding: 10,
  },
  lyricsContainer: {
    width: "90%",
    flexShrink: 1,
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 18,
    paddingTop: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.separator,
    backgroundColor: AudioColors.elevated,
    overflow: "hidden",
  },
  lyricsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  lyricsActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  lyricsHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  lyricsTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  lyricsSubtitle: {
    color: Colors.textGray,
    fontSize: 12,
    marginTop: 4,
    marginBottom: 14,
  },
  lyricsCount: {
    color: Colors.textGray,
    fontSize: 11,
    fontWeight: "600",
  },
  languageSelector: {
    flexDirection: "row",
    alignItems: "center",
    padding: 2,
    borderRadius: 11,
    backgroundColor: palette.background,
  },
  languageOption: {
    minWidth: 33,
    height: 27,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
  },
  languageOptionSelected: { backgroundColor: palette.accent },
  languageToggleText: { color: palette.secondaryText, fontSize: 10, fontWeight: "700" },
  languageToggleTextSelected: { color: palette.background },
  versesContent: {
    paddingBottom: 18,
  },
  verseRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 18,
  },
  arabicVerseRow: {
    flexDirection: "row-reverse",
  },
  verseText: {
    color: palette.text,
    fontSize: 25,
    fontWeight: "600",
    lineHeight: 48,
    textAlign: "right",
    writingDirection: "rtl",
  },
  englishVerseText: {
    color: palette.text,
    fontSize: 18,
    fontWeight: "500",
    lineHeight: 30,
    textAlign: "left",
    writingDirection: "ltr",
  },
  verseContent: { flex: 1, gap: 8 },
  transliterationText: {
    color: palette.secondaryText,
    fontSize: 15,
    lineHeight: 24,
    fontStyle: "italic",
  },
  verseNumber: {
    width: 24,
    height: 24,
    marginEnd: 12,
    marginTop: 10,
    borderRadius: 12,
    backgroundColor: AudioColors.accentMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  verseNumberText: {
    color: Colors.blue,
    fontSize: 10,
    fontWeight: "600",
  },
  lyricsState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
  },
  lyricsStateText: {
    color: Colors.textGray,
    fontSize: 12,
    textAlign: "center",
    marginTop: 6,
  },
  retryButton: {
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: AudioColors.accentMuted,
  },
  retryText: {
    color: Colors.blue,
    fontSize: 12,
    fontWeight: "600",
  },
  });
};
