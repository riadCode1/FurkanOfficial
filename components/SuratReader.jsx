import { LocalizedText as Text } from "@/components/LocalizedText";
import React, { memo, useMemo } from "react";
import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { TouchableRipple } from "react-native-paper";
import { getReciterImage } from "../constants/reciterArtwork";
import { getThemePalette } from "../constants/Colors";
import { images } from "../constants/images";
import { isTrackSelected } from "../constants/trackSelection";
import { useGlobalContext } from "../context/GlobalProvider";
import ListeningItemOptions from "./ListeningItemOptions";

const SuratReader = memo(({
  languages,
  chapterName,
  chapterAr,
  reciterName,
  arab_name,
  dataAudio,
  chapteID,
  id,
  playAudio,
  data,
}) => {
  const { color: activeReciterId, color2: activeChapterId, themePalette } = useGlobalContext();
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);
  const isCurrentTrack = isTrackSelected(activeReciterId, activeChapterId, id, chapteID);
  const audioUrl = dataAudio[chapteID - 1]?.audio_url;

  const handlePlay = () => {
    playAudio(
      audioUrl,
      chapteID,
      chapterName,
      reciterName,
      arab_name,
      id
    );
  };

  return (
    <View style={styles.row}>
      <TouchableRipple
        accessibilityRole="button"
        accessibilityLabel={`Play ${chapterName} recitation by ${reciterName}`}
        onPress={handlePlay}
        rippleColor="rgba(255,255,255,0.08)"
        style={styles.trackButton}
      >
        <View style={styles.trackContent}>
          <Image
            contentFit="cover"
            source={getReciterImage(id) || images.reciterPlaceholder}
            style={styles.artwork}
          />
          <View style={styles.textContainer}>
            <Text
              numberOfLines={1}
              style={[styles.chapterText, isCurrentTrack && styles.currentTrackText]}
            >
              {languages ? chapterAr : chapterName}
            </Text>
            <Text numberOfLines={1} style={styles.reciterText}>
              {languages ? arab_name : reciterName}
            </Text>
          </View>
        </View>
      </TouchableRipple>

      <View style={styles.menuContainer}>
        <ListeningItemOptions
          item={data || {
            id: Number(chapteID),
            name_simple: chapterName,
            name_arabic: chapterAr,
          }}
          type="chapter"
          targetChapter={data || {
            id: Number(chapteID),
            name_simple: chapterName,
            name_arabic: chapterAr,
          }}
          targetReciter={{
            id: Number(id),
            reciter_name: reciterName,
            translated_name: { name: arab_name },
            image: getReciterImage(id),
          }}
          audioUrl={audioUrl}
          onPlay={handlePlay}
        />
      </View>
    </View>
  );
});

SuratReader.displayName = "SuratReader";

const createStyles = (themePalette) => {
  const palette = getThemePalette(themePalette).audioColors;
  return StyleSheet.create({
  row: {
    minHeight: 78,
    flexDirection: "row",
    alignItems: "center",
    paddingStart: 24,
    paddingEnd: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.separator,
  },
  trackButton: {
    flex: 1,
    minWidth: 0,
    borderRadius: 8,
  },
  trackContent: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  artwork: {
    width: 54,
    height: 54,
    borderRadius: 5,
    backgroundColor: palette.artworkPlaceholder,
  },
  textContainer: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  chapterText: {
    color: palette.text,
    fontSize: 16,
    fontWeight: "600",
  },
  currentTrackText: {
    color: palette.accentPressed,
  },
  reciterText: {
    color: palette.secondaryText,
    fontSize: 13,
  },
  menuContainer: {
    width: 42,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  });
};

export default SuratReader;
