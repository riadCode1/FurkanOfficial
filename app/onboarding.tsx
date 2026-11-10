import { LocalizedText as Text, LocalizedTextInput as TextInput } from "@/components/LocalizedText";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useState } from "react";
import { AppState, ActivityIndicator, Keyboard, KeyboardAvoidingView, Linking, Pressable, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors, themePalettes } from "@/constants/Colors";
import { translateUiText } from "@/constants/translations";
import { images } from "@/constants/images";
import { useGlobalContext } from "@/context/GlobalProvider";
import { LanguageProvider, type AppLanguage } from "@/constants/languageContext";
import { setDeviceLocation } from "@/lib/location";
import * as Location from "expo-location";
import {
  cancelNotificationsByType,
  refreshPrayerNotifications,
  scheduleAdhkarReminders,
} from "@/constants/notificationReminders";

const ONBOARDING_COMPLETE_KEY = "firstRunOnboardingCompleteV1";
const USER_NAME_KEY = "userName";
const LANGUAGES = [
  { value: "en", label: "English", subtitle: "English · United States" },
  { value: "ar", label: "العربية", subtitle: "Arabic · Saudi Arabia" },
  { value: "fr", label: "French", subtitle: "French · France" },
] as const;

type PermissionState = "idle" | "granted" | "denied" | "unavailable";

