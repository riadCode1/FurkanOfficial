import { LocalizedText as Text } from "@/components/LocalizedText";
import { View, BackHandler, StyleSheet, Image as NativeImage } from "react-native";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Image } from "expo-image";
import ImageColors from "react-native-image-colors";
import { getReciterImage } from "../constants/reciterArtwork";
import { TouchableRipple } from "react-native-paper";
import { AudioColors, getThemePalette } from "../constants/Colors";
import { images } from "../constants/images";
import { useGlobalContext } from "../context/GlobalProvider";
import { MaterialIcons } from "@expo/vector-icons";
import TrackPlayer from "react-native-track-player";
import { router } from "expo-router";
import BottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";
import Modals from "../components/Modals";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";

const BottomBar = ({
  chapterId,
  setModalVisible,
  name,
  reciterAR,
  arabicCH,
  idReader,
  onSheetChange,
}) => {
  const { languages, themePalette, togglePlayback, isPlaying, isRuqya, isAdhkarAudio, setIsPlaying } =
    useGlobalContext();

  const styles = useMemo(() => createStyles(themePalette), [themePalette]);
  const bottomSheetRef = useRef(null);
  const insets = useSafeAreaInsets();
  const snapPoints = useMemo(() => ["100%"], []);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [artworkBackgroundColor, setArtworkBackgroundColor] = useState(AudioColors.surface);
  const reciterImage = getReciterImage(idReader);
  const artworkSource = isAdhkarAudio || isRuqya
    ? images.quranCover
    : reciterImage
      ? { uri: reciterImage }
      : images.reciterPlaceholder;
  const resolvedArtwork = typeof artworkSource === "number"
    ? NativeImage.resolveAssetSource(artworkSource)
    : artworkSource;
  const artworkUri = resolvedArtwork?.uri;

  useEffect(() => {
    let isCurrent = true;
    setArtworkBackgroundColor(AudioColors.surface);
    if (!artworkUri) return () => {
      isCurrent = false;
    };

    ImageColors.getColors(artworkUri, {
      fallback: AudioColors.surface,
      cache: true,
      key: `mini-player-${isAdhkarAudio ? "adhkar" : isRuqya ? "ruqya" : idReader}`,
    })
      .then((result) => {
        if (!isCurrent) return;
        const sampledColor = result.platform === "android"
          ? result.dominant
          : result.background;
        setArtworkBackgroundColor(darkenColor(sampledColor || AudioColors.surface, 0.55));
      })
      .catch((error) => {
        console.warn("Could not sample mini-player artwork color:", error);
        if (isCurrent) setArtworkBackgroundColor(AudioColors.surface);
      });

    return () => {
      isCurrent = false;
    };
  }, [artworkUri, idReader, isAdhkarAudio, isRuqya]);

  // Handle remote play/pause events
  useEffect(() => {
    const playListener = TrackPlayer.addEventListener("remote-play", () => {
      setIsPlaying(true);
    });

    const pauseListener = TrackPlayer.addEventListener("remote-pause", () => {
      setIsPlaying(false);
    });

    return () => {
      playListener.remove();
      pauseListener.remove();
    };
  }, [setIsPlaying]);

  const handleCloseBottomSheet = useCallback(() => {
    bottomSheetRef.current?.close();
  }, []);

  // Handle Android back button
  useEffect(() => {
    const backAction = () => {
      if (sheetOpen) {
        handleCloseBottomSheet();
        return true;
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      backAction
    );

    return () => backHandler.remove();
  }, [handleCloseBottomSheet, sheetOpen]);

  const handleNavigate = () => {
    if (isAdhkarAudio) {
      router.push("/(tabs)/Adhkar");
      return;
    }

    if (isRuqya) {
      router.push("/(tabs)/RuqyaShariya");
      return;
    }
    router.push({
      pathname: `/ReaderSurah/`,
      params: { arab_name: reciterAR, name, id: idReader },
    });
  };

  const handleOpenBottomSheet = () => {
    bottomSheetRef.current?.expand();
  };

  return (
    <>
      {sheetOpen && (
        <StatusBar style="light" />
      )}
      <View
        style={[
          styles.miniPlayerPosition,
          { bottom: 68 + insets.bottom + 8 },
        ]}
      >
        <TouchableRipple
          rippleColor="rgba(200, 200, 200, 0.1)"
          onPress={isAdhkarAudio ? handleNavigate : handleOpenBottomSheet}
          style={styles.container}
          borderless
        >
          <View style={styles.row}>
            <BlurView
              pointerEvents="none"
              intensity={82}
              tint="dark"
              style={styles.blurBackground}
            />
            <LinearGradient
              pointerEvents="none"
              colors={[artworkBackgroundColor, darkenColor(artworkBackgroundColor, 0.72)]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.artworkGradient}
            />
            <TouchableRipple onPress={handleNavigate}>
              <View style={styles.imageContainer}>
                <Image
                  style={styles.image}
                  source={artworkSource}
                  contentFit="cover"
                />
              </View>
            </TouchableRipple>

            <View style={styles.playText}>
              <View style={styles.textContainer}>
                <Text numberOfLines={1} style={styles.chapterText}>
                  {isAdhkarAudio
                    ? languages
                      ? "الذكر"
                      : "Adhkar"
                    : languages
                      ? arabicCH
                      : chapterId}
                </Text>
                <Text numberOfLines={1} style={styles.reciterText}>
                  {isAdhkarAudio
                    ? "Hamad Al-Durayhim"
                    : languages
                      ? reciterAR
                      : name}
                </Text>
              </View>

              <TouchableRipple
                rippleColor="rgba(200, 200, 200, 0.1)"
                onPress={togglePlayback}
                borderRadius={20}
                borderless
                style={styles.iconButton}
              >
                <MaterialIcons
                  name={isPlaying ? "pause" : "play-arrow"}
                  size={28}
                  color={"white"}
                />
              </TouchableRipple>
            </View>
          </View>
        </TouchableRipple>
      </View>

      <BottomSheet
        ref={bottomSheetRef}
        index={-1}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        topInset={0}
        bottomInset={0}
        onChange={(index) => {
          const isOpen = index >= 0;
          setSheetOpen(isOpen);
          setModalVisible(isOpen);
          onSheetChange?.(isOpen);
        }}
        enablePanDownToClose={true}
        enableContentPanningGesture={true}
        enableHandlePanningGesture={true}
        overDragResistanceFactor={0}
        enableOverDrag={false}
        backgroundStyle={styles.sheetBackground}
        handleComponent={null}
      >
        <BottomSheetView style={styles.sheetContent}>
          <Modals handleCloseBottomSheet={handleCloseBottomSheet} />
        </BottomSheetView>
      </BottomSheet>
    </>
  );
};

const darkenColor = (color, amount = 0.55) => {
  const match = /^#?([0-9a-f]{6})$/i.exec(color);
  if (!match) return AudioColors.surface;

  const channels = match[1].match(/.{2}/g).map((channel) => (
    Math.round(parseInt(channel, 16) * amount).toString(16).padStart(2, "0")
  ));
  return `#${channels.join("")}`;
};

const createStyles = (themePalette) => {
  const palette = getThemePalette(themePalette).audioColors;
  return StyleSheet.create({
  container: {
    marginHorizontal: 10,
    height: 64,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: AudioColors.separator,
    alignSelf: "stretch",
    overflow: "hidden",
  },
  miniPlayerPosition: {
    position: "absolute",
    left: 0,
    right: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    height: "100%",
  },
  blurBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(18, 18, 18, 0.3)",
  },
  artworkGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  sheetBackground: {
    backgroundColor: palette.background,
    borderRadius: 0,
  },
  sheetContent: {
    flex: 1,
    height: "100%",
  },
  imageContainer: {
    width: 48,
    height: 48,
    marginStart: 8,
    borderRadius: 3,
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
    borderRadius: 3,
  },
  textContainer: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: "flex-start",
  },
  chapterText: {
    fontSize: 14,
    color: themePalette === "plum" ? "#FFFFFF" : palette.text,
    fontWeight: "600",
  },
  reciterText: {
    fontSize: 11,
    color: themePalette === "plum" ? "rgba(255,255,255,0.82)" : palette.secondaryText,
  },
  iconButton: {
    justifyContent: "center",
    alignItems: "center",
    height: 42,
    width: 42,
    borderRadius: 21,
    marginHorizontal: 10,
  },
  playText: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },
  });
};

export default BottomBar;
