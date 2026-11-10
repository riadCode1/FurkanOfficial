import { LocalizedAlert as Alert, LocalizedText as Text } from "@/components/LocalizedText";
import React, { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Goback from "../../../components/Goback";
import { AudioColors, Colors, themePalettes } from "../../../constants/Colors";
import { translateUiText } from "../../../constants/translations";
import { useGlobalContext } from "../../../context/GlobalProvider";

export default function ThemeColors() {
  const { checked, languages, themePalette, setThemePalette } = useGlobalContext();
  const [savingTheme, setSavingTheme] = useState(false);

  const chooseTheme = async (paletteId) => {
    if (savingTheme || paletteId === themePalette) return;

    setSavingTheme(true);
    try {
      await setThemePalette(paletteId);
    } catch (error) {
      console.error("Could not save the selected color palette:", error);
      Alert.alert("Could not change theme", "Please try again.");
    } finally {
      setSavingTheme(false);
    }
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: AudioColors.background }}
      edges={["top"]}
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-7 flex-row items-center justify-between">
          <Goback inline />
          <Text className="text-lg font-bold text-primary">
            {languages ? "ألوان المظهر" : "Theme colors"}
          </Text>
          <View className="h-[42px] w-[42px]" />
        </View>

        <Text className="mb-2 text-[28px] font-extrabold text-primary">
          {languages ? "اختر ألوان التطبيق" : "Choose your colors"}
        </Text>
        <Text className="mb-7 text-sm leading-5 text-secondary">
          {languages
            ? "اختر لوحة لتغيير خلفيات التطبيق ومكوناته وألوانه."
            : "Select a palette to change the app backgrounds, components, and colors."}
        </Text>

        <View className="gap-3">
          {Object.entries(themePalettes).map(([paletteId, palette]) => {
            const selected = themePalette === paletteId;
            return (
              <Pressable
                key={paletteId}
                accessibilityRole="radio"
                accessibilityLabel={`${translateUiText(checked, palette.name)}, ${
                  translateUiText(checked, selected ? "selected" : "not selected")
                }`}
                accessibilityState={{ checked: selected, disabled: savingTheme }}
                disabled={savingTheme}
                onPress={() => chooseTheme(paletteId)}
                className="min-h-[116px] flex-row items-center rounded-[22px] border p-4"
                style={({ pressed }) => ({
                  backgroundColor: selected
                    ? palette.audioColors.elevated
                    : AudioColors.surface,
                  borderColor: selected
                    ? palette.audioColors.accent
                    : AudioColors.separator,
                  opacity: pressed ? 0.82 : 1,
                })}
              >
                <View className="mr-4 flex-row">
                  {[
                    palette.audioColors.background,
                    palette.audioColors.surface,
                    palette.audioColors.accent,
                  ].map((color, index) => (
                    paletteId === "plum" && index === 2 ? (
                      <LinearGradient
                        key={`${color}-gradient`}
                        colors={themePalettes.plum.gradientColors}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={{
                          width: 36,
                          height: 36,
                          marginRight: -4,
                          borderRadius: 18,
                          borderWidth: 1,
                          borderColor: AudioColors.separator,
                        }}
                      />
                    ) : (
                      <View
                        key={color}
                        className="-mr-1 h-9 w-9 rounded-full border"
                        style={{
                          backgroundColor: color,
                          borderColor: AudioColors.separator,
                        }}
                      />
                    )
                  ))}
                </View>

                <View className="flex-1">
                  <Text className="text-base font-bold text-primary">
                    {palette.name}
                  </Text>
                  <Text className="mt-1 text-sm text-secondary">
                    {palette.description}
                  </Text>
                </View>

                {savingTheme && selected ? (
                  <ActivityIndicator color={Colors.blue} />
                ) : selected ? (
                  <MaterialIcons
                    name="check-circle"
                    size={23}
                    color={palette.audioColors.accent}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
});
