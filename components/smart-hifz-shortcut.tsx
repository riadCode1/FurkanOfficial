import { LocalizedText as Text } from "@/components/LocalizedText";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Link } from "expo-router";
import React from "react";
import { Pressable, View } from "react-native";
import { useGlobalContext } from "@/context/GlobalProvider";
import { getThemePalette } from "@/constants/Colors";
import { translateUiText } from "@/constants/translations";

type SmartHifzShortcutProps = {
  languages: boolean;
};

export default function SmartHifzShortcut({ languages }: SmartHifzShortcutProps) {
  const { checked, themePalette } = useGlobalContext();
  const palette = getThemePalette(themePalette);
  return (
    <Link href="/(tabs)/(Home)/SmartHifz" asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={translateUiText(
          checked,
          languages ? "فتح حفظ القرآن" : "Open Smart Hifz",
        )}
        className={`min-h-[78px] flex-row items-center gap-3 rounded-[17px] border bg-elevated px-3 py-2.5 ${themePalette === "plum" ? "border-[rgba(93,71,82,0.16)]" : "border-[rgba(214,179,106,0.2)]"}`}
      >
        <View className="h-[42px] w-[42px] items-center justify-center rounded-[14px] bg-elevated">
          <MaterialCommunityIcons
            name="book-open-page-variant"
            size={23}
            color={themePalette === "plum" ? palette.audioColors.accent : "#D6B36A"}
          />
        </View>
        <View className="min-w-0 flex-1 gap-1">
          <Text numberOfLines={1} className="text-sm font-bold text-primary">
            {languages ? "حفظ القرآن" : "Smart Hifz"}
          </Text>
          <Text numberOfLines={1} className="text-[11px] text-secondary">
            {languages ? "احفظ الآيات وراجعها" : "Learn new verses and review what you know."}
          </Text>
        </View>
        <MaterialCommunityIcons
          name={languages ? "chevron-left" : "chevron-right"}
          size={21}
          color="#829084"
        />
      </Pressable>
    </Link>
  );
}
