import { LocalizedText as Text } from "@/components/LocalizedText";
import { View, StyleSheet, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import React, { useMemo, useRef } from "react";
import { FlashList } from "@shopify/flash-list";
import { getReciterImage } from "../constants/reciterArtwork";
import { router } from "expo-router";
import { TouchableRipple } from "react-native-paper";
import { getThemePalette } from "../constants/Colors";
import { useScrollToTop } from "../context/ScrollToTopProvider";
import { useGlobalContext } from "../context/GlobalProvider";

const ReaderFilter = ({ reader = [] }) => {
  const { width } = useWindowDimensions();
  const { themePalette } = useGlobalContext();
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);
  const isTablet = width >= 768;
  const listRef = useRef(null);
  const handleScroll = useScrollToTop(listRef, true);

  const handleNavigate = (arab_name, name, id) => {
    router.push({
      pathname: `/ReciterSearch/`,
      params: { id, arab_name, name },
    });
  };

  const dynamicPadding = isTablet ? 32 : 16;

  return (
    <View style={styles.container}>
      <FlashList
        ref={listRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: 400 }}
        data={reader}
        showsVerticalScrollIndicator={false}
        estimatedItemSize={75}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <TouchableRipple
            onPress={() => handleNavigate(
              item?.translated_name?.name,
              item?.reciter_name,
              item?.id
            )}
            rippleColor="rgba(200, 200, 200, 0.1)"
            style={[styles.playButton, { paddingHorizontal: dynamicPadding }]}
          >
            <View style={styles.row}>
              <View style={styles.rowContent}>
                <View style={styles.imageContainer}>
                  <Image
                    contentFit="cover"
                    style={styles.image}
                    source={{
                      uri: getReciterImage(item.id)
                        ? getReciterImage(item.id)
                        : require("../assets/images/noImage.jpg"),
                    }}
                  />
                </View>
                <View style={styles.textContainer}>
                  <Text numberOfLines={1} style={styles.reciterText}>{item.reciter_name}</Text>
                  <Text numberOfLines={1} style={styles.reciterARText}>
                    {item.translated_name?.name}
                  </Text>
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
  reciterText: {
    color: palette.text,
    fontWeight: "600",
    fontSize: 16,
  },
  reciterARText: {
    color: palette.secondaryText,
    fontWeight: "400",
    fontSize: 14,
  },
  menuContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  });
};

export default ReaderFilter;
