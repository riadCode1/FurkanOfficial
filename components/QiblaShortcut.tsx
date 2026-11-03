import { LocalizedText as Text } from "@/components/LocalizedText";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Link } from "expo-router";
import React from "react";
import { Pressable, View } from "react-native";
import { useGlobalContext } from "@/context/GlobalProvider";
import { translateUiText } from "@/constants/translations";
import { getThemePalette } from "@/constants/Colors";

type QiblaShortcutProps = {
  languages: boolean;
  currentLocation?: {
    latitude?: number | string | null;
    longitude?: number | string | null;
    city?: string | null;
    country?: string | null;
  } | null;
};

export default function QiblaShortcut({ languages, currentLocation }: QiblaShortcutProps) {
  const { checked, themePalette } = useGlobalContext();
  const compassColor = themePalette === "ocean"
    ? getThemePalette(themePalette).audioColors.accent
    : "#78BEFF";
  const hasCoordinates =
    currentLocation?.latitude !== null && currentLocation?.latitude !== undefined &&
    currentLocation?.longitude !== null && currentLocation?.longitude !== undefined &&
    Number.isFinite(Number(currentLocation.latitude)) &&
    Number.isFinite(Number(currentLocation.longitude));
  const qiblaRoute = {
    pathname: "/(tabs)/Qibla" as const,
    params: hasCoordinates
      ? {
          latitude: String(currentLocation?.latitude),
          longitude: String(currentLocation?.longitude),
          city: currentLocation?.city ?? "",
          country: currentLocation?.country ?? "",
        }
      : {},
  };

  return (
    <Link href={qiblaRoute} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={translateUiText(
          checked,
          languages ? "افتح محدد القبلة" : "Open Qibla finder",
        )}
        className="min-h-[78px] min-w-0 flex-1 flex-row items-center gap-2 rounded-[17px] border border-[rgba(120,190,255,0.18)] bg-surface px-2.5 py-2.5"
      >
        <View className="h-[38px] w-[38px] items-center justify-center rounded-[13px] bg-[rgba(120,190,255,0.12)]">
          <MaterialCommunityIcons name="compass-outline" size={22} color={compassColor} />
        </View>
        <View className="min-w-0 flex-1 gap-1">
          <Text numberOfLines={1} className="text-[13px] font-bold text-primary">
            {languages ? "القبلة" : "Qibla"}
          </Text>
          <Text numberOfLines={1} className="text-[10px] text-secondary">
            {languages ? "اتجاه دقيق" : "Live direction"}
          </Text>
        </View>
        <MaterialCommunityIcons name={languages ? "chevron-left" : "chevron-right"} size={20} color="#829084" />
      </Pressable>
    </Link>
  );
}
