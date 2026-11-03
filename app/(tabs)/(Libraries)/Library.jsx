import {LocalizedText as Text, LocalizedTextInput as TextInput, LocalizedAlert as Alert} from "@/components/LocalizedText";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Modal, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useIsFocused } from "@react-navigation/native";
import PlayList from "../../../components/PlayList";
import { AudioColors, getThemePalette } from "../../../constants/Colors";
import { images } from "../../../constants/images";
import { useGlobalContext } from "../../../context/GlobalProvider";
import { useScrollToTop } from "../../../context/ScrollToTopProvider";
import {
  getOfflineRecitations,
  removeOfflineRecitation,
} from "../../../constants/offlineDownloads";
import { getReciterImage } from "../../../constants/reciterArtwork";
import { isTrackSelected } from "../../../constants/trackSelection";
import { translateUiText } from "../../../constants/translations";

const Colors = {
  get background() { return AudioColors.background; },
  get barbottom() { return AudioColors.elevated; },
  get blue() { return AudioColors.accent; },
  get text() { return AudioColors.text; },
  get textGray() { return AudioColors.secondaryText; },
};

const Library = () => {
  const scrollRef = useRef(null);
  const handleScroll = useScrollToTop(scrollRef);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [playlistToDelete, setPlaylistToDelete] = useState(null);
  const [playlistName, setPlaylistName] = useState("");
  const [offlineRecitations, setOfflineRecitations] = useState([]);
  const isFocused = useIsFocused();
  const { languages, checked, themePalette, userPlaylists, createUserPlaylist, removeUserPlaylist, playTrack, color, color2 } = useGlobalContext();
  const audioPalette = getThemePalette(themePalette).audioColors;
  const featureCardColors = themePalette === "plum"
    ? [audioPalette.surface, audioPalette.elevated, audioPalette.surface]
    : ["#19271F", "#1C1C1C", "#132019"];
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);

  useEffect(() => {
    if (!isFocused) return;
    getOfflineRecitations()
      .then(setOfflineRecitations)
      .catch((error) => console.error("Could not load offline recitations:", error));
  }, [isFocused]);

  const handlePlayOffline = (item) => {
    playTrack(
      {
        id: Number(item.reciterId),
        url: item.localUri,
        chapter: item.chapterName,
        titleAR: item.chapterArabic,
        artist: item.reciterName,
        artistAR: item.reciterArabic,
      },
      Number(item.chapterId)
    );
  };

  const handleRemoveOffline = async (item) => {
    try {
      await removeOfflineRecitation(item.id);
      setOfflineRecitations((saved) => saved.filter((entry) => entry.id !== item.id));
    } catch (error) {
      console.error("Could not remove offline recitation:", error);
      Alert.alert("Could not remove download", "Please try again.");
    }
  };

  const handleDeletePlaylist = async () => {
    if (!playlistToDelete) return;
    await removeUserPlaylist(playlistToDelete.id);
    setPlaylistToDelete(null);
  };

  const handleCreatePlaylist = async () => {
    if (!playlistName.trim()) {
      Alert.alert(
        languages ? "سمِّ قائمة التشغيل" : "Name your playlist",
        languages ? "أدخل اسمًا قبل إنشاء قائمة التشغيل." : "Enter a name before creating the playlist.",
      );
      return;
    }

    await createUserPlaylist(playlistName);
    setPlaylistName("");
    setCreateModalVisible(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        ref={scrollRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.pageContent}
        contentContainerStyle={styles.pageContentContent}
        showsVerticalScrollIndicator={false}
      >
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>{languages ? "مجموعتك" : "YOUR COLLECTION"}</Text>
          <Text style={styles.title}>{languages ? "المكتبة" : "Your Library"}</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={languages ? "إنشاء قائمة تشغيل" : "Create playlist"}
          onPress={() => setCreateModalVisible(true)}
          style={styles.createButton}
        >
          <MaterialIcons name="add" size={23} color={Colors.background} />
        </TouchableOpacity>
      </View>

      <LinearGradient
        colors={featureCardColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.featureCard}
      >
        <View style={styles.featureIcon}>
          <MaterialIcons name="queue-music" size={26} color={Colors.blue} />
        </View>
        <View style={styles.featureCopy}>
          <Text style={styles.featureTitle}>{languages ? "أنشئ قائمة التشغيل الخاصة بك" : "Create your own playlist"}</Text>
          <Text style={styles.featureSubtitle}>{languages ? "اجمع التلاوات التي تحبها في مكان واحد." : "Keep the recitations you love together."}</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={languages ? "إنشاء قائمة تشغيل" : "Create a playlist"}
          onPress={() => setCreateModalVisible(true)}
          style={styles.featureAction}
        >
          <MaterialIcons name="arrow-forward" size={20} color={Colors.background} />
        </TouchableOpacity>
      </LinearGradient>

      <View style={styles.sectionHeading}>
        <View>
          <Text style={styles.sectionTitle}>{languages ? "قوائم التشغيل" : "Your playlists"}</Text>
          <Text style={styles.sectionSubtitle}>{languages ? "مخصصة للاستماع إليها" : "Made for your listening"}</Text>
        </View>
        <View style={styles.countPill}>
          <Text style={styles.countText}>{userPlaylists.length}</Text>
        </View>
      </View>

      {userPlaylists.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.playlistList}
        >
          {userPlaylists.map((playlist) => (
            <View
              key={playlist.id}
              style={styles.playlistCard}
            >
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={translateUiText(checked, `Open ${playlist.name}`)}
                onPress={() =>
                  router.push({
                    pathname: "/(tabs)/(Libraries)/[playlistId]",
                    params: { playlistId: playlist.id },
                  })
                }
              >
              <View style={styles.coverWrap}>
                <Image source={images.quranCover} contentFit="cover" style={styles.cover} />
                <LinearGradient
                  pointerEvents="none"
                  colors={["transparent", "rgba(18, 18, 18, 0.86)"]}
                  style={styles.coverShade}
                />
                <View style={styles.coverIcon}>
                  <MaterialIcons name="queue-music" size={21} color={Colors.blue} />
                </View>
              </View>
              <Text numberOfLines={1} style={styles.playlistName}>{playlist.name}</Text>
              <Text style={styles.playlistCount}>{playlist.items.length} {languages ? "تلاوات" : "recitations"}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={translateUiText(
                  checked,
                  languages ? `حذف ${playlist.name}` : `Delete ${playlist.name}`,
                )}
                onPress={() => setPlaylistToDelete(playlist)}
                style={styles.deletePlaylistButton}
              >
                <MaterialIcons name="delete-outline" size={19} color={Colors.textGray} />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      ) : (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setCreateModalVisible(true)}
          style={styles.emptyPlaylist}
        >
          <View style={styles.emptyIcon}>
            <MaterialIcons name="add" size={22} color={Colors.blue} />
          </View>
          <View style={styles.emptyTextWrap}>
            <Text style={styles.emptyTitle}>{languages ? "ابدأ بقائمة تشغيل جديدة" : "Start with a new playlist"}</Text>
            <Text style={styles.emptyHint}>{languages ? "أضف السور والقراء أثناء الاستماع." : "Add chapters and reciters as you listen."}</Text>
          </View>
          <MaterialIcons name="chevron-right" size={22} color={Colors.textGray} />
        </TouchableOpacity>
      )}

      <View style={styles.savedHeading}>
        <View>
        <Text style={styles.sectionTitle}>{languages ? "التنزيلات" : "Downloads"}</Text>
          <Text style={styles.sectionSubtitle}>{languages ? "استمع دون اتصال بالإنترنت" : "Listen without an internet connection"}</Text>
        </View>
        <View style={styles.countPill}>
          <Text style={styles.countText}>{offlineRecitations.length}</Text>
        </View>
      </View>
      <View style={styles.downloadList}>
        {offlineRecitations.length ? offlineRecitations.map((item) => (
          <View
            key={item.id}
            style={[
              styles.downloadItem,
              isTrackSelected(color, color2, item.reciterId, item.chapterId) && styles.downloadItemSelected,
            ]}
          >
            <Image
              source={{ uri: getReciterImage(item.reciterId) || undefined }}
              contentFit="cover"
              style={styles.downloadArtwork}
            />
            <View style={styles.downloadInfo}>
              <Text numberOfLines={1} style={styles.downloadChapter}>
                {languages ? item.chapterArabic : item.chapterName}
              </Text>
              <Text numberOfLines={1} style={styles.downloadReciter}>
                {languages ? item.reciterArabic : item.reciterName}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Play ${item.chapterName} offline`}
              onPress={() => handlePlayOffline(item)}
              style={styles.downloadAction}
            >
              <MaterialIcons name="play-arrow" size={23} color={Colors.blue} />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Remove ${item.chapterName} download`}
              onPress={() => handleRemoveOffline(item)}
              style={styles.downloadAction}
            >
              <MaterialIcons name="delete-outline" size={21} color={Colors.textGray} />
            </TouchableOpacity>
          </View>
        )) : (
          <Text style={styles.emptyDownloads}>
            {languages ? "لم يتم تنزيل أي سورة بعد." : "No Surahs downloaded yet. Download one from a reciter’s Surah list."}
          </Text>
        )}
      </View>

      <View style={styles.savedHeading}>
        <View>
          <Text style={styles.sectionTitle}>{languages ? String.fromCharCode(0x0627, 0x0644, 0x0645, 0x062D, 0x0641, 0x0648, 0x0638, 0x0627, 0x062A) : "Saved recitations"}</Text>
          <Text style={styles.sectionSubtitle}>{languages ? "السور التي حفظتها" : "Your bookmarked chapters"}</Text>
        </View>
        <MaterialIcons name="bookmark-border" size={22} color={Colors.blue} />
      </View>
      <View style={styles.savedList}>
        <PlayList />
      </View>

      <Modal
        transparent
        animationType="fade"
        visible={createModalVisible}
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{languages ? "إنشاء قائمة تشغيل" : "Create playlist"}</Text>
              <TouchableOpacity
              accessibilityLabel={languages ? "إغلاق" : "Close"}
                onPress={() => setCreateModalVisible(false)}
                style={styles.closeButton}
              >
                <MaterialIcons name="close" size={22} color={Colors.textGray} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>{languages ? "اختر اسمًا لقائمة التشغيل." : "Give your listening list a name."}</Text>
            <TextInput
              autoFocus
              value={playlistName}
              onChangeText={setPlaylistName}
              placeholder={languages ? "اسم قائمة التشغيل" : "Playlist name"}
              placeholderTextColor={AudioColors.mutedText}
              maxLength={40}
              returnKeyType="done"
              onSubmitEditing={handleCreatePlaylist}
              style={styles.nameInput}
            />
            <TouchableOpacity onPress={handleCreatePlaylist} style={styles.saveButton}>
              <Text style={styles.saveButtonText}>{languages ? "إنشاء قائمة التشغيل" : "Create playlist"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        transparent
        animationType="fade"
        visible={Boolean(playlistToDelete)}
        onRequestClose={() => setPlaylistToDelete(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.confirmCard}>
            <View style={styles.confirmIcon}>
              <MaterialIcons name="delete-outline" size={25} color="#FF7474" />
            </View>
            <Text style={styles.confirmTitle}>{languages ? "حذف قائمة التشغيل؟" : "Delete playlist?"}</Text>
            <Text style={styles.confirmMessage}>
              {playlistToDelete?.name
                ? languages
                  ? `سيتم حذف «${playlistToDelete.name}» والتلاوات المحفوظة فيها.`
                  : `“${playlistToDelete.name}” and its saved recitations will be removed.`
                : languages
                  ? "سيتم حذف قائمة التشغيل والتلاوات المحفوظة فيها."
                  : "This playlist and its saved recitations will be removed."}
            </Text>
            <View style={styles.confirmActions}>
              <TouchableOpacity onPress={() => setPlaylistToDelete(null)} style={styles.cancelDeleteButton}>
                <Text style={styles.cancelDeleteText}>{languages ? "إلغاء" : "Cancel"}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleDeletePlaylist} style={styles.confirmDeleteButton}>
                <Text style={styles.confirmDeleteText}>{languages ? "حذف القائمة" : "Delete playlist"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (themePalette) => {
  const palette = getThemePalette(themePalette).audioColors;
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background, paddingTop: 8 },
  pageContent: { flex: 1 },
  pageContentContent: { paddingBottom: 180 },
  header: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  eyebrow: { color: Colors.blue, fontSize: 9, fontWeight: "800", letterSpacing: 1.6, marginBottom: 4 },
  title: { color: Colors.text, fontSize: 27, fontWeight: "700", letterSpacing: -0.5 },
  createButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(214, 179, 106, 0.36)",
    backgroundColor: Colors.blue,
  },
  featureCard: {
    minHeight: 108,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AudioColors.separator,
    overflow: "hidden",
  },
  featureIcon: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: AudioColors.accentMuted,
  },
  featureCopy: { flex: 1, minWidth: 0, paddingHorizontal: 12 },
  featureTitle: { color: Colors.text, fontSize: 14, fontWeight: "700" },
  featureSubtitle: { color: AudioColors.secondaryText, fontSize: 11, lineHeight: 16, marginTop: 4 },
  featureAction: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    backgroundColor: Colors.blue,
  },
  sectionHeading: {
    marginTop: 22,
    marginBottom: 12,
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { color: Colors.text, fontSize: 17, fontWeight: "700" },
  sectionSubtitle: { color: Colors.textGray, fontSize: 11, marginTop: 3 },
  countPill: {
    minWidth: 30,
    height: 26,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: AudioColors.accentMuted,
  },
  countText: { color: Colors.blue, fontSize: 12, fontWeight: "700" },
  playlistList: { paddingHorizontal: 20, gap: 12, paddingBottom: 3 },
  playlistCard: {
    width: 136,
    paddingBottom: 11,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: AudioColors.separator,
    backgroundColor: AudioColors.surface,
  },
  deletePlaylistButton: {
    position: "absolute",
    top: 7,
    end: 7,
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    backgroundColor: "rgba(24, 24, 24, 0.94)",
  },
  coverWrap: { height: 104, position: "relative" },
  cover: { width: "100%", height: "100%" },
  coverShade: { ...StyleSheet.absoluteFillObject },
  coverIcon: {
    position: "absolute",
    end: 9,
    bottom: 9,
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: "rgba(24, 24, 24, 0.94)",
  },
  playlistName: { marginHorizontal: 10, marginTop: 10, color: Colors.text, fontSize: 13, fontWeight: "700" },
  playlistCount: { marginHorizontal: 10, marginTop: 4, color: Colors.textGray, fontSize: 10 },
  emptyPlaylist: {
    minHeight: 78,
    marginHorizontal: 20,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: AudioColors.separator,
    backgroundColor: AudioColors.surface,
  },
  emptyIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: AudioColors.accentMuted,
  },
  emptyTextWrap: { flex: 1 },
  emptyTitle: { color: Colors.text, fontSize: 14, fontWeight: "600" },
  emptyHint: { color: Colors.textGray, fontSize: 11, marginTop: 4 },
  savedHeading: {
    marginTop: 22,
    marginBottom: 4,
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  savedList: { width: "100%" },
  downloadList: { paddingHorizontal: 20 },
  downloadItem: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: AudioColors.separator,
  },
  downloadItemSelected: { backgroundColor: Colors.barbottom, borderLeftWidth: 3, borderLeftColor: Colors.blue },
  downloadArtwork: { width: 44, height: 44, borderRadius: 4, backgroundColor: AudioColors.artworkPlaceholder },
  downloadInfo: { flex: 1 },
  downloadChapter: { color: Colors.text, fontSize: 14, fontWeight: "600" },
  downloadReciter: { color: Colors.textGray, fontSize: 12, marginTop: 4 },
  downloadAction: { width: 38, height: 42, alignItems: "center", justifyContent: "center" },
  emptyDownloads: { color: Colors.textGray, paddingVertical: 14, fontSize: 13, lineHeight: 19 },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "rgba(0, 0, 0, 0.68)",
  },
  modalCard: {
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: AudioColors.separator,
    backgroundColor: Colors.background,
  },
  confirmCard: { padding: 22, alignItems: "center", borderRadius: 16, borderWidth: 1, borderColor: AudioColors.separator, backgroundColor: AudioColors.surface },
  confirmIcon: { width: 52, height: 52, alignItems: "center", justifyContent: "center", borderRadius: 18, backgroundColor: "rgba(255, 116, 116, 0.12)" },
  confirmTitle: { color: Colors.text, fontSize: 19, fontWeight: "700", marginTop: 14 },
  confirmMessage: { color: Colors.textGray, fontSize: 13, lineHeight: 19, textAlign: "center", marginTop: 7 },
  confirmActions: { width: "100%", flexDirection: "row", gap: 10, marginTop: 22 },
  cancelDeleteButton: { flex: 1, height: 46, alignItems: "center", justifyContent: "center", borderRadius: 10, borderWidth: 1, borderColor: AudioColors.separator, backgroundColor: AudioColors.elevated },
  cancelDeleteText: { color: Colors.text, fontSize: 14, fontWeight: "600" },
  confirmDeleteButton: { flex: 1, height: 46, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: "#C94F5A" },
  confirmDeleteText: { color: "#F4F1E8", fontSize: 14, fontWeight: "700" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  modalTitle: { color: Colors.text, fontSize: 20, fontWeight: "700" },
  closeButton: { padding: 4 },
  modalSubtitle: { color: Colors.textGray, fontSize: 13, marginTop: 4 },
  nameInput: {
    height: 48,
    marginTop: 18,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "rgba(169, 177, 188, 0.25)",
    borderRadius: 12,
    color: Colors.text,
  },
  saveButton: {
    height: 46,
    marginTop: 12,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: Colors.blue,
  },
  saveButtonText: { color: Colors.background, fontSize: 14, fontWeight: "700" },
  });
};

export default Library;
