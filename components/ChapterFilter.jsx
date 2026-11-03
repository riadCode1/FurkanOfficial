import { LocalizedText as Text } from "@/components/LocalizedText";
import { View, useWindowDimensions, StyleSheet } from "react-native";
import React, { useMemo, useRef } from "react";
import { Image } from "expo-image";
import { FlashList } from "@shopify/flash-list";
import { router } from "expo-router";
import { TouchableRipple } from "react-native-paper";
import { getThemePalette } from "../constants/Colors";
import { useScrollToTop } from "../context/ScrollToTopProvider";
import { useGlobalContext } from "../context/GlobalProvider";

const ChapterFilter = ({ chapter = [] }) => {
  const { width } = useWindowDimensions();
  const { themePalette } = useGlobalContext();
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);
  const listRef = useRef(null);
  const handleScroll = useScrollToTop(listRef, true);

  const handleNavigate = (name, chapter_arab, Chapterid) => {
    router.push({
      pathname: `ReadersSearch`,
      params: { name, Chapterid, chapter_arab },
    });
  };

  // Responsive padding (replaces media query)
  const horizontalPadding = width >= 768 ? 32 : 16;

  return (
    <View style={styles.container}>
      <FlashList
        ref={listRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: 400 }}
        data={chapter}
        showsVerticalScrollIndicator={false}
        estimatedItemSize={75}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <TouchableRipple
            onPress={() => handleNavigate(item.name_simple, item.name_arabic, item.id)}
            rippleColor="rgba(200, 200, 200, 0.1)"
            style={[styles.playButton, { paddingHorizontal: horizontalPadding }]}
          >
            <View style={styles.row}>
              <View style={styles.rowContent}>
                <View style={styles.imageContainer}>
                  <Image
                    contentFit="contain"
                    style={styles.image}
                    source={require("../assets/images/quranLogo.jpeg")}
                  />
                </View>
                <View style={styles.textContainer}>
                  <Text numberOfLines={1} style={styles.chapterText}>{item.name_simple}</Text>
                  <Text numberOfLines={1} style={styles.chapterARText}>{item.name_arabic}</Text>
                </View>
              </View>
            </View>
          </TouchableRipple>
        )}
      />
    </View>
  );
};

const createStyles = (themePalette) => {
  const palette = getThemePalette(themePalette).audioColors;
  return StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical: 8,
  },
  playButton: {
    width: "100%",
    paddingVertical: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 64,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.separator,
  },
  rowContent: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1, minWidth: 0 },
  imageContainer: {
    overflow: "hidden",
    width: 54,
    height: 54,
    borderRadius: 4,
    backgroundColor: palette.artworkPlaceholder,
  },
  image: {
    width: "100%",
    height: "100%",
    overflow: "hidden",
  },
  textContainer: {
    alignItems: "flex-start",
    justifyContent: "center",
    flex: 1,
    minWidth: 0,
  },
  chapterText: {
    color: palette.text,
    fontWeight: "600",
    fontSize: 16,
  },
  chapterARText: {
    color: palette.secondaryText,
    fontWeight: "400",
    fontSize: 14,
  },
  reciterText: {
    color: palette.secondaryText,
    fontSize: 12,
  },
  menuContainer: {
    flexDirection: "row",
    width: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  menuIconContainer: {
    width: 24,
  },
  });
};

export default ChapterFilter;
