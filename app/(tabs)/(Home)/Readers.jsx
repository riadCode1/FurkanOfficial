import { LocalizedText as Text } from "@/components/LocalizedText";
import React, { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { TouchableOpacity, StatusBar, View, useWindowDimensions } from "react-native";
import Animated from "react-native-reanimated";
import { useLocalSearchParams } from "expo-router";
import SearchBar from "../../../components/SearchBar";
import AudioCollectionHeader from "../../../components/AudioCollectionHeader";
import { useGlobalContext } from "../../../context/GlobalProvider";
import { getThemePalette } from "../../../constants/Colors";
import Read from "../../../components/Read";
import Details from "../../../components/Details";
import Listen from "../../../components/Listen";
import { fetchSuwar } from "../../API/QuranApi";
import { NewData } from "../../../constants/NewData";
import TogglePlayReader from "../../../components/TogglePlayReader";
import Goback from "../../../components/Goback";
import { useAudioCollectionHeader } from "../../../hooks/useAudioCollectionHeader";
import { images } from "../../../constants/images";
import { Image } from "expo-image";

const Readers = () => {
  const { width } = useWindowDimensions();

  const params = useLocalSearchParams();
  const { name, Chapterid, chapter_arab } = params;

  const {
    isPlaying,
    languages,
    themePalette,
    togglePlayback,
    playTrack,
    loading,
    currentTrack,
    shuffle,
    setShuffle,
    repeatTrack,
    toggleRepeat,
  } = useGlobalContext();
  const palette = getThemePalette(themePalette).audioColors;
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);

  const [activeButton, setActiveButton] = useState("button1");
  const [searchQuery, setSearchQuery] = useState("");
  const [quranData, setQuranData] = useState([]);
  const flashListRef = useRef(null);
  const {
    headerAnimatedStyle,
    isHeaderInteractive,
    onCollectionLayout,
    onScroll,
  } = useAudioCollectionHeader(flashListRef);

  useEffect(() => {
    let isCurrent = true;
    const getReciters = async () => {
      try {
        const data = await fetchSuwar();
        const uniqueReciters = new Map();
        const processRecitations = (recitations = []) => {
          recitations.forEach((reciter) => {
            if (!reciter?.id || reciter.status === "inactive") return;
            if (!uniqueReciters.has(reciter.id)) uniqueReciters.set(reciter.id, reciter);
          });
        };
        processRecitations(data?.recitations);
        processRecitations(NewData.recitations);

        const reciters = Array.from(uniqueReciters.values())
          .filter((item) => item.id !== 8)
          .sort((a, b) => a.id - b.id)
          .map((item, index) => ({ ...item, position: index + 1 }));

        if (isCurrent) setQuranData(reciters);
      } catch (error) {
        console.error("Error fetching reciters:", error);
      }
    };
    getReciters();
    return () => { isCurrent = false; };
  }, []);

  const filteredData = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (query.length < 2) return [];
    return quranData.filter((item) =>
      item.reciter_name?.toLocaleLowerCase().includes(query) ||
      item.translated_name?.name?.toLocaleLowerCase().includes(query)
    );
  }, [quranData, searchQuery]);

  const handleButtonPress = (button) => setActiveButton(button);

  const getBackgroundColor = (button) =>
    activeButton === button ? palette.accent : "transparent";

  const playAuto = useCallback(async (reciterId, index) => {
    if (!reciterId) return;
    const selectedReciter = quranData.find((item) => item?.id === reciterId);
    playTrack(
      {
        id: reciterId,
        chapterID: Chapterid,
        chapter: name,
        chapterAr: chapter_arab,
        artist: selectedReciter?.reciter_name,
        artistAR: selectedReciter?.translated_name?.name,
        titleAR: chapter_arab,
        index,
      },
      Chapterid
    );
  }, [playTrack, quranData, Chapterid, name, chapter_arab]);
  const isCurrentChapterPlaying =
    isPlaying && Number(currentTrack) === Number(Chapterid);
  const playChapter = () => {
    if (isCurrentChapterPlaying) {
      togglePlayback();
      return;
    }
    if (quranData.length > 0) {
      playAuto(quranData[0].id, Number(Chapterid));
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar />

      {/* Small Header */}
      <Animated.View
        pointerEvents={isHeaderInteractive ? "auto" : "none"}
        style={[styles.smallHeader, headerAnimatedStyle]}
      >
        <View
          style={[
            styles.chapterSmall,
            languages && styles.chapterSmallArabic,
          ]}
        >
          <Image source={images.quranCover} style={styles.smallArtwork} contentFit="cover" />
          <View style={{ flex: 1, minWidth: 0, justifyContent: "center" }}>
            <Text style={[styles.chapterTextSmall, { fontSize: 20 }]}>
              {languages ? chapter_arab : name}
            </Text>
            <Text style={{ color: palette.secondaryText, fontSize: 14 }}>
              {Chapterid}/114 {languages ? `السورة` : "Chapter"}
            </Text>
          </View>
          <TogglePlayReader
            isPlaying={isCurrentChapterPlaying}
            togglePlayback={togglePlayback}
            onPlay={playChapter}
          />
        </View>
      </Animated.View>

      <Goback />

      <Animated.ScrollView
        ref={flashListRef}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: 150 }}
        onScroll={onScroll}
      >
        <View onLayout={onCollectionLayout}>
          <AudioCollectionHeader
            artwork={images.quranCover}
            title={languages ? chapter_arab : name}
            description={
              languages
                ? "\u0627\u0633\u062a\u0645\u0639 \u0625\u0644\u0649 \u0647\u0630\u0647 \u0627\u0644\u0633\u0648\u0631\u0629 \u0628\u0623\u0635\u0648\u0627\u062a \u0645\u062e\u062a\u0644\u0641 \u0627\u0644\u0642\u0631\u0627\u0621"
                : "Listen to this Surah in the voices of different Quran reciters."
            }
            creator={languages ? "\u0645\u062c\u0645\u0648\u0639\u0629 \u0627\u0644\u0642\u0631\u0622\u0646 \u0627\u0644\u0643\u0631\u064a\u0645" : "Quran recitations"}
            stats={`${languages ? "\u0627\u0644\u0633\u0648\u0631\u0629" : "Surah"} ${Chapterid} \u00b7 ${quranData.length} ${languages ? "\u0642\u0627\u0631\u0626" : "reciters"}`}
            isPlaying={isCurrentChapterPlaying}
            onPlay={playChapter}
            showShuffle
            isShuffling={shuffle}
            onToggleShuffle={() => setShuffle((enabled) => !enabled)}
            showRepeat
            isRepeating={repeatTrack}
            onToggleRepeat={toggleRepeat}
          />
        </View>

        {/* Button Group */}
        <View style={{ alignItems: "center", marginTop: 24 }}>
          <View
            style={[
              styles.relativeView,
              { paddingHorizontal: width > 768 ? 32 : 16 },
            ]}
          >
            <View style={styles.buttonGroup}>
              {["button1", "button2", "button3"].map((btn, i) => (
                <TouchableOpacity
                  key={i}
                  activeOpacity={0.7}
                  onPress={() => handleButtonPress(btn)}
                  style={styles.button}
                >
                  <Text style={[styles.buttonText, activeButton === btn && styles.buttonTextActive]}>
                    {languages
                      ? ["استمع", "معلومات", "اقراء"][i]
                      : ["Listen", "Info", "Read"][i]}
                  </Text>
                  <View
                    style={[
                      styles.buttonUnderline,
                      { backgroundColor: getBackgroundColor(btn) },
                    ]}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {activeButton === "button1" && (
            <SearchBar
              title={languages ? "ابحث عن قارئ" : "Search Reciter"}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              filteredData={filteredData}
            />
          )}

          <View style={{ width: width * 0.93 }}></View>
        </View>

        {activeButton === "button1" && (
          <Listen
            chapterName={name}
            chapterAr={chapter_arab}
            searchQuery={searchQuery}
            filteredData={filteredData}
            languages={languages}
            Chapterid={Chapterid}
            loading={loading}
            quranData={quranData}
            showTrackSelection
          />
        )}
        {activeButton === "button2" && (
          <Details languages={languages} id={Chapterid} />
        )}
        {activeButton === "button3" && <Read id={Chapterid} />}
      </Animated.ScrollView>

    </View>
  );
};

const createStyles = (themePalette) => {
  const palette = getThemePalette(themePalette).audioColors;
  return {
  container: { flex: 1, backgroundColor: palette.background },
  relativeView: {
    width: "100%",
    justifyContent: "center",
  },
  buttonGroup: {
    flexDirection: "row",
    width: "100%",
    padding: 4,
    borderRadius: 14,
    backgroundColor: palette.surface,
  },
  button: {
    flex: 1,
    minHeight: 42,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 11,
  },
  buttonText: { color: palette.secondaryText, fontSize: 13, fontWeight: "600" },
  buttonTextActive: { color: palette.text },
  buttonUnderline: { width: "52%", height: 2, borderRadius: 50, marginTop: 5 },
  chapterSmall: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
    paddingTop: 28,
    paddingLeft: 72,
    paddingRight: 16,
    alignItems: "center",
  },
  chapterSmallArabic: {
    paddingLeft: 16,
    paddingRight: 72,
  },
  smallArtwork: { width: 42, height: 42, borderRadius: 4, backgroundColor: palette.artworkPlaceholder },
  chapterTextSmall: {
    color: palette.text,
    fontSize: 20,
    fontWeight: "bold",
  },
  smallHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    borderBottomWidth: 1,
    borderBottomColor: palette.separator,
    height: 96,
    backgroundColor: palette.surface,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2,
  },
  };
};

export default Readers;
