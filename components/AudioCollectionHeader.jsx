import { LocalizedText as Text } from "@/components/LocalizedText";
import React, { useMemo } from "react";
import { StyleSheet, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialIcons } from "@expo/vector-icons";
import { AudioColors, getThemePalette } from "../constants/Colors";
import { useGlobalContext } from "../context/GlobalProvider";

const AudioCollectionHeader = ({
  artwork,
  title,
  description,
  creator,
  stats,
  isPlaying,
  onPlay,
  showShuffle = false,
  isShuffling = false,
  onToggleShuffle,
  showCollectionActions = false,
  isRepeating = false,
  onToggleRepeat,
  onAddToPlaylist,
  showRepeat = showCollectionActions,
}) => {
  const { width } = useWindowDimensions();
  const { themePalette } = useGlobalContext();
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);
  const coverSize = Math.min(width * 0.76, 360);
  const heroHeight = Math.max(coverSize + 66, 340);

  return (
    <View style={styles.container}>
      <View style={[styles.hero, { height: heroHeight }]}>
        <Image source={artwork} style={StyleSheet.absoluteFill} contentFit="cover" />
        <View style={styles.heroScrim} />
        <LinearGradient
          colors={["rgba(18,18,18,0.12)", "rgba(18,18,18,0.2)", AudioColors.background]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
        <Image
          source={artwork}
          style={[styles.cover, { width: coverSize, height: coverSize }]}
          contentFit="cover"
        />
      </View>

      <View style={styles.details}>
        <Text style={styles.eyebrow}>QURAN AUDIO</Text>
        <Text numberOfLines={2} style={styles.title}>{title}</Text>
        <Text numberOfLines={2} style={styles.description}>{description}</Text>

        <View style={styles.creatorRow}>
          <Image source={artwork} style={styles.creatorArtwork} contentFit="cover" />
          <Text numberOfLines={1} style={styles.creatorName}>{creator}</Text>
        </View>

        <View style={styles.statsRow}>
          <MaterialIcons name="public" size={18} color={AudioColors.secondaryText} />
          <Text style={styles.statsText}>{stats}</Text>
        </View>
      </View>

      <View style={[
        styles.actions,
        !showShuffle && !showRepeat && !showCollectionActions && styles.actionsRight,
      ]}>
        <View style={styles.utilityActions}>
        {showCollectionActions && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Add collection to playlist"
            onPress={onAddToPlaylist}
            style={styles.shuffleButton}
          >
            <MaterialIcons name="playlist-add" size={28} color={AudioColors.secondaryText} />
          </TouchableOpacity>
        )}
        {showRepeat && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isRepeating ? "Turn repeat off" : "Repeat current Surah"}
            accessibilityState={{ selected: isRepeating }}
            onPress={onToggleRepeat}
            style={styles.shuffleButton}
          >
            <MaterialIcons
              name={isRepeating ? "repeat-one" : "repeat"}
              size={27}
              color={isRepeating ? AudioColors.accent : AudioColors.secondaryText}
            />
          </TouchableOpacity>
        )}
        {showShuffle && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isShuffling ? "Turn shuffle off" : "Turn shuffle on"}
            onPress={onToggleShuffle}
            style={styles.shuffleButton}
          >
            <MaterialIcons
              name="shuffle"
              size={30}
              color={isShuffling ? AudioColors.accent : AudioColors.secondaryText}
            />
          </TouchableOpacity>
        )}
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? "Pause collection" : "Play collection"}
          onPress={onPlay}
          style={styles.playButton}
        >
          <MaterialIcons
            name={isPlaying ? "pause" : "play-arrow"}
            size={30}
            color={AudioColors.background}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const createStyles = (themePalette) => {
  const palette = getThemePalette(themePalette).audioColors;
  return StyleSheet.create({
  container: {
    backgroundColor: palette.background,
  },
  hero: {
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  heroScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(18, 18, 18, 0.32)",
  },
  cover: {
    borderRadius: 4,
    backgroundColor: AudioColors.artworkPlaceholder,
  },
  details: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 10,
  },
  eyebrow: {
    color: AudioColors.secondaryText,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.1,
    marginBottom: 7,
  },
  title: {
    color: AudioColors.text,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800",
  },
  description: {
    color: AudioColors.secondaryText,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  creatorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 14,
  },
  creatorArtwork: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  creatorName: {
    flex: 1,
    color: AudioColors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
  },
  statsText: {
    color: AudioColors.secondaryText,
    fontSize: 14,
  },
  actions: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    marginHorizontal: 4,
  },
  actionsRight: {
    justifyContent: "flex-end",
  },
  utilityActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  shuffleButton: {
    width: 48,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  playButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: AudioColors.accent,
    justifyContent: "center",
    alignItems: "center",
  },
  });
};

export default AudioCollectionHeader;
