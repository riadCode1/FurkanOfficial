import { LocalizedText as Text } from "@/components/LocalizedText";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import Goback from "../../components/Goback";
import { getThemePalette } from "../../constants/Colors";
import { ruqyaAudios, ruqyaPassages } from "../../constants/ruqyaContent";
import { translateUiText } from "../../constants/translations";
import { useGlobalContext } from "../../context/GlobalProvider";
import { useScrollToTop } from "../../context/ScrollToTopProvider";

type Section = "written" | "audio";
type AudioPalette = ReturnType<typeof getThemePalette>["audioColors"];

const frenchVerseCache = new Map<string, string>();

async function fetchFrenchVerse(verseKey: string, signal: AbortSignal) {
  const cached = frenchVerseCache.get(verseKey);
  if (cached) return cached;

  const response = await fetch(
    `https://api.quran.com/api/v4/verses/by_key/${verseKey}?translations=136`,
    { signal },
  );
  if (!response.ok) {
    throw new Error(`Quran.com returned ${response.status} for verse ${verseKey}`);
  }

  const result = (await response.json()) as {
    verse?: {
      translations?: { resource_id: number; text: string }[];
    };
  };
  const rawText = result.verse?.translations?.find(
    (translation) => translation.resource_id === 136,
  )?.text;
  if (!rawText) {
    throw new Error(`French translation is missing for verse ${verseKey}`);
  }

  const text = rawText
    .replace(/<sup\b[^>]*>.*?<\/sup>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#39;|&apos;/gi, "’")
    .replace(/&quot;/gi, "”")
    .replace(/&amp;/gi, "&")
    .trim();
  frenchVerseCache.set(verseKey, text);
  return text;
}

function createStyles(palette: AudioPalette, isPlum: boolean) {
  const accentText = isPlum ? palette.accentPressed : palette.accent;
  const onAccent = isPlum ? "#FFFFFF" : palette.background;

  return StyleSheet.create({
    root: { flex: 1, backgroundColor: palette.background },
    heroIcon: {
      width: 56,
      height: 56,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 16,
      borderWidth: 1,
      borderColor: palette.separator,
      backgroundColor: palette.accentMuted,
    },
    eyebrow: { color: accentText, fontSize: 12, fontWeight: "700", letterSpacing: 2 },
    heading: { color: palette.text },
    secondaryText: { color: palette.secondaryText },
    sectionToggle: {
      flexDirection: "row",
      borderRadius: 16,
      borderWidth: 1,
      borderColor: palette.separator,
      backgroundColor: palette.surface,
      padding: 4,
    },
    sectionButton: { flex: 1, alignItems: "center", borderRadius: 12, paddingVertical: 12 },
    selectedSection: { backgroundColor: palette.accent },
    unselectedSection: { backgroundColor: "transparent" },
    selectedSectionText: { color: onAccent },
    unselectedSectionText: { color: palette.secondaryText },
    selectedPassage: { borderColor: palette.accent, backgroundColor: palette.accentMuted },
    unselectedPassage: { borderColor: palette.separator, backgroundColor: palette.surface },
    selectedPassageText: { color: accentText },
    unselectedPassageText: { color: palette.text },
    passageCard: {
      minHeight: 440,
      borderRadius: 28,
      borderWidth: 1,
      borderColor: palette.separator,
      backgroundColor: palette.surface,
      paddingHorizontal: 24,
      paddingTop: 24,
      paddingBottom: 20,
    },
    badge: { borderRadius: 999, backgroundColor: palette.accentMuted, paddingHorizontal: 12, paddingVertical: 6 },
    badgeText: { color: accentText },
    verseText: { color: palette.text, fontSize: 16, lineHeight: 27 },
    arabicVerse: { fontSize: 27, lineHeight: 52 },
    divider: { borderTopWidth: 1, borderTopColor: palette.separator },
    navigationButton: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 999,
      borderWidth: 1,
      borderColor: palette.separator,
      backgroundColor: palette.elevated,
    },
    footnote: { color: palette.secondaryText },
    audioRow: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: 16,
      borderWidth: 1,
      borderColor: palette.separator,
      backgroundColor: palette.surface,
      paddingHorizontal: 16,
      paddingVertical: 16,
    },
    selectedAudioRow: { borderColor: palette.accent, backgroundColor: palette.accentMuted },
    audioNumber: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 12,
      backgroundColor: palette.elevated,
    },
    selectedAudioNumber: { backgroundColor: palette.accent },
    audioNumberText: { color: accentText, fontWeight: "700" },
    selectedAudioNumberText: { color: onAccent },
    audioTitle: { color: palette.text },
    audioSubtitle: { color: palette.secondaryText },
    playButton: {
      width: 40,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 999,
      backgroundColor: palette.accent,
    },
    playIcon: { color: onAccent },
    translationState: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 18 },
    retryButton: {
      alignSelf: "center",
      borderRadius: 999,
      borderWidth: 1,
      borderColor: palette.accent,
      backgroundColor: palette.accentMuted,
      paddingHorizontal: 16,
      paddingVertical: 9,
    },
    retryText: { color: accentText, fontWeight: "700" },
  });
}

