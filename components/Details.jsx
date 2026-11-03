import { LocalizedText as Text } from "@/components/LocalizedText";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { AudioColors, Colors, getThemePalette } from "../constants/Colors";
import { fetchChapterID, fetchChapterInfo, fetchQuranpediaSurahInfo } from "../app/API/QuranApi";
import { useGlobalContext } from "../context/GlobalProvider";
import { useScrollToTop } from "../context/ScrollToTopProvider";

const Details = ({ id, languages }) => {
  const { checked, themePalette } = useGlobalContext();
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);
  const scrollRef = useRef(null);
  const handleScroll = useScrollToTop(scrollRef);
  const [chapter, setChapter] = useState(null);
  const [chapterInfo, setChapterInfo] = useState(null);
  const [quranpediaInfo, setQuranpediaInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    setChapterInfo(null);
    setQuranpediaInfo(null);

    Promise.all([
      fetchChapterID(id, checked),
      fetchChapterInfo(id, checked),
      languages ? fetchQuranpediaSurahInfo(id) : Promise.resolve(null),
    ])
      .then(([data, infoData, quranpediaData]) => {
        if (!active) return;
        if (!data?.chapter) throw new Error("Chapter details are unavailable.");
        setChapter(data.chapter);
        setChapterInfo(infoData?.chapter_info || null);
        setQuranpediaInfo(quranpediaData);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, languages, checked]);

  const isArabic = Boolean(languages);
  const revelationPlace = chapter?.revelation_place;
  const isMeccan = revelationPlace?.toLowerCase().includes("mecc") || revelationPlace === "makkah";
  const pageRange = chapter?.pages?.length === 2
    ? `${chapter.pages[0]}–${chapter.pages[1]}`
    : null;
  const quranpediaSections = [
    "introduction",
    "surah_type",
    "words_count",
    "descent",
    "ayahs_count",
    "grace",
    "prophet",
    "revelation",
    "topics",
    "purposes",
    "asmaoha",
  ]
    .map((key) => quranpediaInfo?.[key])
    .filter((item) => item?.title && item?.value)
    .map((item) => ({
      title: item.title,
      value: String(item.value).replace(/<br\s*\/?\s*>/gi, "\n").replace(/<[^>]*>/g, "").trim(),
    }))
    .filter((item) => item.value);
  const infoLanguageMatches = chapterInfo?.language_name
    ? ({
        ar: /^(ar|arabic)$/i,
        en: /^(en|english)$/i,
        fr: /^(fr|french)$/i,
      }[checked] || /^(en|english)$/i).test(chapterInfo.language_name)
    : true;
  const localizedChapterInfo = infoLanguageMatches ? chapterInfo : null;
  const infoParagraphs = (localizedChapterInfo?.text || "")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/(p|h[1-6]|li)>/gi, "\n\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const rows = [
    {
      icon: "format-list-numbered",
      label: isArabic ? "رقم السورة" : "Surah number",
      value: chapter?.id || id,
    },
    {
      icon: "menu-book",
      label: isArabic ? "عدد الآيات" : "Verses",
      value: chapter?.verses_count,
    },
    {
      icon: "auto-stories",
      label: isArabic ? "صفحات المصحف" : "Mushaf pages",
      value: pageRange,
    },
    {
      icon: "history-edu",
      label: isArabic ? "ترتيب النزول" : "Revelation order",
      value: chapter?.revelation_order,
    },
    {
      icon: "place",
      label: isArabic ? "مكان النزول" : "Revealed in",
      value: revelationPlace
        ? isArabic
          ? isMeccan ? "مكة" : "المدينة"
          : isMeccan ? "Mecca" : "Medina"
        : null,
    },
    {
      icon: "translate",
      label: isArabic ? "معنى الاسم" : "Name meaning",
      value: chapter?.translated_name?.name,
    },
  ].filter((item) => item.value !== undefined && item.value !== null && item.value !== "");

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <MaterialIcons name="info-outline" size={20} color={Colors.blue} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>{isArabic ? "دليل السورة" : "CHAPTER GUIDE"}</Text>
          <Text style={styles.title}>{isArabic ? "معلومات السورة" : "About this surah"}</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.stateContainer}>
          <ActivityIndicator color={Colors.blue} />
          <Text style={styles.stateText}>{isArabic ? "جارٍ تحميل المعلومات" : "Loading chapter details…"}</Text>
        </View>
      ) : error ? (
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>{isArabic ? "تعذر تحميل معلومات السورة." : "Chapter details could not be loaded."}</Text>
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.nameCard}>
            <View style={styles.nameCardTop}>
              <Text style={styles.nameLabel}>{isArabic ? "السورة" : "SURAH"}</Text>
              <Text style={styles.numberPill}>#{chapter?.id || id}</Text>
            </View>
            <Text style={styles.arabicName}>{chapter?.name_arabic}</Text>
            <Text style={styles.simpleName}>{chapter?.name_simple || chapter?.name_complex}</Text>
            {chapter?.translated_name?.name ? (
              <Text style={styles.translatedName}>{chapter.translated_name.name}</Text>
            ) : null}
          </View>

          <View style={styles.statsGrid}>
            {rows.map((item) => (
              <View key={item.label} style={styles.infoRow}>
                <View style={styles.rowIcon}>
                  <MaterialIcons name={item.icon} size={18} color={Colors.blue} />
                </View>
                <View style={styles.rowCopy}>
                  <Text style={styles.rowLabel}>{item.label}</Text>
                  <Text style={styles.rowValue}>{item.value}</Text>
                </View>
              </View>
            ))}
          </View>

          {!isArabic && (localizedChapterInfo?.short_text || infoParagraphs.length > 0) ? (
            <View style={styles.contextCard}>
              <Text style={styles.sectionTitle}>Chapter information</Text>
              {localizedChapterInfo.short_text ? (
                <Text style={styles.contextText}>{localizedChapterInfo.short_text}</Text>
              ) : null}
              {infoParagraphs.map((paragraph, index) => (
                <Text key={`${index}-${paragraph.slice(0, 24)}`} style={styles.contextText}>
                  {paragraph}
                </Text>
              ))}
              {localizedChapterInfo.source ? (
                <Text style={styles.sourceText}>Source: {localizedChapterInfo.source}</Text>
              ) : null}
            </View>
          ) : null}

          {isArabic && quranpediaSections.length > 0 ? (
            <View style={styles.contextCard}>
              <Text style={[styles.sectionTitle, styles.arabicText]}>معلومات إضافية من موسوعة القرآن</Text>
              {quranpediaSections.map((item, index) => (
                <View key={`${index}-${item.title}`} style={styles.pediaItem}>
                  <Text style={[styles.pediaTitle, styles.arabicText]}>{item.title}</Text>
                  <Text style={[styles.contextText, styles.arabicText]}>{item.value}</Text>
                </View>
              ))}
            </View>
          ) : null}

          

         

         
        </ScrollView>
      )}
    </View>
  );
};

