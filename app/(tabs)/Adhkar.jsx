import {
  LocalizedText as Text,
} from "@/components/LocalizedText";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Modal, Pressable, ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { AudioColors, Colors, getThemePalette } from "../../constants/Colors";
import { useGlobalContext } from "../../context/GlobalProvider";
import Goback from "../../components/Goback";
import { useScrollToTop } from "../../context/ScrollToTopProvider";
import { translateUiText } from "../../constants/translations";
import { fetchAdhkarAudioCategories } from "../../constants/adhkarAudio";
import {
  fetchFrenchAdhkarCategories,
  fetchFrenchAdhkarItems,
} from "../../constants/frenchAdhkar";

export default function Adhkar() {
  const scrollRef = useRef(null);
  const handleScroll = useScrollToTop(scrollRef);
  const { languages, checked, themePalette } = useGlobalContext();
  const isFrench = checked === "fr" && !languages;
  const { width } = useWindowDimensions();
  const categoryItemWidth = Math.floor((width - 40 - 20) / 3);
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [counts, setCounts] = useState({});
  const [frenchItems, setFrenchItems] = useState([]);
  const [frenchItemsLoading, setFrenchItemsLoading] = useState(false);
  const [frenchItemsError, setFrenchItemsError] = useState(false);
  const [frenchItemsRetryKey, setFrenchItemsRetryKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadAzkar = async () => {
      setLoading(true);
      setError(false);
      setCategories([]);
      try {
        const nextCategories = isFrench
          ? await fetchFrenchAdhkarCategories(controller.signal)
          : await fetchAdhkarAudioCategories(controller.signal);
        if (
          nextCategories.length === 0 ||
          (!isFrench && nextCategories.some((category) => category.items.length === 0))
        ) {
          throw new Error("The Adhkar dataset returned an empty category.");
        }

        setCategories(nextCategories);
        setSelectedCategory((current) =>
          nextCategories.some((category) => String(category.id) === current)
            ? current
            : String(nextCategories[0].id),
        );
      } catch (loadError) {
        if (!controller.signal.aborted) {
          console.error("Could not load Adhkar data:", loadError);
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadAzkar();
    return () => controller.abort();
  }, [isFrench, retryKey]);

  const currentCategory = categories.find(
    (category) => String(category.id) === selectedCategory,
  );

  useEffect(() => {
    if (!isFrench || !currentCategory) {
      setFrenchItems([]);
      setFrenchItemsLoading(false);
      setFrenchItemsError(false);
      return undefined;
    }

    const controller = new AbortController();
    setFrenchItems([]);
    setFrenchItemsLoading(true);
    setFrenchItemsError(false);
    fetchFrenchAdhkarItems(currentCategory.duaIds, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setFrenchItems(items);
      })
      .catch((loadError) => {
        if (!controller.signal.aborted) {
          console.error("Could not load French Adhkar items:", loadError);
          setFrenchItemsError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setFrenchItemsLoading(false);
      });

    return () => controller.abort();
  }, [currentCategory, frenchItemsRetryKey, isFrench]);

  const increment = (key, target) => {
    setCounts((current) => ({
      ...current,
      [key]: target === null
        ? (current[key] || 0) + 1
        : Math.min((current[key] || 0) + 1, target),
    }));
  };

  const resetCount = (key) => {
    setCounts((current) => ({ ...current, [key]: 0 }));
  };

  const retryLoad = () => {
    setLoading(true);
    setError(false);
    setRetryKey((key) => key + 1);
  };

  const getCategoryLabel = (category) => {
    if (languages) return category.arabicName;
    if (isFrench) return category.frenchName;
    return category.englishName;
  };
  const visibleItems = isFrench ? frenchItems : currentCategory?.items || [];

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <Goback />
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <MaterialCommunityIcons name="hands-pray" size={23} color={AudioColors.accent} />
        </View>
        <Text style={styles.title}>
          {languages ? "\u0627\u0644\u0623\u0630\u0643\u0627\u0631" : isFrench ? "Invocations" : "Azkar"}
        </Text>
      </View>
      {isFrench ? <Text style={styles.sourceCredit}>Traductions françaises · IslamicAPI</Text> : null}
      {loading && categories.length === 0 ? (
        <View style={styles.stateContainer}>
          <ActivityIndicator color={AudioColors.accent} />
          <Text style={styles.stateText}>
            {languages ? "\u062c\u0627\u0631\u064d \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0623\u0630\u0643\u0627\u0631" : translateUiText(checked, "Loading Azkar...")}
          </Text>
        </View>
      ) : error && categories.length === 0 ? (
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>
            {languages ? "\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0623\u0630\u0643\u0627\u0631" : translateUiText(checked, "Could not load Azkar.")}
          </Text>
          <TouchableOpacity accessibilityRole="button" onPress={retryLoad} style={styles.retryButton}>
            <Text style={styles.retryText}>
              {languages ? "\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629" : translateUiText(checked, "Try again")}
            </Text>
          </TouchableOpacity>
        </View>
      ) : categories.length === 0 ? (
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>
            {languages ? "\u0644\u0627 \u062a\u0648\u062c\u062f \u0623\u0630\u0643\u0627\u0631 \u0644\u0639\u0631\u0636\u0647\u0627" : translateUiText(checked, "No Azkar available.")}
          </Text>
        </View>
      ) : (
        <>
          <FlatList
            data={categories}
            numColumns={3}
            columnWrapperStyle={styles.categoryRow}
            keyExtractor={(category) => String(category.id)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.categoryGrid}
            renderItem={({ item: category }) => {
              const selected = String(category.id) === selectedCategory;
              return (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={getCategoryLabel(category)}
                  accessibilityHint={translateUiText(checked, "Open category")}
                  accessibilityState={{ selected, expanded: selected && categoryModalVisible }}
                  onPress={() => {
                    setSelectedCategory(String(category.id));
                    setCategoryModalVisible(true);
                  }}
                  style={[
                    styles.categoryChip,
                    { width: categoryItemWidth },
                    selected && styles.categoryChipSelected,
                  ]}
                >
                  <Text
                    numberOfLines={2}
                    style={[styles.categoryText, selected && styles.categoryTextSelected]}
                  >
                    {getCategoryLabel(category)}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />

          <Modal
            transparent
            animationType="slide"
            visible={categoryModalVisible}
            onRequestClose={() => setCategoryModalVisible(false)}
          >
            <View style={styles.modalOverlay}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={translateUiText(checked, "Close")}
                onPress={() => setCategoryModalVisible(false)}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.modalSheet}>
                <View style={styles.modalHeader}>
                  <View style={styles.modalHeading}>
                    <Text style={styles.modalEyebrow}>
                      {isFrench ? "INVOCATIONS" : languages ? "الأذكار" : "ADHKAR"}
                    </Text>
                    <Text numberOfLines={2} style={styles.modalTitle}>
                      {currentCategory ? getCategoryLabel(currentCategory) : ""}
                    </Text>
                  </View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={translateUiText(checked, "Close")}
                    onPress={() => setCategoryModalVisible(false)}
                    style={styles.closeButton}
                  >
                    <MaterialIcons name="close" size={22} color={Colors.text} />
                  </TouchableOpacity>
                </View>

                {isFrench && frenchItemsLoading ? (
                  <View style={styles.stateContainer}>
                    <ActivityIndicator color={AudioColors.accent} />
                    <Text style={styles.stateText}>Chargement des invocations...</Text>
                  </View>
                ) : isFrench && frenchItemsError ? (
                  <View style={styles.stateContainer}>
                    <Text style={styles.stateText}>Impossible de charger ces invocations.</Text>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => setFrenchItemsRetryKey((key) => key + 1)}
                      style={styles.retryButton}
                    >
                      <Text style={styles.retryText}>Réessayer</Text>
                    </TouchableOpacity>
                  </View>
                ) : visibleItems.length === 0 ? (
                  <View style={styles.stateContainer}>
                    <Text style={styles.stateText}>
                      {isFrench ? "Aucune invocation disponible." : translateUiText(checked, "No Azkar available.")}
                    </Text>
                  </View>
                ) : (
                  <ScrollView
                    ref={scrollRef}
                    onScroll={handleScroll}
                    scrollEventThrottle={16}
                    contentContainerStyle={styles.list}
                    showsVerticalScrollIndicator={false}
                  >
                    {visibleItems.map((dhikr) => {
                      const key = dhikr.id;
                      const parsedTarget = Number.parseInt(String(dhikr.count), 10);
                      const target = Number.isInteger(parsedTarget) && parsedTarget > 0
                        ? parsedTarget
                        : null;
                      const countKey = isFrench ? `fr-${key}` : key;
                      const count = counts[countKey] || 0;
                      const countReachedTarget = target !== null && count >= target;
                      return (
                        <View key={key} style={styles.card}>
                          {isFrench && dhikr.title ? <Text style={styles.dhikrTitle}>{dhikr.title}</Text> : null}
                          {dhikr.content ? <Text style={styles.arabic}>{dhikr.content}</Text> : null}
                          {isFrench ? <Text style={styles.translation}>{dhikr.translation}</Text> : null}
                          {isFrench && dhikr.reference ? <Text style={styles.reference}>{dhikr.reference}</Text> : null}
                          <View style={styles.actionsRow}>
                            <TouchableOpacity
                              accessibilityRole="button"
                              accessibilityLabel={translateUiText(
                                checked,
                                languages
                                  ? "\u0632\u062f \u0639\u062f\u0627\u062f \u0627\u0644\u0630\u0643\u0631"
                                  : target === null
                                    ? `Compter le dhikr, ${count}`
                                    : `Count dhikr, ${count} of ${target}`,
                              )}
                              accessibilityState={{ disabled: countReachedTarget }}
                              disabled={countReachedTarget}
                              onPress={() => increment(countKey, target)}
                              style={styles.countRow}
                            >
                              <Text style={styles.tapHint}>
                                {languages ? "\u0627\u0636\u063a\u0637 \u0644\u0644\u0639\u062f" : translateUiText(checked, "Tap to count")}
                              </Text>
                              <View style={styles.countBadge}>
                                <Text style={styles.count}>
                                  {target === null ? count : `${count} / ${target}`}
                                </Text>
                              </View>
                            </TouchableOpacity>
                            <TouchableOpacity
                              accessibilityRole="button"
                              accessibilityLabel={languages ? "\u0625\u0639\u0627\u062f\u0629 \u0639\u062f\u0627\u062f \u0627\u0644\u0630\u0643\u0631" : translateUiText(checked, "Reset dhikr count")}
                              onPress={() => resetCount(countKey)}
                              style={styles.resetButton}
                            >
                              <MaterialIcons name="refresh" size={17} color={Colors.textGray} />
                              <Text style={styles.resetText}>
                                {languages ? "\u062a\u0635\u0641\u064a\u0631" : translateUiText(checked, "Reset")}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })}
                  </ScrollView>
                )}
              </View>
            </View>
          </Modal>
        </>
      )}
    </SafeAreaView>
  );
}

const createStyles = (themePalette) => {
  const palette = getThemePalette(themePalette).audioColors;
  return StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background },
  header: {  marginHorizontal: 20, flexDirection: "column", alignItems: "center", justifyContent: "space-between", gap: 10,marginTop:20 },
  headerIcon: { width: 56, height: 56, alignItems: "center", justifyContent: "center", borderRadius: 16, backgroundColor: AudioColors.accentMuted },
  title: { color: Colors.text, fontSize: 21, fontWeight: "700" },
  sourceCredit: { color: AudioColors.secondaryText, fontSize: 11, textAlign: "center", marginHorizontal: 20, marginTop: 6 },
  categoryGrid: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 190 },
  categoryRow: { justifyContent: "space-between", marginBottom: 10 },
  categoryChip: { minHeight: 112, paddingHorizontal: 8, paddingVertical: 12, alignItems: "center", justifyContent: "center", borderRadius: 18, borderWidth: 1, borderColor: AudioColors.separator, backgroundColor: AudioColors.surface },
  categoryChipSelected: { borderColor: AudioColors.accent, backgroundColor: AudioColors.accent },
  categoryText: { flexShrink: 1, color: AudioColors.secondaryText, fontSize: 15, lineHeight: 21, fontWeight: "600", textAlign: "center" },
  modalOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.58)" },
  modalSheet: { maxHeight: "84%", minHeight: "48%", paddingTop: 20, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderColor: AudioColors.separator, backgroundColor: palette.background, overflow: "hidden" },
  modalHeader: { minHeight: 64, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: AudioColors.separator },
  modalHeading: { flex: 1, paddingRight: 12 },
  modalEyebrow: { color: AudioColors.accent, fontSize: 9, fontWeight: "800", letterSpacing: 1.5 },
  modalTitle: { color: Colors.text, fontSize: 18, fontWeight: "700", marginTop: 4 },
  closeButton: { width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: 19, backgroundColor: AudioColors.elevated },
  categoryTextSelected: { color: AudioColors.background, fontWeight: "700" },
  list: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 200, gap: 12 },
  card: { padding: 18, borderRadius: 18, borderWidth: 1, borderColor: palette.separator, backgroundColor: palette.surface },
  dhikrTitle: { color: Colors.text, fontSize: 15, fontWeight: "700", marginBottom: 10 },
  arabic: { color: Colors.text, fontSize: 23, lineHeight: 42, textAlign: "right" },
  translation: { color: Colors.textGray, fontSize: 15, lineHeight: 24, marginTop: 12 },
  reference: { color: AudioColors.mutedText, fontSize: 11, marginTop: 10 },
  actionsRow: { flexDirection: "row", alignItems: "center", marginTop: 15, gap: 10 },
  countRow: { flex: 1, minHeight: 42, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tapHint: { color: AudioColors.accent, fontSize: 12, fontWeight: "600" },
  countBadge: { minWidth: 66, height: 36, paddingHorizontal: 12, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: AudioColors.accent },
  count: { color: AudioColors.background, fontSize: 13, fontWeight: "700" },
  resetButton: { height: 36, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, borderRadius: 18, backgroundColor: AudioColors.elevated },
  resetText: { color: Colors.textGray, fontSize: 11, fontWeight: "600" },
  stateContainer: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, paddingHorizontal: 24 },
  stateText: { color: AudioColors.secondaryText, fontSize: 14, textAlign: "center" },
  retryButton: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 18, backgroundColor: AudioColors.accent },
  retryText: { color: AudioColors.background, fontSize: 13, fontWeight: "700" },
  });
};