export default function RuqyaShariya() {
  const scrollRef = useRef<ScrollView>(null);
  const handleScroll = useScrollToTop(scrollRef);
  const [section, setSection] = useState<Section>("written");
  const [passageIndex, setPassageIndex] = useState(0);
  const [frenchVerses, setFrenchVerses] = useState<string[] | null>(null);
  const [isLoadingFrench, setIsLoadingFrench] = useState(false);
  const [frenchError, setFrenchError] = useState(false);
  const [retryFrenchLoad, setRetryFrenchLoad] = useState(0);
  const {
    languages,
    checked,
    themePalette,
    playRuqyaAudio,
    togglePlayback,
    currentTrackId,
    isPlaying,
  } = useGlobalContext();
  const passage = ruqyaPassages[passageIndex];
  const palette = getThemePalette(themePalette).audioColors;
  const styles = useMemo(
    () => createStyles(palette, themePalette === "plum"),
    [palette, themePalette],
  );

  useEffect(() => {
    const verseKeys = passage.verseKeys;
    const controller = new AbortController();
    let active = true;

    setFrenchVerses(null);
    setFrenchError(false);
    if (checked !== "fr" || !verseKeys?.length) {
      setIsLoadingFrench(false);
      return () => controller.abort();
    }

    setIsLoadingFrench(true);
    Promise.all(verseKeys.map((verseKey) => fetchFrenchVerse(verseKey, controller.signal)))
      .then((translations) => {
        if (active) setFrenchVerses(translations);
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof Error && error.name === "AbortError")) return;
        console.error("Failed to load the French Ruqya translation.", error);
        setFrenchError(true);
      })
      .finally(() => {
        if (active) setIsLoadingFrench(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [checked, passage, retryFrenchLoad]);

  const selectPassage = (index: number) => setPassageIndex((index + ruqyaPassages.length) % ruqyaPassages.length);

  return (
    <SafeAreaView edges={["top"]} style={styles.root}>
      <Goback onPress={() => router.back()} style={{}} />
      <ScrollView
        ref={scrollRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: 240 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-6 items-center">
          <View className="mb-3" style={styles.heroIcon}>
            <MaterialIcons name="shield-moon" size={29} color={palette.accent} />
          </View>
          <Text className="text-xs font-bold" style={styles.eyebrow}>
            {languages ? "أذكار وآيات للرقية" : "QURAN & SUPPLICATION"}
          </Text>
          <Text className="mt-1 text-center text-3xl font-extrabold" style={styles.heading}>
            {languages ? "الرقية الشرعية" : "Ruqya Shariah"}
          </Text>
          <Text className="mt-2 text-center text-sm" style={styles.secondaryText}>
            {languages ? "آيات وأذكار من القرآن والسنة" : "Verses and remembrance from the Quran and Sunnah"}
          </Text>
        </View>

        <View className="mb-5" style={styles.sectionToggle}>
          {(["written", "audio"] as const).map((item) => {
            const selected = section === item;
            return (
              <TouchableOpacity
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setSection(item)}
                className="flex-1 items-center rounded-xl py-3"
                style={[styles.sectionButton, selected ? styles.selectedSection : styles.unselectedSection]}
              >
                <Text
                  className="font-bold"
                  style={selected ? styles.selectedSectionText : styles.unselectedSectionText}
                >
                  {item === "written"
                    ? (languages ? "رقية مكتوبة" : "Written Ruqya")
                    : (languages ? "رقية صوتية" : "Audio Ruqya")}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {section === "written" ? (
          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9, paddingBottom: 16 }}>
              {ruqyaPassages.map((item, index) => {
                const selected = index === passageIndex;
                return (
                  <TouchableOpacity
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => selectPassage(index)}
                    className="rounded-full border px-4 py-2.5"
                    style={selected ? styles.selectedPassage : styles.unselectedPassage}
                  >
                    <Text
                      className="font-semibold"
                      style={selected ? styles.selectedPassageText : styles.unselectedPassageText}
                    >
                      {languages ? item.titleArabic : item.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View className="min-h-[440px]" style={styles.passageCard}>
              <View className="mb-5 flex-row items-center justify-between">
                <Text className="text-sm font-semibold" style={styles.secondaryText}>
                  {languages ? passage.titleArabic : passage.title}
                </Text>
                {!!passage.reference && (
                  <View className="rounded-full" style={styles.badge}>
                    <Text className="text-xs font-semibold" style={styles.badgeText}>
                      {passage.reference}
                    </Text>
                  </View>
                )}
              </View>
              <View className="mb-4 self-end rounded-full border" style={[styles.badge, { borderColor: palette.separator }]}>
                <Text className="text-xs font-semibold" style={styles.badgeText}>
                  {languages ? passage.repeatTextArabic : passage.repeatText}
                </Text>
              </View>
              {checked === "fr" && passage.verseKeys?.length && isLoadingFrench ? (
                <View style={styles.translationState}>
                  <ActivityIndicator color={palette.accent} />
                  <Text className="text-sm" style={styles.secondaryText}>Chargement de la traduction française…</Text>
                </View>
              ) : checked === "fr" && passage.verseKeys?.length && frenchError ? (
                <View className="items-center gap-3 py-4">
                  <Text className="text-center text-sm" style={styles.secondaryText}>
                    {translateUiText(checked, "Could not load the French Quran translation.")}
                  </Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => setRetryFrenchLoad((attempt) => attempt + 1)}
                    style={styles.retryButton}
                  >
                    <Text className="text-sm" style={styles.retryText}>
                      {translateUiText(checked, "Retry")}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <Text
                  selectable
                  className="text-center font-semibold"
                  style={[
                    styles.verseText,
                    languages && styles.arabicVerse,
                    { writingDirection: languages || (checked === "fr" && !passage.verseKeys) ? "rtl" : "auto" },
                  ]}
                >
                  {languages
                    ? passage.text
                    : checked === "fr"
                      ? passage.verseKeys?.length
                        ? frenchVerses?.join(" ")
                        : passage.text
                      : passage.englishText}
                </Text>
              )}
              {checked === "fr" && !passage.verseKeys?.length && (
                <Text className="mt-3 text-center text-xs" style={styles.secondaryText}>
                  Ce texte est une invocation en arabe, et non un verset du Coran.
                </Text>
              )}
              {checked === "fr" && frenchVerses && (
                <Text className="mt-3 text-center text-xs" style={styles.secondaryText}>
                  Traduction française : Montada Islamic Foundation (Quran.com).
                </Text>
              )}
              <View className="mt-auto flex-row items-center justify-between pt-5" style={styles.divider}>
                <TouchableOpacity
                  accessibilityLabel={languages ? "الآية السابقة" : "Previous passage"}
                  onPress={() => selectPassage(passageIndex - 1)}
                  style={styles.navigationButton}
                >
                  <MaterialIcons name="chevron-left" size={27} color={palette.text} />
                </TouchableOpacity>
                <Text className="text-sm font-medium" style={styles.secondaryText}>
                  {passageIndex + 1} / {ruqyaPassages.length}
                </Text>
                <TouchableOpacity
                  accessibilityLabel={languages ? "الآية التالية" : "Next passage"}
                  onPress={() => selectPassage(passageIndex + 1)}
                  style={styles.navigationButton}
                >
                  <MaterialIcons name="chevron-right" size={27} color={palette.text} />
                </TouchableOpacity>
              </View>
            </View>
            <Text className="mt-4 text-center text-xs leading-5" style={styles.footnote}>
              {languages ? "اقرأ الآيات بتدبر، والشفاء من الله وحده." : "Read these verses with reflection; healing comes from Allah alone."}
            </Text>
          </View>
        ) : (
          <View>
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-lg font-bold" style={styles.heading}>
                {languages ? "التلاوات" : "Recitations"}
              </Text>
              <Text className="text-xs" style={styles.secondaryText}>
                {ruqyaAudios.length} {languages ? "تلاوات" : "recordings"}
              </Text>
            </View>
            <View className="gap-3">
              {ruqyaAudios.map((audio, index) => {
                const selected = currentTrackId === `ruqya-${audio.id}`;
                const playing = selected && isPlaying;
                return (
                  <TouchableOpacity
                    key={audio.id}
                    accessibilityRole="button"
                    accessibilityLabel={translateUiText(checked, `${playing ? "Pause" : "Play"} ${audio.reciter} ruqya`)}
                    onPress={() => selected ? togglePlayback() : playRuqyaAudio(audio)}
                    className="flex-row items-center rounded-2xl border px-4 py-4"
                    style={[styles.audioRow, selected && styles.selectedAudioRow]}
                  >
                    <View
                      className="mr-3 h-11 w-11 items-center justify-center rounded-xl"
                      style={[styles.audioNumber, selected && styles.selectedAudioNumber]}
                    >
                      <Text
                        className="font-bold"
                        style={selected ? styles.selectedAudioNumberText : styles.audioNumberText}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-base font-bold" style={styles.audioTitle}>
                        {languages ? audio.reciterArabic : audio.reciter}
                      </Text>
                      <Text className="mt-1 text-xs" style={styles.audioSubtitle}>
                        {languages ? "رقية شرعية" : "Ruqya Shariah recitation"}
                      </Text>
                    </View>
                    <View style={styles.playButton}>
                      <MaterialIcons name={playing ? "pause" : "play-arrow"} size={24} color={styles.playIcon.color} />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text className="mt-4 text-center text-xs leading-5" style={styles.footnote}>
              {languages ? "يتطلب تشغيل التلاوات اتصالاً بالإنترنت." : "An internet connection is required to stream these recordings."}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
