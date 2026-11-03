import { useCallback, useState } from "react";
import { runOnJS, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, interpolate, Extrapolation } from "react-native-reanimated";
import { useScrollToTop } from "../context/ScrollToTopProvider";

const COMPACT_HEADER_HEIGHT = 108;
const REVEAL_DISTANCE = 84;

export function useAudioCollectionHeader(scrollRef) {
  const [collectionHeight, setCollectionHeight] = useState(0);
  const [isHeaderInteractive, setIsHeaderInteractive] = useState(false);
  const scrollY = useSharedValue(0);
  const compactHeaderShown = useSharedValue(false);
  const scrollToTopShown = useSharedValue(false);
  const reducedMotion = useReducedMotion();
  const updateScrollToTop = useScrollToTop(scrollRef);
  const revealStart = Math.max(0, collectionHeight - COMPACT_HEADER_HEIGHT);

  const updateThresholds = useCallback((offset, showCompactHeader) => {
    setIsHeaderInteractive(showCompactHeader);
    updateScrollToTop({ nativeEvent: { contentOffset: { y: offset } } });
  }, [updateScrollToTop]);

  const onScroll = useAnimatedScrollHandler((event) => {
    const offset = event.contentOffset.y;
    scrollY.value = offset;

    const shouldShowHeader =
      collectionHeight > 0 && offset >= revealStart + 2;
    const shouldShowScrollToTop = offset > 300;

    if (
      shouldShowHeader !== compactHeaderShown.value ||
      shouldShowScrollToTop !== scrollToTopShown.value
    ) {
      compactHeaderShown.value = shouldShowHeader;
      scrollToTopShown.value = shouldShowScrollToTop;
      runOnJS(updateThresholds)(offset, shouldShowHeader);
    }
  }, [collectionHeight, revealStart, updateThresholds]);

  const headerAnimatedStyle = useAnimatedStyle(() => {
    const inputRange = [revealStart, revealStart + REVEAL_DISTANCE];
    return {
      opacity: interpolate(scrollY.value, inputRange, [0, 1], Extrapolation.CLAMP),
      transform: [
        {
          translateY: reducedMotion
            ? 0
            : interpolate(scrollY.value, inputRange, [-12, 0], Extrapolation.CLAMP),
        },
        {
          scale: reducedMotion
            ? 1
            : interpolate(scrollY.value, inputRange, [0.98, 1], Extrapolation.CLAMP),
        },
      ],
    };
  }, [revealStart, reducedMotion]);

  const onCollectionLayout = useCallback((event) => {
    const height = event.nativeEvent.layout.height;
    setCollectionHeight((currentHeight) => currentHeight === height ? currentHeight : height);
  }, []);

  return {
    headerAnimatedStyle,
    isHeaderInteractive,
    onCollectionLayout,
    onScroll,
  };
}