export default function OnboardingScreen() {
  const { checked, setLanguages, setCurrentLocation, currentLocation, themePalette, setThemePalette } =
    useGlobalContext();
  const [step, setStep] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState<AppLanguage>(checked);
  const [userName, setUserName] = useState("");
  const [prayerAlertsEnabled, setPrayerAlertsEnabled] = useState(false);
  const [adhkarRemindersEnabled, setAdhkarRemindersEnabled] = useState(false);
  const [notificationPermission, setNotificationPermission] =
    useState<PermissionState>("idle");
  const [locationPermission, setLocationPermission] =
    useState<PermissionState>("idle");
  const [canAskNotificationsAgain, setCanAskNotificationsAgain] =
    useState(true);
  const [canAskLocationAgain, setCanAskLocationAgain] = useState(true);
  const [permissionLoading, setPermissionLoading] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const [error, setError] = useState("");
  const isArabic = selectedLanguage === "ar";

  const chooseTheme = async (paletteId: string) => {
    if (savingTheme || paletteId === themePalette) return;
    setSavingTheme(true);
    try {
      await setThemePalette(paletteId);
    } catch (cause) {
      console.error("Could not save onboarding color palette:", cause);
      setError("Could not save your color palette. Please try again.");
    } finally {
      setSavingTheme(false);
    }
  };

  useEffect(() => {
    setSelectedLanguage(checked);
  }, [checked]);

  useEffect(() => {
    let active = true;

    void Promise.all([
      AsyncStorage.getItem(USER_NAME_KEY),
      AsyncStorage.getItem("prayerNotificationsEnabled"),
      AsyncStorage.getItem("notificationsEnabled"),
      AsyncStorage.getItem("adhkarRemindersEnabled"),
    ])
      .then(
        ([
          savedName,
          prayerPreference,
          legacyPrayerPreference,
          adhkarPreference,
        ]) => {
          if (!active) return;
          setUserName(savedName ?? "");
          const savedPrayerPreference =
            prayerPreference ?? legacyPrayerPreference;
          if (savedPrayerPreference !== null)
            setPrayerAlertsEnabled(savedPrayerPreference === "true");
          if (adhkarPreference !== null)
            setAdhkarRemindersEnabled(adhkarPreference === "true");
        },
      )
      .catch((cause) =>
        console.warn("Could not load onboarding preferences:", cause),
      );

    const refreshPermissions = async () => {
      try {
        const [notifications, location] = await Promise.all([
          Notifications.getPermissionsAsync(),
          Location.getForegroundPermissionsAsync(),
        ]);
        if (!active) return;

        setNotificationPermission(
          notifications.granted || notifications.status === "granted"
            ? "granted"
            : "denied",
        );
        setLocationPermission(
          location.granted || location.status === "granted"
            ? "granted"
            : "denied",
        );
        setCanAskNotificationsAgain(notifications.canAskAgain);
        setCanAskLocationAgain(location.canAskAgain);
      } catch (cause) {
        console.error("Could not read onboarding permissions:", cause);
        if (active) {
          setNotificationPermission("unavailable");
          setLocationPermission("unavailable");
          setError(
            isArabic
              ? "تعذر التحقق من الأذونات. يرجى المحاولة مرة أخرى."
              : "Could not check permissions. Please try again.",
          );
        }
      }
    };

    void refreshPermissions();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshPermissions();
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, [isArabic]);

  const enableNotifications = useCallback(async () => {
    if (permissionLoading) return;
    setPermissionLoading(true);
    setError("");
    try {
      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("default", {
          name: "General reminders",
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      }

      const existing = await Notifications.getPermissionsAsync();
      if (!existing.canAskAgain && !existing.granted) {
        await Linking.openSettings();
        return false;
      }
      const result = existing.granted
        ? existing
        : await Notifications.requestPermissionsAsync();
      const granted = result.granted || result.status === "granted";
      setNotificationPermission(granted ? "granted" : "denied");
      setCanAskNotificationsAgain(result.canAskAgain);
      return granted;
    } catch (cause) {
      console.error(
        "Could not request notification permission during onboarding:",
        cause,
      );
      setNotificationPermission("unavailable");
      setError(
        isArabic
          ? "تعذر طلب إذن الإشعارات. يرجى المحاولة مرة أخرى."
          : "Could not request notification access. Please try again.",
      );
      return false;
    } finally {
      setPermissionLoading(false);
    }
  }, [isArabic, permissionLoading]);

  const openPermissionSettings = useCallback(async () => {
    if (permissionLoading) return;
    setPermissionLoading(true);
    setError("");
    try {
      await Linking.openSettings();
    } catch (cause) {
      console.error("Could not open app permission settings:", cause);
      setError(
        isArabic
          ? "تعذر فتح الإعدادات. افتح إعدادات التطبيق يدويًا."
          : "Could not open settings. Please open the app settings manually.",
      );
    } finally {
      setPermissionLoading(false);
    }
  }, [isArabic, permissionLoading]);

  const enableLocation = useCallback(async () => {
    if (permissionLoading) return;
    setPermissionLoading(true);
    setError("");
    try {
      const existing = await Location.getForegroundPermissionsAsync();
      if (!existing.canAskAgain && !existing.granted) {
        await Linking.openSettings();
        return;
      }
      const result = existing.granted
        ? existing
        : await Location.requestForegroundPermissionsAsync();
      const granted = result.granted || result.status === "granted";
      setLocationPermission(granted ? "granted" : "denied");
      setCanAskLocationAgain(result.canAskAgain);
      if (granted) await setDeviceLocation(setCurrentLocation);
    } catch (cause) {
      console.error("Could not enable location during onboarding:", cause);
      setError(
        isArabic
          ? "تعذر طلب إذن الموقع. يرجى المحاولة مرة أخرى."
          : "Could not request location access. Please try again.",
      );
    } finally {
      setPermissionLoading(false);
    }
  }, [isArabic, permissionLoading, setCurrentLocation]);

  const finishOnboarding = async () => {
    if (finishing) return;
    setFinishing(true);
    setError("");
    try {
      const trimmedUserName = userName.trim();
      if (trimmedUserName) {
        await AsyncStorage.setItem(USER_NAME_KEY, trimmedUserName);
      } else {
        await AsyncStorage.removeItem(USER_NAME_KEY);
      }
      const canSendNotifications = notificationPermission === "granted";
      const shouldEnablePrayerAlerts =
        prayerAlertsEnabled && canSendNotifications;
      const shouldEnableAdhkarReminders =
        adhkarRemindersEnabled && canSendNotifications;
      await AsyncStorage.setItem(
        "notificationsEnabled",
        String(shouldEnablePrayerAlerts),
      );
      await AsyncStorage.setItem(
        "prayerNotificationsEnabled",
        String(shouldEnablePrayerAlerts),
      );
      await AsyncStorage.setItem(
        "adhkarRemindersEnabled",
        String(shouldEnableAdhkarReminders),
      );
      try {
        if (!shouldEnableAdhkarReminders) {
          await cancelNotificationsByType("adhkar-reminder");
        } else {
          await scheduleAdhkarReminders(selectedLanguage);
        }
        if (!shouldEnablePrayerAlerts) {
          await cancelNotificationsByType("prayer-time");
        } else if (currentLocation) {
          void refreshPrayerNotifications(
            currentLocation,
            selectedLanguage,
          ).catch((cause) =>
            console.warn(
              "Could not schedule prayer alerts during onboarding:",
              cause,
            ),
          );
        }
      } catch (cause) {
        console.warn(
          "Could not apply notification preferences during onboarding:",
          cause,
        );
      }
      await AsyncStorage.setItem(ONBOARDING_COMPLETE_KEY, "true");
      await setLanguages(selectedLanguage);
      router.replace("/(tabs)/(Home)/Index");
    } catch (cause) {
      console.error("Could not finish onboarding:", cause);
      try {
        await AsyncStorage.removeItem(ONBOARDING_COMPLETE_KEY);
      } catch (storageError) {
        console.error(
          "Could not reset onboarding completion after a failure:",
          storageError,
        );
      }
      setError(
        isArabic
          ? "تعذر حفظ الإعدادات. يرجى المحاولة مرة أخرى."
          : "Could not save your preferences. Please try again.",
      );
    } finally {
      setFinishing(false);
    }
  };

  const advance = () => {
    Keyboard.dismiss();
    if (step < 4) {
      setError("");
      setStep((current) => current + 1);
      if (
        step === 3 &&
        locationPermission !== "granted" &&
        canAskLocationAgain
      ) {
        void enableLocation();
      }
      return;
    }
    void finishOnboarding();
  };

  const permissionStatusText = (status: PermissionState) => {
    if (status === "granted") return isArabic ? "تم السماح" : "Allowed";
    if (status === "denied")
      return isArabic
        ? "غير مسموح · يمكنك المتابعة"
        : "Not allowed · you can continue";
    if (status === "unavailable")
      return isArabic ? "غير متاح الآن" : "Unavailable";
    return isArabic ? "اختياري" : "Optional";
  };

  return (
    <LanguageProvider language={selectedLanguage}>
    <View style={styles.background}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topBar}>
          {step > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isArabic ? "رجوع" : "Go back"}
              onPress={() => {
                setError("");
                setStep((current) => Math.max(0, current - 1));
              }}
              style={[styles.backButton, isArabic && styles.backButtonArabic]}
            >
              <MaterialIcons
                name={isArabic ? "arrow-forward" : "arrow-back"}
                size={20}
                color="#F4F1E8"
              />
            </Pressable>
          ) : null}
          <Image
            source={images.authLogo}
            contentFit="contain"
            accessibilityLabel={isArabic ? "شعار الفرقان" : "Furkan logo"}
            style={styles.logo}
          />
          <Text style={[styles.stepLabel, isArabic && styles.stepLabelArabic]}>
            {isArabic ? `الخطوة ${step + 1} من 5` : `STEP ${step + 1} OF 5`}
          </Text>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 1, max: 5, now: step + 1 }}
          style={styles.stepProgressTrack}
        >
          <View
            style={[
              styles.stepProgressFill,
              { width: `${((step + 1) / 5) * 100}%` },
            ]}
          />
        </View>

        <KeyboardAvoidingView
          style={styles.content}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            style={styles.stepContent}
            contentContainerStyle={styles.stepContentContainer}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {step === 0 ? (
              <>
                <Text style={[styles.eyebrow, isArabic && styles.textRight]}>
                  {isArabic ? "أهلاً بك في الفرقان" : "WELCOME TO FURKAN"}
                </Text>
                <Text style={[styles.title, isArabic && styles.textRight]}>
                  {isArabic
                    ? "رفيقك في رحلتك مع القرآن"
                    : "Your companion for a closer Quran journey"}
                </Text>
                <Text style={[styles.description, isArabic && styles.textRight]}>
                  {isArabic
                    ? "استمع إلى قرائك المفضلين، وتصفّح السور، وتابع مواقيت الصلاة والأذكار في مكان واحد."
                    : "Listen to your favorite reciters, explore every Surah, and keep prayer times and daily remembrance close."}
                </Text>

                <View style={styles.introFeatures}>
                  <IntroFeature
                    icon="headphones"
                    title={isArabic ? "استمع للقرآن" : "Listen to Quran"}
                    detail={
                      isArabic
                        ? "سور وقراء تختارهم"
                        : "Surahs and reciters you choose"
                    }
                    isArabic={isArabic}
                  />
                  <IntroFeature
                    icon="school"
                    title={isArabic ? "حفظ ذكي للقرآن" : "Smart Hifz"}
                    detail={
                      isArabic
                        ? "احفظ الآيات وراجع تقدمك"
                        : "Memorize verses and track your progress"
                    }
                    isArabic={isArabic}
                  />
                  <IntroFeature
                    icon="access-time"
                    title={isArabic ? "اعرف وقت الصلاة" : "Know prayer times"}
                    detail={
                      isArabic
                        ? "مواقيت محلية واتجاه القبلة"
                        : "Local times and Qibla direction"
                    }
                    isArabic={isArabic}
                  />
                  <IntroFeature
                    icon="favorite-border"
                    title={
                      isArabic ? "حافظ على وردك" : "Keep your daily practice"
                    }
                    detail={
                      isArabic
                        ? "أذكار الصباح والمساء"
                        : "Morning and evening adhkar"
                    }
                    isArabic={isArabic}
                  />
                </View>

                <View style={styles.availableLanguagesHeading}>
                  <Text style={styles.availableLanguagesTitle}>
                    {isArabic ? "لغة التطبيق" : "App language"}
                  </Text>
                  <Text style={styles.availableLanguagesCount}>
                    {isArabic ? "٣ خيارات" : "3 options"}
                  </Text>
                </View>
                <View style={styles.languageOptions}>
                  {LANGUAGES.map((language) => {
                    const selected = selectedLanguage === language.value;
                    return (
                      <Pressable
                        key={language.value}
                        accessibilityRole="radio"
                        accessibilityLabel={`${language.label}, ${
                          selected
                            ? isArabic
                              ? "محدد"
                              : "selected"
                            : isArabic
                              ? "غير محدد"
                              : "not selected"
                        }`}
                        accessibilityState={{ checked: selected }}
                        onPress={() => setSelectedLanguage(language.value)}
                        style={({ pressed }) => [
                          styles.languageOption,
                          selected && styles.languageOptionSelected,
                          isArabic && styles.languageOptionArabic,
                          pressed && styles.pressed,
                        ]}
                      >
                        <View
                          style={[
                            styles.languageCopy,
                            isArabic && styles.rowReverse,
                          ]}
                        >
                          <View
                            style={[
                              styles.languageIcon,
                              selected && styles.languageIconSelected,
                            ]}
                          >
                            {language.value === "ar" ? (
                              <MaterialCommunityIcons
                                name="abjad-arabic"
                                size={25}
                                color={selected ? Colors.background : "#B9C4B8"}
                              />
                            ) : (
                              <MaterialIcons
                                name="language"
                                size={25}
                                color={selected ? Colors.background : "#B9C4B8"}
                              />
                            )}
                          </View>
                          <View style={styles.languageTextGroup}>
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.languageName,
                                language.value === "ar" && styles.textRight,
                              ]}
                            >
                              {language.label}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.languageDetail,
                                language.value === "ar" && styles.textRight,
                              ]}
                            >
                              {language.subtitle}
                            </Text>
                          </View>

                          <View
                            style={[
                              styles.languageCheck,
                              selected && styles.languageCheckSelected,
                            ]}
                          >
                            {selected ? (
                              <MaterialIcons
                                name="check"
                                size={18}
                                color={Colors.background}
                              />
                            ) : null}
                          </View>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : step === 1 ? (
              <View style={styles.paletteStep}>
                <View style={styles.paletteHero}>
                  <Image
                    source={images.onboardingArtwork}
                    contentFit="cover"
                    style={styles.paletteHeroImage}
                  />
                  <LinearGradient
                    colors={["rgba(5, 15, 34, 0.06)", "rgba(5, 15, 34, 0.88)"]}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.paletteHeroCopy}>
                    <Text style={[styles.paletteHeroTitle, isArabic && styles.textRight]}>
                      {isArabic ? "اختر مظهرك" : "Choose your theme"}
                    </Text>
                    <Text style={[styles.paletteHeroDescription, isArabic && styles.textRight]}>
                      {isArabic
                        ? "خصص تجربتك مع ألوان جميلة."
                        : "Personalize your experience with a beautiful theme."}
                    </Text>
                  </View>
                </View>
                <View style={styles.paletteOptions}>
                  {Object.entries(themePalettes).map(([paletteId, palette]) => {
                    const selected = themePalette === paletteId;
                    return (
                      <Pressable
                        key={paletteId}
                        accessibilityRole="radio"
                        accessibilityLabel={`${translateUiText(
                          selectedLanguage,
                          palette.name,
                        )}, ${translateUiText(
                          selectedLanguage,
                          selected ? "selected" : "not selected",
                        )}`}
                        accessibilityState={{ checked: selected, disabled: savingTheme }}
                        disabled={savingTheme}
                        onPress={() => void chooseTheme(paletteId)}
                        style={({ pressed }) => [
                          styles.paletteOption,
                          {
                            backgroundColor: palette.audioColors.background,
                            borderColor: selected
                              ? palette.audioColors.accent
                              : palette.audioColors.separator,
                            borderWidth: selected ? 2 : 1,
                            shadowColor: palette.audioColors.accent,
                            shadowOpacity: selected ? 0.3 : 0,
                            shadowRadius: selected ? 10 : 0,
                            shadowOffset: { width: 0, height: 0 },
                          },
                          pressed && styles.pressed,
                          isArabic && styles.rowReverse,
                        ]}
                      >
                        <View style={styles.paletteOptionCopy}>
                          <View style={[styles.paletteOptionHeading, isArabic && styles.rowReverse]}>
                            <View
                              style={[
                                styles.paletteColorDot,
                                {
                                  backgroundColor: palette.audioColors.accent,
                                  borderColor: palette.audioColors.text,
                                },
                              ]}
                            />
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.paletteName,
                                { color: palette.audioColors.text },
                                isArabic && styles.textRight,
                              ]}
                            >
                              {translateUiText(selectedLanguage, palette.name)}
                            </Text>
                          </View>
                          <Text
                            numberOfLines={2}
                            style={[
                              styles.paletteDescription,
                              { color: palette.audioColors.secondaryText },
                              isArabic && styles.textRight,
                            ]}
                          >
                            {translateUiText(selectedLanguage, palette.description)}
                          </Text>
                          <View style={[styles.paletteSwatches, isArabic && styles.rowReverse]}>
                            {[
                              palette.audioColors.background,
                              palette.audioColors.surface,
                              palette.audioColors.accent,
                              palette.audioColors.secondaryText,
                            ].map((color) => (
                              <View
                                key={color}
                                style={[
                                  styles.paletteSwatch,
                                  {
                                    backgroundColor: color,
                                    borderColor: palette.audioColors.separator,
                                  },
                                ]}
                              />
                            ))}
                          </View>
                        </View>
                        <View
                          style={[
                            styles.palettePreview,
                            {
                              backgroundColor: palette.audioColors.surface,
                              borderColor: palette.audioColors.separator,
                            },
                          ]}
                        >
                          <View style={styles.palettePreviewHeader}>
                            <MaterialIcons
                              name="menu-book"
                              size={12}
                              color={palette.audioColors.accent}
                            />
                            <View
                              style={[
                                styles.palettePreviewDot,
                                { backgroundColor: palette.audioColors.secondaryText },
                              ]}
                            />
                          </View>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.palettePreviewArabic,
                              { color: palette.audioColors.text },
                            ]}
                          >
                            بِسْمِ اللَّهِ
                          </Text>
                          <View
                            style={[
                              styles.palettePreviewTag,
                              { backgroundColor: palette.audioColors.elevated },
                            ]}
                          >
                            <Text
                              numberOfLines={1}
                              style={[
                                styles.palettePreviewLabel,
                                { color: palette.audioColors.accent },
                              ]}
                            >
                              Al-Fatiha · 1
                            </Text>
                          </View>
                        </View>
                        {selected ? (
                          <MaterialIcons
                            name="check-circle"
                            style={styles.paletteSelectedCheck}
                            size={25}
                            color={palette.audioColors.accent}
                          />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : step === 2 ? (
              <View style={styles.nameStep}>
                <View style={styles.permissionIcon}>
                  <MaterialIcons
                    name="person-outline"
                    size={42}
                    color={Colors.blue}
                  />
                </View>
                <Text style={[styles.eyebrow, isArabic && styles.textRight]}>
                  {isArabic ? "تخصيص تجربتك" : "MAKE IT YOURS"}
                </Text>
                <Text style={[styles.title, isArabic && styles.textRight]}>
                  {isArabic ? "اختر اسم المستخدم" : "Choose a username"}
                </Text>
                <Text
                  style={[styles.description, isArabic && styles.textRight]}
                >
                  {isArabic
                    ? "سيظهر اسمك في رسالة الترحيب على الصفحة الرئيسية. هذه الخطوة اختيارية."
                    : "Your username will appear in the Home greeting. This step is optional."}
                </Text>
                <TextInput
                  accessibilityLabel={isArabic ? "اسم المستخدم" : "Your name"}
                  autoCapitalize="words"
                  autoCorrect={false}
                  maxLength={32}
                  onChangeText={setUserName}
                  onSubmitEditing={advance}
                  placeholder={
                    isArabic ? "اكتب اسم المستخدم" : "Enter a username"
                  }
                  placeholderTextColor="#829084"
                  returnKeyType="done"
                  style={[styles.nameInput, isArabic && styles.textRight]}
                  value={userName}
                />
                <Text
                  style={[styles.optionalNote, isArabic && styles.textRight]}
                >
                  {isArabic
                    ? "يمكنك تركه فارغًا والمتابعة."
                    : "You can leave it blank and continue."}
                </Text>
              </View>
            ) : step === 3 ? (
              <PermissionStep
                isArabic={isArabic}
                icon="notifications-active"
                title={isArabic ? "اختر تذكيراتك" : "Choose your reminders"}
                description={
                  isArabic
                    ? "فعّل تنبيهات الأذان وأذكار الصباح والمساء. يمكنك اختيار ما تريد وتغييره لاحقًا من الإعدادات."
                    : "Choose which reminders you want. One system permission enables both; you can change these choices later in Settings."
                }
                buttonLabel={
                  notificationPermission === "granted"
                    ? isArabic
                      ? "تم السماح بالإشعارات"
                      : "Notifications allowed"
                    : notificationPermission === "denied" &&
                        !canAskNotificationsAgain
                      ? isArabic
                        ? "افتح إعدادات التطبيق"
                        : "Open app settings"
                      : isArabic
                        ? "السماح بالإشعارات"
                        : "Allow notifications"
                }
                status={permissionStatusText(notificationPermission)}
                onPress={() =>
                  void (notificationPermission === "denied" &&
                  !canAskNotificationsAgain
                    ? openPermissionSettings()
                    : enableNotifications())
                }
                enabled={notificationPermission === "granted"}
                loading={permissionLoading}
              >
                <PreferenceRow
                  isArabic={isArabic}
                  icon="notifications-active"
                  title={isArabic ? "تنبيهات الأذان" : "Adhan alerts"}
                  detail={
                    notificationPermission === "granted"
                      ? isArabic
                        ? "عند دخول وقت الصلاة"
                        : "At each prayer time"
                      : isArabic
                        ? "اضغط للسماح بالتنبيهات"
                        : "Tap to allow notifications"
                  }
                  value={
                    prayerAlertsEnabled && notificationPermission === "granted"
                  }
                  onChange={(enabled) => {
                    if (!enabled) {
                      setPrayerAlertsEnabled(false);
                      return;
                    }
                    void enableNotifications().then((granted) => {
                      if (granted) setPrayerAlertsEnabled(true);
                    });
                  }}
                  disabled={permissionLoading}
                />
                <PreferenceRow
                  isArabic={isArabic}
                  icon="wb-twilight"
                  title={
                    isArabic
                      ? "أذكار الصباح والمساء"
                      : "Morning and evening adhkar"
                  }
                  detail={
                    notificationPermission === "granted"
                      ? isArabic
                        ? "تذكيران يوميًا"
                        : "Two gentle reminders each day"
                      : isArabic
                        ? "اضغط للسماح بالتنبيهات"
                        : "Tap to allow notifications"
                  }
                  value={
                    adhkarRemindersEnabled &&
                    notificationPermission === "granted"
                  }
                  onChange={(enabled) => {
                    if (!enabled) {
                      setAdhkarRemindersEnabled(false);
                      return;
                    }
                    void enableNotifications().then((granted) => {
                      if (granted) setAdhkarRemindersEnabled(true);
                    });
                  }}
                  disabled={permissionLoading}
                />
              </PermissionStep>
            ) : (
              <PermissionStep
                isArabic={isArabic}
                icon="location-on"
                title={
                  isArabic
                    ? "مواقيت الصلاة واتجاه القبلة"
                    : "Prayer times and Qibla, wherever you are"
                }
                description={
                  isArabic
                    ? "استخدم موقعك لحساب مواقيت الصلاة واتجاه القبلة بدقة. لن يُستخدم إلا لهذه الميزات."
                    : "Your location helps calculate local prayer times and the Qibla direction. It is used only for these features."
                }
                buttonLabel={
                  locationPermission === "granted"
                    ? isArabic
                      ? "تم السماح بالموقع"
                      : "Location allowed"
                    : locationPermission === "denied" && !canAskLocationAgain
                      ? isArabic
                        ? "افتح إعدادات التطبيق"
                        : "Open app settings"
                      : isArabic
                        ? "السماح أثناء استخدام التطبيق"
                        : "Allow while using the app"
                }
                status={permissionStatusText(locationPermission)}
                onPress={() =>
                  void (locationPermission === "denied" && !canAskLocationAgain
                    ? openPermissionSettings()
                    : enableLocation())
                }
                enabled={locationPermission === "granted"}
                loading={permissionLoading}
              >
                <View style={styles.privacyNote}>
                  <MaterialIcons
                    name="lock-outline"
                    size={18}
                    color="#A8B0AA"
                  />
                  <Text style={styles.privacyNoteText}>
                    {isArabic
                      ? "إذن اختياري. يمكنك المتابعة واختيار موقعك لاحقًا."
                      : "Optional. You can continue and choose a location later."}
                  </Text>
                </View>
              </PermissionStep>
            )}
            {error ? (
              <Text accessibilityRole="alert" style={styles.errorText}>
                {error}
              </Text>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            <View style={styles.progressDots}>
              {[0, 1, 2, 3, 4].map((index) => (
                <View
                  key={index}
                  style={[
                    styles.progressDot,
                    index === step && styles.progressDotActive,
                  ]}
                />
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={finishing || permissionLoading || savingTheme}
              onPress={advance}
              style={({ pressed }) => [
                styles.continueButton,
                pressed && styles.pressed,
                (finishing || permissionLoading || savingTheme) && styles.disabled,
              ]}
            >
              <LinearGradient
                colors={["#D6B36A", "#08C9F2"]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={[styles.buttonGradient, isArabic && styles.rowReverse]}
              >
                {finishing ? (
                  <ActivityIndicator color={Colors.background} />
                ) : (
                  <>
                    <Text style={styles.continueText}>
                      {step === 4
                        ? isArabic
                          ? "ابدأ استخدام الفرقان"
                          : "Start using Furkan"
                        : isArabic
                          ? "التالي"
                          : "Next"}
                    </Text>
                    <View style={styles.continueArrow}>
                      <MaterialIcons
                        name={isArabic ? "arrow-back" : "arrow-forward"}
                        size={20}
                        color={"white"}
                      />
                    </View>
                  </>
                )}
              </LinearGradient>
            </Pressable>
            {step === 1 ? (
              <Pressable
                accessibilityRole="button"
                onPress={advance}
                disabled={finishing || permissionLoading}
                style={styles.skipButton}
              >
                <Text style={styles.skipText}>
                  {isArabic ? "تخطي" : "Skip"}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
    </LanguageProvider>
  );
}

type PermissionStepProps = {
  isArabic: boolean;
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  description: string;
  status: string;
  buttonLabel: string;
  onPress: () => void;
  enabled: boolean;
  loading: boolean;
  children?: React.ReactNode;
};

function IntroFeature({
  isArabic,
  icon,
  title,
  detail,
}: {
  isArabic: boolean;
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  detail: string;
}) {
  return (
    <View style={[styles.introFeature, isArabic && styles.rowReverse]}>
      <View style={styles.introFeatureIcon}>
        <MaterialIcons name={icon} size={18} color={Colors.blue} />
      </View>
      <View style={styles.introFeatureCopy}>
        <Text style={[styles.introFeatureTitle, isArabic && styles.textRight]}>{title}</Text>
        <Text style={[styles.introFeatureDetail, isArabic && styles.textRight]}>{detail}</Text>
      </View>
    </View>
  );
}

function PreferenceRow({
  isArabic,
  icon,
  title,
  detail,
  value,
  onChange,
  disabled = false,
}: {
  isArabic: boolean;
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  detail: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={title}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={({ pressed }) => [
        styles.preferenceRow,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.preferenceTitleRow, isArabic && styles.rowReverse]}>
        <View style={styles.preferenceIcon}>
          <MaterialIcons name={icon} size={20} color={Colors.blue} />
        </View>
        <View style={styles.preferenceTextGroup}>
          <Text numberOfLines={1} style={[styles.preferenceTitle, isArabic && styles.textRight]}>
            {title}
          </Text>
          <Text numberOfLines={1} style={[styles.preferenceDetail, isArabic && styles.textRight]}>
            {detail}
          </Text>
        </View>
        <View style={[styles.switchTrack, value && styles.switchTrackOn]}>
          <View style={[styles.switchThumb, value && styles.switchThumbOn]} />
        </View>
      </View>
    </Pressable>
  );
}

function PermissionStep({
  isArabic,
  icon,
  title,
  description,
  status,
  buttonLabel,
  onPress,
  enabled,
  loading,
  children,
}: PermissionStepProps) {
  return (
    <View style={styles.permissionStep}>
      <View style={styles.permissionIcon}>
        <MaterialIcons name={icon} size={42} color={Colors.blue} />
      </View>
      <Text style={[styles.eyebrow, isArabic && styles.textRight]}>
        {isArabic ? "تحكم في إعداداتك" : "YOUR CHOICE"}
      </Text>
      <Text style={[styles.title, isArabic && styles.textRight]}>{title}</Text>
      <Text style={[styles.description, isArabic && styles.textRight]}>
        {description}
      </Text>
      {children}
      <View style={[styles.statusCard, isArabic && styles.rowReverse]}>
        <MaterialIcons
          name={enabled ? "check-circle" : "info-outline"}
          size={22}
          color={enabled ? Colors.blue : "#B9C4B8"}
        />
        <Text style={styles.statusText}>{status}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={enabled || loading}
        onPress={onPress}
        style={({ pressed }) => [
          styles.permissionButton,
          enabled && styles.permissionButtonEnabled,
          pressed && styles.pressed,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={Colors.background} />
        ) : (
          <Text style={styles.permissionButtonText}>{buttonLabel}</Text>
        )}
      </Pressable>
      <Text style={styles.optionalNote}>
        {isArabic
          ? "يمكنك تغيير الإذن لاحقًا من إعدادات جهازك."
          : "You can change this permission later in your device settings."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: "#09130F" },
  safeArea: { flex: 1, paddingHorizontal: 22 },
  topBar: {
    position: "relative",
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  backButton: {
    position: "absolute",
    left: 0,
    zIndex: 1,
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 21,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "#14221A",
  },
  backButtonArabic: { left: undefined, right: 0 },
  rowReverse: { flexDirection: "row-reverse" },
  logo: { width: 76, height: 46 },
  stepLabel: {
    position: "absolute",
    right: 0,
    overflow: "hidden",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "#14221A",
    color: "#B7C2B8",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
  },
  stepLabelArabic: { right: undefined, left: 0 },
  stepProgressTrack: {
    height: 4,
    overflow: "hidden",
    marginHorizontal: 2,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  stepProgressFill: {
    height: "100%",
    borderRadius: 2,
    backgroundColor: Colors.blue,
  },
  content: { flex: 1, position: "relative" },
  stepContent: { flex: 1, marginTop: 14 },
  stepContentContainer: { flexGrow: 1, paddingBottom: 156 },
  eyebrow: {
    color: Colors.blue,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.8,
    marginBottom: 9,
  },
  title: {
    color: "#F4F7F1",
    fontSize: 29,
    fontWeight: "800",
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  description: {
    color: "#A8B5AA",
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
  },
  availableLanguagesHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 24,
    marginBottom: 11,
  },
  availableLanguagesTitle: {
    color: "#F1F4EF",
    fontSize: 14,
    fontWeight: "700",
  },
  availableLanguagesCount: {
    color: "#87968A",
    fontSize: 11,
    fontWeight: "600",
  },
  languageOptions: {
    gap: 9,
    marginBottom: 12,
  },
  languageOption: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    backgroundColor: "#111D16",
  },
  languageOptionSelected: {
    borderColor: Colors.blue,
    backgroundColor: "#17271D",
  },
  languageOptionArabic: { flexDirection: "row-reverse" },
  languageIcon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  languageIconSelected: { backgroundColor: Colors.blue },
  languageCopy: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minWidth: 0,
  },
  languageTextGroup: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  languageName: {
    color: "#F1F4EF",
    fontSize: 15,
    fontWeight: "700",
    includeFontPadding: false,
  },
  languageDetail: {
    color: "#87968A",
    fontSize: 11,
    fontWeight: "500",
    includeFontPadding: false,
  },
  languageCheck: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    borderRadius: 12,
  },
  languageCheckSelected: {
    borderColor: Colors.blue,
    backgroundColor: Colors.blue,
  },
  introFeatures: {
    gap: 8,
    marginTop: 22,
    padding: 13,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 22,
    backgroundColor: "#101C15",
  },
  introFeature: {
    minHeight: 45,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  introFeatureIcon: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "rgba(214,179,106,0.12)",
  },
  introFeatureCopy: { flex: 1, gap: 3 },
  introFeatureTitle: { color: "#EFF3EE", fontSize: 12, fontWeight: "700" },
  introFeatureDetail: { color: "#89978C", fontSize: 11 },
  textRight: { textAlign: "right", writingDirection: "rtl" },
  permissionStep: { flex: 1, justifyContent: "center", paddingVertical: 22 },
  nameStep: { flex: 1, justifyContent: "center", paddingVertical: 24 },
  paletteStep: { justifyContent: "center", paddingVertical: 8 },
  paletteHero: {
    height: 172,
    overflow: "hidden",
    justifyContent: "flex-end",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 26,
    backgroundColor: "#101D3A",
  },
  paletteHeroImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  paletteHeroCopy: { padding: 18 },
  paletteHeroTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 28,
  },
  paletteHeroDescription: {
    color: "#D5DCF4",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  paletteOptions: { gap: 10, flexDirection: "column", marginTop: 16 },
  paletteOption: {
    minHeight: 112,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 20,
    shadowOffset: { width: 0, height: 0 },
  },
  paletteOptionCopy: { flex: 1, minWidth: 0, gap: 6 },
  paletteOptionHeading: { flexDirection: "row", alignItems: "center", gap: 7 },
  paletteColorDot: { width: 9, height: 9, borderWidth: 1, borderRadius: 5 },
  paletteSwatches: { flexDirection: "row", alignItems: "center", marginTop: 3 },
  paletteSwatch: {
    width: 16,
    height: 16,
    marginRight: -2,
    borderWidth: 1,
    borderRadius: 8,
  },
  paletteName: { flexShrink: 1, fontSize: 14, fontWeight: "700" },
  paletteDescription: { fontSize: 11, lineHeight: 15 },
  palettePreview: {
    width: 96,
    height: 86,
    justifyContent: "space-between",
    padding: 8,
    borderWidth: 1,
    borderRadius: 14,
  },
  palettePreviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  palettePreviewDot: { width: 4, height: 4, borderRadius: 2 },
  palettePreviewArabic: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },
  palettePreviewTag: {
    alignSelf: "stretch",
    paddingHorizontal: 4,
    paddingVertical: 3,
    borderRadius: 5,
  },
  palettePreviewLabel: { fontSize: 8, fontWeight: "700", textAlign: "center" },
  paletteSelectedCheck: { flexShrink: 0 },
  nameInput: {
    minHeight: 58,
    marginTop: 26,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 18,
    backgroundColor: "#111D16",
    color: "#F1F4EF",
    fontSize: 16,
  },
  permissionIcon: {
    width: 68,
    height: 68,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(214,179,106,0.24)",
    backgroundColor: "rgba(214,179,106,0.1)",
    marginBottom: 24,
  },
  statusCard: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 15,
    marginTop: 20,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    backgroundColor: "#111D16",
  },
  privacyNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 14,
  },
  privacyNoteText: { flex: 1, color: "#98A59A", fontSize: 12, lineHeight: 18 },
  preferenceRow: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 13,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    backgroundColor: "#101C15",
  },
  preferenceIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: "rgba(214,179,106,0.1)",
  },
  preferenceTitleRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  preferenceTextGroup: { flex: 1, minWidth: 0, gap: 4 },
  preferenceTitle: {
    flex: 1,
    color: "#F1F4EF",
    fontSize: 13,
    fontWeight: "700",
  },
  preferenceDetail: { color: "#87968A", fontSize: 11 },
  switchTrack: {
    width: 44,
    height: 26,
    justifyContent: "center",
    paddingHorizontal: 3,
    borderRadius: 13,
    backgroundColor: "#344239",
  },
  switchTrackOn: { backgroundColor: Colors.blue },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#F7F8F5",
  },
  switchThumbOn: { alignSelf: "flex-end" },
  statusText: { color: "#D5DDD6", fontSize: 13, fontWeight: "600" },
  permissionButton: {
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
    borderRadius: 18,
    backgroundColor: Colors.blue,
  },
  permissionButtonEnabled: { backgroundColor: "#23402E" },
  permissionButtonText: {
    color: Colors.background,
    fontSize: 15,
    fontWeight: "700",
  },
  optionalNote: {
    color: "#87968A",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 14,
  },
  footer: {
    position: "absolute",
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 2,
    paddingHorizontal: 22,
    paddingTop: 13,
    paddingBottom: 14,
    backgroundColor: "#09130F",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.08)",
  },
  progressDots: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 13,
  },
  progressDot: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#29372D",
  },
  progressDotActive: { backgroundColor: Colors.blue },
  continueButton: {
    minHeight: 58,
    overflow: "hidden",
    borderRadius: 20,
  },
  buttonGradient: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  continueText: { color: "white", fontSize: 16, fontWeight: "800" },
  continueArrow: {
    width: 30,
    height: 30,
    color: "white",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
  },
  skipButton: {
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 5,
  },
  skipText: { color: "#A0ADA2", fontSize: 13, fontWeight: "600" },
  errorText: { color: "#FFB4A9", fontSize: 13, lineHeight: 19, marginTop: 12 },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.65 },
});
