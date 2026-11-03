import {LocalizedText as Text, LocalizedTextInput as TextInput, LocalizedAlert as Alert} from "@/components/LocalizedText";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal, ScrollView, StatusBar, TouchableOpacity, View, useWindowDimensions, StyleSheet } from "react-native";
import Animated from "react-native-reanimated";
import { Image } from "expo-image";
import { useGlobalSearchParams } from "expo-router";
import { FlashList } from "@shopify/flash-list";
import SearchBar from "../../../components/SearchBar";
import AudioCollectionHeader from "../../../components/AudioCollectionHeader";
import { useGlobalContext } from "../../../context/GlobalProvider";
import { fetchAudio, fetchChater } from "../../API/QuranApi";
import { NewData } from "../../../constants/NewData";
import { getReciterImage } from "../../../constants/reciterArtwork";
import SuratReader from "../../../components/SuratReader";
import { getThemePalette } from "../../../constants/Colors";
import { images as appImages } from "../../../constants/images";
import TogglePlay from "../../../components/TogglePlay";
import Goback from "../../../components/Goback";
import { useAudioCollectionHeader } from "../../../hooks/useAudioCollectionHeader";

const AnimatedFlashList = Animated.createAnimatedComponent(FlashList);

const ReaderSurah = () => {
  const { width } = useWindowDimensions();

  const params = useGlobalSearchParams();
  const { arab_name, name, id } = params;
  const reciterArtworkUrl = getReciterImage(id);
  const compactArtwork = reciterArtworkUrl
    ? { uri: reciterArtworkUrl }
    : appImages.reciterPlaceholder;

  const {
    languages,
    checked,
    themePalette,
    isPlaying,
    playTrack,
    togglePlayback,
    idReader,
    setShuffle,
    shuffle,
    repeatTrack,
    toggleRepeat,
    userPlaylists,
    createUserPlaylist,
    addItemToUserPlaylist,
  } = useGlobalContext();
  const palette = getThemePalette(themePalette).audioColors;
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);

  const [searchQuery, setSearchQuery] = useState("");
  const [playlistPickerVisible, setPlaylistPickerVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [dataAudio, setDataAudio] = useState([]);
  const flashListRef = useRef(null);
  const {
    headerAnimatedStyle,
    isHeaderInteractive,
    onCollectionLayout,
    onScroll,
  } = useAudioCollectionHeader(flashListRef);
  const [chapters, setChapters] = useState([]);

  const filteredChapters = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (query.length < 2) return chapters;
    return chapters.filter((item) =>
      item.name_simple?.toLocaleLowerCase().includes(query) ||
      item.name_arabic?.includes(searchQuery.trim()) ||
      item.translated_name?.name?.toLocaleLowerCase().includes(query)
    );
  }, [chapters, searchQuery]);

  useEffect(() => {
    let isCurrent = true;
    const customReciter = NewData.recitations.find(
      (reciter) => reciter.id === Number(id) && reciter.audio_files
    );
    const audioRequest = customReciter
      ? Promise.resolve({ audio_files: customReciter.audio_files })
      : fetchAudio(id);

    Promise.all([fetchChater(checked === "fr" ? "fr" : "ar"), audioRequest])
      .then(([chapterResponse, audioResponse]) => {
        if (!isCurrent) return;
        if (chapterResponse?.chapters) setChapters(chapterResponse.chapters);
        if (audioResponse?.audio_files) setDataAudio(audioResponse.audio_files);
      })
      .catch((error) => console.error("Failed to load reciter page:", error));

    return () => {
      isCurrent = false;
    };
  }, [checked, id]);

  const playSound = useCallback((uri, trackId, chapterName, names, arabName, Id) => {
    playTrack(
      { id: Id, url: uri, title: chapters, artist: names, artistAR: arabName, chapterID: trackId },
      trackId
    );

  }, [playTrack, chapters]);

  const playAuto = useCallback((uri, trackId, chapterName, names, arabName, Id) => {
    playTrack(
      { id: Id, url: uri, title: chapters, artist: names, artistAR: arabName, chapterID: trackId },
      1
    );

  }, [playTrack, chapters]);

  const addCollectionToPlaylist = useCallback(async (playlistId) => {
    try {
      let addedCount = 0;
      for (const chapter of chapters) {
        const result = await addItemToUserPlaylist(playlistId, {
          id: `${id}-${chapter.id}`,
          chapterId: Number(chapter.id),
          chapter: chapter.name_simple,
          chapterAr: chapter.name_arabic,
          reciterId: Number(id),
          reciterName: name,
          arabName: arab_name || name,
        });
        if (result.added) addedCount += 1;
      }
      setPlaylistPickerVisible(false);
      Alert.alert(
        languages ? "تمت إضافة التلاوات" : "Collection added",
        languages
          ? `تمت إضافة ${addedCount} سورة إلى قائمة التشغيل.`
          : `Added ${addedCount} Surahs to the playlist.`
      );
    } catch (error) {
      console.error("Could not add reciter collection to playlist:", error);
      Alert.alert(
        languages ? "تعذرت إضافة المجموعة" : "Could not add collection",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    }
  }, [chapters, addItemToUserPlaylist, id, name, arab_name, languages]);

  const createPlaylistAndAddCollection = useCallback(async () => {
    if (!newPlaylistName.trim()) {
      Alert.alert(
        languages ? "اسم قائمة التشغيل" : "Playlist name",
        languages ? "أدخل اسمًا للقائمة الجديدة." : "Enter a name for the new playlist."
      );
      return;
    }
    try {
      const playlistId = await createUserPlaylist(newPlaylistName);
      if (!playlistId) return;
      setNewPlaylistName("");
      await addCollectionToPlaylist(playlistId);
    } catch (error) {
      console.error("Could not create playlist:", error);
      Alert.alert(
        languages ? "تعذر إنشاء القائمة" : "Could not create playlist",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    }
  }, [newPlaylistName, languages, createUserPlaylist, addCollectionToPlaylist]);

  const renderChapter = useCallback(({ item }) => (
    <SuratReader
      chapteID={item.id}
      id={id}
      dataAudio={dataAudio}
      reciterName={name}
      data={item}
      arab_name={arab_name}
      chapterAr={item.name_arabic}
      chapterName={item.name_simple}
      playAudio={playSound}
      languages={languages}
    />
  ), [id, dataAudio, name, arab_name, playSound, languages]);

  const renderHeader = useMemo(() => {
    const isCurrentReciterPlaying =
      isPlaying && Number(idReader) === Number(id);
    const artworkUrl = getReciterImage(id);
    const artwork = artworkUrl
      ? { uri: artworkUrl }
      : appImages.reciterPlaceholder;

    return (
      <View onLayout={onCollectionLayout}>
        <AudioCollectionHeader
          artwork={artwork}
          title={languages ? arab_name : name}
          description={
            languages
              ? "\u0627\u0644\u0645\u0635\u062d\u0641 \u0627\u0644\u0643\u0627\u0645\u0644 \u0628\u0635\u0648\u062a \u0627\u0644\u0642\u0627\u0631\u0626"
              : `The complete Quran recited by ${name}.`
          }
          creator={languages ? arab_name : name}
          stats={`114 ${languages ? "\u0633\u0648\u0631\u0629" : "Surahs"} \u00b7 Murattal`}
          isPlaying={isCurrentReciterPlaying}
          onPlay={() => {
            if (isCurrentReciterPlaying) {
              togglePlayback();
            } else {
              playAuto(dataAudio[0]?.audio_url, 1, name, name, arab_name, id);
            }
          }}
          showShuffle
          isShuffling={shuffle}
          onToggleShuffle={() => setShuffle((enabled) => !enabled)}
          showCollectionActions
          isRepeating={repeatTrack}
          onToggleRepeat={toggleRepeat}
          onAddToPlaylist={() => setPlaylistPickerVisible(true)}
        />
        <View style={styles.searchContainer}>
          <SearchBar
            title={languages ? "ابحث عن سورة" : "Search Chapter"}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            filteredData={filteredChapters}
          />
        </View>
      </View>
    );
  }, [
    id,
    languages,
    searchQuery,
    filteredChapters,
    isPlaying,
    idReader,
    dataAudio,
    name,
    arab_name,
    playAuto,
    togglePlayback,
    shuffle,
    setShuffle,
    onCollectionLayout,
    repeatTrack,
    toggleRepeat,
    styles.searchContainer,
  ]);

  return (
    <View style={styles.container}>
      <StatusBar />

      {/* Small Header */}
      <Animated.View
        pointerEvents={isHeaderInteractive ? "auto" : "none"}
        style={[styles.smallHeader, headerAnimatedStyle]}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            width: "100%",
            paddingTop: 28,
            paddingRight: languages
              ? (width >= 768 ? 100 : 72)
              : (width >= 768 ? 32 : 16),
            paddingLeft: languages
              ? 16
              : (width >= 768 ? 100 : 72),
            alignItems: "center",
            gap: 12,
          }}
        >
          <Image source={compactArtwork} style={styles.smallArtwork} contentFit="cover" />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.chapterTextSmall, { fontSize: 20 }]}>
              {languages
                ? arab_name?.length > 15
                  ? arab_name.slice(0, 15) + "..."
                  : arab_name
                : name?.length > 15
                ? name.slice(0, 15) + "..."
                : name}
            </Text>
            <Text style={{ color: palette.secondaryText, fontSize: 14 }}>
              114 {languages ? "سورة" : "Surah"}
            </Text>
          </View>

          <TogglePlay
            isPlaying={isPlaying && Number(idReader) === Number(id)}
            playAuto={playAuto}
            togglePlayback={togglePlayback}
            name={name}
            id={id}
            arab_name={arab_name}
            dataAudio={dataAudio}
          />
        </View>
      </Animated.View>

      <Goback />

      <AnimatedFlashList
        ListHeaderComponent={renderHeader}
        ref={flashListRef}
        scrollEventThrottle={16}
        onScroll={onScroll}
        contentContainerStyle={{ paddingBottom: 240 }}
        data={filteredChapters}
        estimatedItemSize={75}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderChapter}
      />

      <Modal
        visible={playlistPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPlaylistPickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.playlistModal}>
            <Text style={styles.modalTitle}>
              {languages ? "إضافة المجموعة إلى قائمة" : "Add collection to playlist"}
            </Text>
            <ScrollView style={styles.playlistList} keyboardShouldPersistTaps="handled">
              {userPlaylists.map((playlist) => (
                <TouchableOpacity
                  key={playlist.id}
                  accessibilityRole="button"
                  onPress={() => addCollectionToPlaylist(playlist.id)}
                  style={styles.playlistRow}
                >
                  <Text numberOfLines={1} style={styles.playlistName}>{playlist.name}</Text>
                  <Text style={styles.playlistCount}>{playlist.items?.length || 0}</Text>
                </TouchableOpacity>
              ))}
              {!userPlaylists.length && (
                <Text style={styles.emptyPlaylistText}>
                  {languages ? "أنشئ قائمة جديدة لإضافة السور." : "Create a playlist to save these Surahs."}
                </Text>
              )}
            </ScrollView>
            <TextInput
              value={newPlaylistName}
              onChangeText={setNewPlaylistName}
              placeholder={languages ? "اسم قائمة جديدة" : "New playlist name"}
              placeholderTextColor={palette.mutedText}
              maxLength={40}
              returnKeyType="done"
              style={styles.playlistInput}
            />
            <TouchableOpacity
              accessibilityRole="button"
              onPress={createPlaylistAndAddCollection}
              style={styles.createPlaylistButton}
            >
              <Text style={styles.createPlaylistText}>
                {languages ? "إنشاء وإضافة" : "Create and add collection"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setPlaylistPickerVisible(false)}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelText}>{languages ? "إلغاء" : "Cancel"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
};

