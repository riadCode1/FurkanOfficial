import { LocalizedText as Text } from "@/components/LocalizedText";
import React, { useEffect, useMemo, useState } from "react";
import { Keyboard, StyleSheet, TouchableOpacity, View } from "react-native";
import { Tabs, useRouter, useSegments } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useGlobalContext } from "../../context/GlobalProvider";
import { AudioColors, getThemePalette, themePalettes } from "../../constants/Colors";
import { translateUiText } from "../../constants/translations";
import BottomBar from "@/components/BottomBar";

const TAB_HEIGHT = 68;
const TABS = [
  { name: "(Home)", title: "Home", arTitle: "الرئيسية", iconName: "home", outlineIconName: "home-outline", href: "/(tabs)/(Home)/Index" },
  { name: "(Search)", title: "Search", arTitle: "بحث", iconName: "search", outlineIconName: "search-outline", href: "/(tabs)/(Search)/Searchs" },
  { name: "(Libraries)", title: "Library", arTitle: "المكتبة", iconName: "book", outlineIconName: "book-outline", href: "/(tabs)/(Libraries)/Library" },
  { name: "(Settings)", title: "Settings", arTitle: "الإعدادات", iconName: "settings", outlineIconName: "settings-outline", href: "/(tabs)/(Settings)/Setting" },
];

export default function TabsLayout() {
  const router = useRouter();
  const segments = useSegments();
  const insets = useSafeAreaInsets();
  const { languages, checked, themePalette, track, reciterAR, reciter, idReader, chapterId, arabicCH, setModalVisible } = useGlobalContext();
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [playerSheetOpen, setPlayerSheetOpen] = useState(false);
  const currentTab = TABS.find((tab) => (segments as string[]).includes(tab.name)) || TABS[0];
  // Keep tab positions identical in both languages; only the labels change.
  const visualTabs = TABS;
  const selectedIndex = visualTabs.findIndex((tab) => tab.name === currentTab.name);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  return (
    <View style={styles.root}>
      <Tabs screenOptions={{ headerShown: false, tabBarStyle: { display: "none" } }}>
        {TABS.map((tab) => (
          <Tabs.Screen key={tab.name} name={tab.name} options={{ title: languages ? tab.arTitle : translateUiText(checked, tab.title) }} />
        ))}
        <Tabs.Screen name="Tasbeeh" options={{ href: null, title: languages ? "\u062a\u0633\u0628\u064a\u062d" : translateUiText(checked, "Tasbeeh") }} />
        <Tabs.Screen name="Adhkar" options={{ href: null, title: languages ? "\u0627\u0644\u0623\u0630\u0643\u0627\u0631" : translateUiText(checked, "Adhkar") }} />
        <Tabs.Screen name="RuqyaShariya" options={{ href: null, title: languages ? "\u0627\u0644\u0631\u0642\u064a\u0629 \u0627\u0644\u0634\u0631\u0639\u064a\u0629" : translateUiText(checked, "Ruqya Shariah") }} />
        <Tabs.Screen name="Qibla" options={{ href: null, title: languages ? "\u0627\u0644\u0642\u0628\u0644\u0629" : translateUiText(checked, "Qibla Finder") }} />
      </Tabs>

      <LinearGradient
        pointerEvents="none"
        colors={["transparent", "rgba(0,0,0,0)", "rgba(0,0,0,0.5)"]}
        style={styles.bottomGradient}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      {!keyboardVisible && !playerSheetOpen && (
        <View
          style={[styles.tabBar, { height: 68 + insets.bottom }]}
        >
          <View style={[styles.tabsRow, { paddingBottom: insets.bottom }]}>
            {visualTabs.map((tab, index) => {
              const isActive = selectedIndex === index;
              return (
                <TouchableOpacity
                  key={tab.name}
                  accessibilityRole="tab"
                  accessibilityLabel={languages ? tab.arTitle : translateUiText(checked, tab.title)}
                  accessibilityState={{ selected: isActive }}
                  activeOpacity={0.8}
                  style={styles.tabItem}
                  onPress={() => router.navigate(tab.href as never)}
                >
                  <Ionicons name={(isActive ? tab.iconName : tab.outlineIconName) as never} size={24} color={isActive ? styles.activeLabel.color : AudioColors.secondaryText} />
                  <Text style={[styles.label, languages && styles.arabicLabel, isActive && styles.activeLabel]}>
                    {languages ? tab.arTitle : tab.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {!keyboardVisible && track && (
        <BottomBar
          reciterAR={reciterAR}
          setModalVisible={setModalVisible}
          idReader={idReader}
          chapterId={chapterId}
          arabicCH={arabicCH}
          name={reciter}
          onSheetChange={setPlayerSheetOpen}
        />
      )}
    </View>
  );
}

const createStyles = (themePalette: keyof typeof themePalettes) => {
  const palette = getThemePalette(themePalette);
  return StyleSheet.create({
  root: { flex: 1 },
  bottomGradient: { position: "absolute", bottom: 0, left: 0, right: 0, height: 130 },
  tabBar: {
    position: "absolute",
    left: 0,
    right: 0,
    height: TAB_HEIGHT,
    bottom: 0,
    overflow: "hidden",
    borderTopWidth: 1,
    borderTopColor: palette.audioColors.separator,
    backgroundColor: palette.audioColors.surface,
  },
  tabsRow: {
    flex: 1,
    direction: "ltr",
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    zIndex: 2,
  },
  tabItem: { flex: 1, height: "100%", alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  label: {
    color: palette.audioColors.secondaryText,
    fontSize: 10,
    fontWeight: "400",
    marginTop: 4,
    textAlign: "center",
  },
  activeLabel: { color: palette.audioColors.accent, fontWeight: "600" },
  arabicLabel: { color: palette.audioColors.secondaryText, writingDirection: "rtl" },
  });
};
