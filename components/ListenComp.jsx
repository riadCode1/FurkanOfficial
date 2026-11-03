import { LocalizedText as Text } from "@/components/LocalizedText";
import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { TouchableRipple } from "react-native-paper";
import { getReciterImage } from "../constants/reciterArtwork";
import { getThemePalette } from "../constants/Colors";
import { images } from "../constants/images";
import { useGlobalContext } from "../context/GlobalProvider";
import { isTrackSelected } from "../constants/trackSelection";
import ListeningItemOptions from "./ListeningItemOptions";

const ListenComp = ({
  languages,
  handleReciterSelect,
  id,
  mp3,
  handleReciterDrop,
  arabName,
  reciterName,
  chapterName,
  chapterAr,
  Chapterid,
  index,
  showTrackSelection,
}) => {
  const { color: activeReciterId, color2: activeChapterId, themePalette } = useGlobalContext();
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);
  const isSelected = showTrackSelection && isTrackSelected(
    activeReciterId,
    activeChapterId,
    id,
    Chapterid
  );

  return (
    <View style={styles.row}>
      <TouchableRipple
        accessibilityRole="button"
        accessibilityLabel={`Play ${chapterName} by ${reciterName}`}
        onPress={() => handleReciterSelect(id, index)}
        rippleColor="rgba(255,255,255,0.08)"
        style={styles.trackButton}
      >
        <View style={styles.trackContent}>
          <Image
            contentFit="cover"
            source={getReciterImage(id) || images.reciterPlaceholder}
            style={styles.artwork}
            cachePolicy="memory-disk"
          />
          <View style={styles.textContainer}>
            <Text
              numberOfLines={1}
              style={[styles.reciterName, isSelected && styles.currentTrackText]}
            >
              {languages ? arabName : reciterName}
            </Text>
            <Text numberOfLines={1} style={styles.chapterName}>
              {languages ? chapterAr : chapterName}
            </Text>
          </View>
        </View>
      </TouchableRipple>

      <View style={styles.menuContainer}>
        <ListeningItemOptions
          item={{ id, reciter_name: reciterName, translated_name: { name: arabName } }}
          type="reciter"
          targetChapter={{
            id: Number(Chapterid),
            name_simple: chapterName,
            name_arabic: chapterAr,
          }}
          targetReciter={{
            id: Number(id),
            reciter_name: reciterName,
            translated_name: { name: arabName },
            image: getReciterImage(id),
          }}
          audioUrl={mp3}
          onPlay={() => handleReciterSelect(id, index)}
        />
      </View>
    </View>
  );
};

ListenComp.displayName = "ListenComp";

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
  },
  reciterName: {
    color: palette.text,
    fontSize: 16,
    fontWeight: "600",
  },
  currentTrackText: {
    color: palette.accentPressed,
  },
  chapterName: {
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

export default ListenComp;