const createStyles = (themePalette) => {
  const palette = getThemePalette(themePalette).audioColors;
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.background,
  },
  searchContainer: {
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 16,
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
  chapterTextSmall: {
    color: palette.text,
    fontSize: 20,
    fontWeight: "bold",
  },
  smallArtwork: {
    width: 42,
    height: 42,
    borderRadius: 4,
    backgroundColor: palette.artworkPlaceholder,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  playlistModal: {
    maxHeight: "80%",
    padding: 20,
    borderRadius: 20,
    backgroundColor: palette.surface,
  },
  modalTitle: {
    color: palette.text,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
  },
  playlistList: { maxHeight: 240 },
  playlistRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.separator,
  },
  playlistName: { flex: 1, color: palette.text, fontSize: 15 },
  playlistCount: { color: palette.secondaryText, fontSize: 12, marginLeft: 12 },
  emptyPlaylistText: { color: palette.secondaryText, paddingVertical: 14, fontSize: 13 },
  playlistInput: {
    marginTop: 12,
    minHeight: 46,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: palette.separator,
    borderRadius: 12,
    color: palette.text,
  },
  createPlaylistButton: {
    minHeight: 46,
    marginTop: 12,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.accent,
  },
  createPlaylistText: { color: palette.background, fontSize: 14, fontWeight: "700" },
  cancelButton: { minHeight: 42, marginTop: 4, alignItems: "center", justifyContent: "center" },
  cancelText: { color: palette.secondaryText, fontSize: 14, fontWeight: "600" },
  });
};

export default ReaderSurah;
