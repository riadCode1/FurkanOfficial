import {LocalizedText as Text, LocalizedTextInput as TextInput, LocalizedAlert as Alert} from "@/components/LocalizedText";
import React, { useMemo, useState } from "react";
import { Modal, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { MaterialIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useGlobalContext } from "../context/GlobalProvider";
import { AudioColors, getThemePalette } from "../constants/Colors";
import { images } from "../constants/images";
import { downloadRecitation, getDownloadedRecitation } from "../constants/offlineDownloads";
import { getReciterImage } from "../constants/reciterArtwork";
import { fetchChapterReciter } from "../app/API/QuranApi";

const Colors = {
  get background() { return AudioColors.background; },
  get blue() { return AudioColors.accent; },
  get text() { return AudioColors.text; },
  get secondaryText() { return AudioColors.secondaryText; },
};

const ListeningItemOptions = ({
  item,
  type,
  chapters = [],
  reciters = [],
  targetChapter,
  targetReciter,
  audioUrl,
  onPlay,
}) => {
  const {
    languages,
    idReader,
    IDchapter,
    currentTrack,
    themePalette,
    playTrack,
    userPlaylists,
    createUserPlaylist,
    addItemToUserPlaylist,
  } = useGlobalContext();
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);
  const [visible, setVisible] = useState(false);
  const [playlistPickerVisible, setPlaylistPickerVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [isSaved, setIsSaved] = useState(false);
  const [isDownloaded, setIsDownloaded] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const isReciter = type === "reciter";

  const target = useMemo(() => {
    const chapterId = Number(currentTrack || IDchapter);
    const activeChapter = chapters.find((chapter) => Number(chapter.id) === chapterId);
    const selectedChapter = targetChapter || activeChapter || chapters[0] || (isReciter ? null : item);
    const activeReciter = reciters.find((reciter) => Number(reciter.id) === Number(idReader));
    const selectedReciter = targetReciter || activeReciter || reciters[0] || (isReciter ? item : null);

    if (!selectedChapter || !selectedReciter) return null;
    return { chapter: selectedChapter, reciter: selectedReciter };
  }, [
    chapters,
    currentTrack,
    IDchapter,
    idReader,
    isReciter,
    item,
    reciters,
    targetChapter,
    targetReciter,
  ]);

  const getTargetAudioUrl = async () => {
    if (!target) return null;
    if (audioUrl) return audioUrl;
    const customAudio = target.reciter.audio_files?.find(
      (audio) => Number(audio.chapter_id) === Number(target.chapter.id)
    )?.audio_url;
    if (customAudio) return customAudio;
    const response = await fetchChapterReciter(target.reciter.id, target.chapter.id);
    return response?.audio_file?.audio_url || null;
  };

  const openOptions = async () => {
    if (!target) {
      Alert.alert(
        languages ? "التلاوة غير متاحة" : "Recitation unavailable",
        languages ? "تعذر تحميل السورة أو القارئ المطلوب." : "A chapter or reciter is unavailable."
      );
      return;
    }
    setVisible(true);
    try {
      const [savedValue, downloaded] = await Promise.all([
        AsyncStorage.getItem("playList"),
        getDownloadedRecitation(target.reciter.id, target.chapter.id),
      ]);
      const savedValueParsed = JSON.parse(savedValue || "[]");
      const savedItems = Array.isArray(savedValueParsed) ? savedValueParsed : [];
      setIsSaved(savedItems.some(
        (saved) =>
          Number(saved.reciterID) === Number(target.reciter.id) &&
          Number(saved.id) === Number(target.chapter.id)
      ));
      setIsDownloaded(Boolean(downloaded));
    } catch (error) {
      console.error("Could not load recitation options:", error);
      Alert.alert(
        languages ? "تعذر تحميل الخيارات" : "Could not load options",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    }
  };

  const saveRecitation = async () => {
    if (!target) return;
    try {
      const storedValue = await AsyncStorage.getItem("playList");
      const parsedValue = JSON.parse(storedValue || "[]");
      const savedItems = Array.isArray(parsedValue) ? parsedValue : [];
      const exists = savedItems.some(
        (saved) =>
          Number(saved.reciterID) === Number(target.reciter.id) &&
          Number(saved.id) === Number(target.chapter.id)
      );
      const updatedItems = exists
        ? savedItems.filter(
          (saved) =>
            Number(saved.reciterID) !== Number(target.reciter.id) ||
            Number(saved.id) !== Number(target.chapter.id)
        )
        : [...savedItems, {
          id: String(target.chapter.id),
          chapter: target.chapter.name_simple,
          chapterAr: target.chapter.name_arabic,
          reciterName: target.reciter.reciter_name,
          reciterID: String(target.reciter.id),
          arabName: target.reciter.translated_name?.name || target.reciter.reciter_name,
        }];
      await AsyncStorage.setItem("playList", JSON.stringify(updatedItems));
      setIsSaved(!exists);
    } catch (error) {
      console.error("Could not save recitation:", error);
      Alert.alert(
        languages ? "تعذر حفظ التلاوة" : "Could not save recitation",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    }
  };

  const addToPlaylist = async (playlistId) => {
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
      setVisible(false);
    } catch (error) {
      console.error("Could not add recitation to playlist:", error);
      Alert.alert(
        languages ? "تعذر الإضافة" : "Could not add recitation",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    }
  };

  const createAndAddPlaylist = async () => {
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
        await addToPlaylist(playlistId);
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

  const playRecitation = async () => {
    if (!target) return;
    if (onPlay) {
      onPlay();
      setVisible(false);
      return;
    }
    const audioUrl = await getTargetAudioUrl();
    await playTrack(
      {
        id: Number(target.reciter.id),
        url: audioUrl || undefined,
        chapter: target.chapter.name_simple,
        titleAR: target.chapter.name_arabic,
        artist: target.reciter.reciter_name,
        artistAR: target.reciter.translated_name?.name || target.reciter.reciter_name,
        image: target.reciter.image || getReciterImage(target.reciter.id),
      },
      Number(target.chapter.id)
    );
    setVisible(false);
  };

  const download = async () => {
    if (!target || isDownloading || isDownloaded) return;
    setIsDownloading(true);
    try {
      const audioUrl = await getTargetAudioUrl();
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
      setIsDownloaded(true);
      setVisible(false);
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

  const close = () => {
    setVisible(false);
    setPlaylistPickerVisible(false);
  };

  const reciterName = languages
    ? target?.reciter.translated_name?.name
      || item.translated_name?.name
      || target?.reciter.reciter_name
      || item.reciter_name
      || ""
    : target?.reciter.reciter_name || item.reciter_name || "";
  const title = isReciter ? reciterName : (languages ? item.name_arabic : item.name_simple);
  const subtitle = isReciter
    ? (languages ? target?.chapter.name_arabic : target?.chapter.name_simple)
    : reciterName;
  const reciterArtwork = item.image || getReciterImage(item.id);
  const artwork = isReciter
    ? (reciterArtwork ? { uri: reciterArtwork } : images.reciterPlaceholder)
    : images.quranCover;
  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`${languages ? "خيارات" : "Open options for"} ${title}`}
        onPress={openOptions}
        style={styles.moreButton}
      >
        <MaterialIcons name="more-vert" size={23} color={AudioColors.secondaryText} />
      </TouchableOpacity>
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={close}
      >
        <View style={styles.overlay}>
          <TouchableOpacity
            accessibilityLabel={languages ? "إغلاق الخيارات" : "Close options"}
            onPress={close}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <Image source={artwork} contentFit="cover" style={styles.cover} />
              <View style={styles.headerText}>
                <Text numberOfLines={1} style={styles.title}>{title}</Text>
                <Text numberOfLines={1} style={styles.subtitle}>
                  {subtitle || (isReciter ? (languages ? "قارئ القرآن" : "Quran reciter") : "")}
                </Text>
              </View>
              <TouchableOpacity accessibilityLabel="Close" onPress={close} style={styles.closeButton}>
                <MaterialIcons name="close" size={22} color={Colors.secondaryText} />
              </TouchableOpacity>
            </View>
            {playlistPickerVisible ? (
              <View>
                <Text style={styles.sectionTitle}>
                  {languages ? "إضافة إلى قائمة تشغيل" : "Add to playlist"}
                </Text>
                <ScrollView style={styles.playlistList} keyboardShouldPersistTaps="handled">
                  {userPlaylists.map((playlist) => (
                    <TouchableOpacity
                      key={playlist.id}
                      accessibilityRole="button"
                      onPress={() => addToPlaylist(playlist.id)}
                      style={styles.playlistRow}
                    >
                      <MaterialIcons name="queue-music" size={22} color={Colors.blue} />
                      <Text numberOfLines={1} style={styles.playlistName}>{playlist.name}</Text>
                      <Text style={styles.playlistCount}>{playlist.items?.length || 0}</Text>
                    </TouchableOpacity>
                  ))}
                  {!userPlaylists.length ? (
                    <Text style={styles.emptyText}>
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
                  style={styles.input}
                />
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={createAndAddPlaylist}
                  style={styles.createButton}
                >
                  <MaterialIcons name="add" size={21} color={Colors.background} />
                  <Text style={styles.createButtonText}>
                    {languages ? "إنشاء وإضافة" : "Create and add"}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.options}>
                <Action
                  styles={styles}
                  icon={isSaved ? "bookmark" : "bookmark-outline"}
                  label={isSaved
                    ? (languages ? "إزالة من المحفوظات" : "Remove from saved")
                    : (languages ? "حفظ" : "Save")}
                  onPress={saveRecitation}
                  emphasized={isSaved}
                />
                <Action
                  styles={styles}
                  icon="playlist-add"
                  label={languages ? "إضافة إلى قائمة تشغيل" : "Add to playlist"}
                  onPress={() => setPlaylistPickerVisible(true)}
                />
                <Action
                  styles={styles}
                  icon={isDownloading ? "downloading" : isDownloaded ? "download-done" : "file-download"}
                  label={isDownloading
                    ? (languages ? "جارٍ التنزيل..." : "Downloading...")
                    : isDownloaded
                      ? (languages ? "تم التنزيل" : "Downloaded")
                      : (languages ? "تنزيل" : "Download")}
                  onPress={download}
                  emphasized={isDownloaded}
                  disabled={isDownloading || isDownloaded}
                />
                <Action
                  styles={styles}
                  icon="play-arrow"
                  label={languages ? "تشغيل" : "Play"}
                  onPress={playRecitation}
                />
              </View>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
};

const Action = ({ styles, icon, label, onPress, emphasized = false, disabled = false }) => (
  <TouchableOpacity
    accessibilityRole="button"
    disabled={disabled}
    onPress={onPress}
    style={styles.option}
  >
    <MaterialIcons
      name={icon}
      size={24}
      color={emphasized ? Colors.blue : Colors.text}
    />
    <Text style={[styles.optionText, disabled && styles.disabledText]}>{label}</Text>
  </TouchableOpacity>
);

const createStyles = (themePalette) => {
  const palette = getThemePalette(themePalette).audioColors;
  return StyleSheet.create({
  moreButton: { width: 44, height: 48, alignItems: "center", justifyContent: "center" },
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.62)" },
  sheet: {
    paddingHorizontal: 20,
    paddingTop: 11,
    paddingBottom: 30,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: palette.surface,
  },
  handle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    marginBottom: 18,
    borderRadius: 2,
    backgroundColor: AudioColors.mutedText,
  },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  cover: { width: 48, height: 48, borderRadius: 6 },
  headerText: { flex: 1, minWidth: 0, paddingHorizontal: 12 },
  title: { color: Colors.text, fontSize: 16, fontWeight: "700" },
  subtitle: { color: Colors.secondaryText, fontSize: 13, marginTop: 3 },
  closeButton: { width: 42, height: 42, alignItems: "center", justifyContent: "center" },
  options: { gap: 2 },
  option: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 16 },
  optionText: { color: Colors.text, fontSize: 15 },
  disabledText: { color: Colors.secondaryText },
  sectionTitle: { color: Colors.text, fontSize: 16, fontWeight: "700", marginBottom: 6 },
  playlistList: { maxHeight: 180 },
  playlistRow: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 },
  playlistName: { flex: 1, color: Colors.text, fontSize: 14 },
  playlistCount: { color: Colors.secondaryText, fontSize: 12 },
  emptyText: { color: Colors.secondaryText, paddingVertical: 10, fontSize: 13 },
  input: {
    minHeight: 48,
    marginTop: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: AudioColors.separator,
    borderRadius: 10,
    color: Colors.text,
    backgroundColor: AudioColors.elevated,
  },
  createButton: {
    minHeight: 48,
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    backgroundColor: Colors.blue,
  },
  createButtonText: { color: Colors.background, fontSize: 14, fontWeight: "700" },
  });
};

export default ListeningItemOptions;