const createStyles = (themePalette) => {
  const palette = getThemePalette(themePalette).audioColors;
  return StyleSheet.create({
  container: { zIndex: 99, paddingHorizontal: 16, paddingTop: 8 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: AudioColors.accentMuted,
  },
  headerText: { gap: 3 },
  eyebrow: { color: Colors.blue, fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  title: { color: Colors.text, fontSize: 20, fontWeight: "800" },
  scrollView: { paddingBottom: 800 },
  scrollContent: { gap: 12, paddingBottom: 180 },
  nameCard: {
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AudioColors.separator,
    backgroundColor: palette.surface,
    alignItems: "center",
  },
  nameCardTop: { width: "100%", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  nameLabel: { color: Colors.textGray, fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  numberPill: {
    overflow: "hidden",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    color: Colors.blue,
    backgroundColor: AudioColors.accentMuted,
    fontSize: 12,
    fontWeight: "800",
  },
  arabicName: { color: AudioColors.text, fontSize: 32, lineHeight: 48, fontWeight: "700", marginTop: 8 },
  simpleName: { color: Colors.text, fontSize: 19, fontWeight: "800", marginTop: 2 },
  translatedName: { color: Colors.textGray, fontSize: 13, marginTop: 5 },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  contextCard: {
    gap: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: AudioColors.separator,
    borderRadius: 16,
    backgroundColor: AudioColors.surface,
  },
  sectionTitle: { color: Colors.text, fontSize: 15, fontWeight: "800" },
  contextText: { color: Colors.textGray, fontSize: 13, lineHeight: 21 },
  arabicText: { textAlign: "right", writingDirection: "rtl", fontSize: 15, lineHeight: 27 },
  pediaItem: { gap: 5 },
  pediaTitle: { color: Colors.text, fontSize: 13, fontWeight: "700", textAlign: "right", writingDirection: "rtl" },
  sourceText: { color: Colors.textGray, fontSize: 11, lineHeight: 17, fontStyle: "italic" },
  infoRow: {
    width: "48%",
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.035)",
  },
  rowIcon: { width: 32, height: 32, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(214,179,106,0.12)" },
  rowCopy: { flex: 1, minWidth: 0, gap: 4 },
  rowLabel: { color: Colors.textGray, fontSize: 10, fontWeight: "600" },
  rowValue: { color: Colors.text, fontSize: 14, fontWeight: "700" },
  linkCard: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  linkPressed: { opacity: 0.75 },
  linkIcon: { width: 38, height: 38, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(214,179,106,0.12)" },
  linkCopy: { flex: 1, gap: 4 },
  linkTitle: { color: Colors.text, fontSize: 14, fontWeight: "700" },
  linkSubtitle: { color: Colors.textGray, fontSize: 11 },
  stateContainer: { minHeight: 120, alignItems: "center", justifyContent: "center", gap: 10 },
  stateText: { color: Colors.textGray, fontSize: 13, textAlign: "center" },
  });
};

export default Details;
