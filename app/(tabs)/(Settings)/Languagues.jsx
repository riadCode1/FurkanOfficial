import {LocalizedText as Text, LocalizedAlert as Alert} from "@/components/LocalizedText";
import React, { useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "../../../constants/Colors";
import { images } from "../../../constants/images";
import { useGlobalContext } from "../../../context/GlobalProvider";
import Goback from "../../../components/Goback";
import { translateUiText } from "../../../constants/translations";

const LANGUAGES = [
  {
    value: "en",
    name: "English",
    subtitle: "United States",
    icon: "language",
  },
  {
    value: "ar",
    name: "العربية",
    subtitle: "المملكة العربية السعودية",
    icon: "translate",
  },
  {
    value: "fr",
    name: "French",
    subtitle: "French · France",
    icon: "language",
  },
];

const Languages = () => {
  const { languages, checked, setLanguages } = useGlobalContext();
  const [saving, setSaving] = useState(false);

  const chooseLanguage = async (value) => {
    if (saving || checked === value) return;
    setSaving(true);
    try {
      await setLanguages(value);
    } catch (error) {
      console.error("Could not change app language:", error);
      const isArabic = value === "ar";
      Alert.alert(
        isArabic
          ? "تعذر تغيير اللغة"
          : translateUiText(value, "Could not change language"),
        isArabic
          ? "يرجى إغلاق التطبيق وإعادة فتحه لتطبيق اللغة الجديدة."
          : translateUiText(
              value,
              "Please close and reopen the app to apply the new language.",
            ),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <Image source={images.authPattern} contentFit="cover" style={styles.pattern} />
      <LinearGradient
        pointerEvents="none"
        colors={[Colors.background, Colors.backgroundTint, Colors.background]}
        locations={[0, 0.48, 1]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View className="h-11 flex-row items-center justify-between">
            <Goback inline />
            <Text className="text-lg font-bold text-primary">
              {languages ? "اللغة" : "Language"}
            </Text>
            <View className="h-[42px] w-[42px]" />
          </View>

          <View className="mt-9 items-center">
            <View className="h-[76px] w-[76px] items-center justify-center rounded-[26px] border border-theme-border bg-elevated">
              <MaterialIcons name="translate" size={36} color={Colors.blue} />
            </View>
            <Text className="mt-6 text-center text-[28px] font-extrabold leading-9 text-primary">
              {languages ? "اختر لغتك" : "Choose your language"}
            </Text>
            <Text className="mt-2 max-w-[310px] text-center text-sm leading-[22px] text-secondary">
              {languages
                ? "اختر اللغة التي تفضلها لاستخدام الفرقان."
                : "Choose the language you’d like to use in Furkan."}
            </Text>
          </View>

          <View className="mt-10">
            <View className={`mb-3 flex-row items-center justify-between ${languages ? "flex-row-reverse" : ""}`}>
              <Text className="text-sm font-bold uppercase tracking-[1.4px] text-secondary">
                {languages ? "اللغات المتاحة" : "Available languages"}
              </Text>
              <Text className="text-xs font-semibold text-secondary">
                {languages ? "٣ خيارات" : "3 options"}
              </Text>
            </View>

            <View className="gap-3">
              {LANGUAGES.map((option) => {
                const selected = checked === option.value;
                const isOptionArabic = option.value === "ar";
                const accessibilityOptionName = translateUiText(checked, option.name);
                const accessibilityState = checked === "ar"
                  ? (selected ? "محدد" : "غير محدد")
                  : checked === "fr"
                    ? (selected ? "sélectionné" : "non sélectionné")
                    : (selected ? "selected" : "not selected");
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    accessibilityLabel={`${accessibilityOptionName}, ${accessibilityState}`}
                    accessibilityState={{ checked: selected, disabled: saving }}
                    disabled={saving}
                    onPress={() => chooseLanguage(option.value)}
                    className={`min-h-[92px] flex-row items-center gap-4 rounded-[22px] border px-4 ${
                      languages ? "flex-row-reverse" : ""
                    } ${
                      selected
                        ? "border-accent bg-elevated"
                        : "border-theme-border bg-surface"
                    }`}
                    style={({ pressed }) => pressed && styles.pressed}
                  >
                    <View
                      className={`h-[54px] w-[54px] items-center justify-center rounded-[18px] ${
                        selected ? "bg-accent" : "bg-background"
                      }`}
                    >
                                    {isOptionArabic ? (
                                      <MaterialCommunityIcons
                                        name="abjad-arabic"
                                        size={26}
                                        color={selected ? Colors.background : Colors.textGray}
                                      />
                                    ) : (
                                      <MaterialIcons
                                        name={option.icon}
                                        size={26}
                                        color={selected ? Colors.background : Colors.textGray}
                                      />
                                    )}
                                  </View>

                    <View className={`flex-1 ${isOptionArabic ? "items-end" : "items-start"}`}>
                      <Text
                        className={`text-[19px] font-bold text-primary ${
                          isOptionArabic ? "text-right" : "text-left"
                        }`}
                      >
                        {option.name}
                      </Text>
                      <Text
                        className={`mt-1 text-xs font-medium text-secondary ${
                          isOptionArabic ? "text-right" : "text-left"
                        }`}
                      >
                        {option.subtitle}
                      </Text>
                    </View>

                    <View
                      className={`h-7 w-7 items-center justify-center rounded-full border ${
                        selected
                          ? "border-accent bg-accent"
                          : "border-theme-border bg-transparent"
                      }`}
                    >
                      {saving && selected ? (
                        <ActivityIndicator size="small" color={Colors.background} />
                      ) : selected ? (
                        <MaterialIcons name="check" size={18} color={Colors.background} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="mt-6 flex-row items-start gap-3 rounded-2xl border border-theme-border bg-surface p-4">
            <MaterialIcons name="info-outline" size={19} color={Colors.blue} />
            <Text className="flex-1 text-xs leading-5 text-secondary">
              {languages
                ? "سيُعاد تشغيل التطبيق تلقائيًا عند تغيير اتجاه اللغة."
                : "The app will restart automatically when changing the language direction."}
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 28,
  },
  pattern: { ...StyleSheet.absoluteFillObject, opacity: 0.08 },
  pressed: { opacity: 0.82 },
});

export default Languages;
