import {LocalizedText as Text, LocalizedTextInput as TextInput, LocalizedAlert as Alert} from "@/components/LocalizedText";
import React, { useEffect, useRef, useState } from "react";
import { AppState, ActivityIndicator, I18nManager, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { Switch } from "react-native-paper";
import { router } from "expo-router";
import { AudioColors, Colors, themePalettes } from "../../../constants/Colors";
import { images } from "../../../constants/images";
import { useGlobalContext } from "../../../context/GlobalProvider";
import { useScrollToTop } from "../../../context/ScrollToTopProvider";
import {
  cancelNotificationsByType,
  refreshPrayerNotifications,
  scheduleAdhkarReminders,
} from "../../../constants/notificationReminders";

const DONATE_URL = "https://www.paypal.com/ncp/payment/4GFTTGH38F4EC";

function SettingsLink({ icon, title, subtitle, onPress, last = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`min-h-[76px] flex-row items-center justify-between px-[15px] ${
        last ? "" : "border-b border-[rgba(143,169,212,0.16)]"
      }`}
      style={({ pressed }) => pressed && { opacity: 0.78 }}
    >
      <View
        className="mr-3.5 h-[42px] w-[42px] items-center justify-center rounded-[14px]"
        style={{ backgroundColor: AudioColors.accentMuted }}
      >
        <MaterialIcons name={icon} size={21} color={Colors.blue} />
      </View>
      <View  className="flex-1 rtl:items-start" >
        <Text className="text-base font-semibold text-primary">{title}</Text>
        {!!subtitle && (
          <Text className="mt-1 text-sm text-secondary">{subtitle}</Text>
        )}
      </View>
      <MaterialIcons
        name={I18nManager.isRTL ? "chevron-left" : "chevron-right"}
        size={25}
        color="#8298c3"
      />
    </Pressable>
  );
}

function SectionTitle({ children }) {
  return (
    <Text className="mb-2.5 ml-1 text-xs font-bold tracking-[1.2px] text-secondary">
      {children}
    </Text>
  );
}

export default function Setting() {
  const scrollRef = useRef(null);
  const handleScroll = useScrollToTop(scrollRef);
  const { currentLocation, languages, checked, themePalette } = useGlobalContext();
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [adhkarRemindersEnabled, setAdhkarRemindersEnabled] = useState(false);
  const [userName, setUserName] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [isNameModalVisible, setIsNameModalVisible] = useState(false);
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem("userName")
      .then((savedName) => setUserName(savedName?.trim() ?? ""))
      .catch((error) => console.error("Could not load the saved display name:", error));
  }, []);

  const openNameEditor = () => {
    setNameDraft(userName);
    setIsNameModalVisible(true);
  };

  const saveName = async () => {
    if (savingName) return;
    setSavingName(true);
    const trimmedName = nameDraft.trim();
    try {
      if (trimmedName) {
        await AsyncStorage.setItem("userName", trimmedName);
      } else {
        await AsyncStorage.removeItem("userName");
      }
      setUserName(trimmedName);
      setIsNameModalVisible(false);
    } catch (error) {
      console.error("Could not save the display name:", error);
      Alert.alert(
        languages ? "تعذر حفظ الاسم" : "Could not save name",
        languages ? "يرجى المحاولة مرة أخرى." : "Please try again."
      );
    } finally {
      setSavingName(false);
    }
  };

  useEffect(() => {
    let active = true;
    const loadNotificationSettings = async () => {
      const [prayerValue, legacyPrayerValue, adhkarValue, permission] = await Promise.all([
      AsyncStorage.getItem("prayerNotificationsEnabled"),
      AsyncStorage.getItem("notificationsEnabled"),
      AsyncStorage.getItem("adhkarRemindersEnabled"),
      Notifications.getPermissionsAsync(),
      ]);
      if (!active) return;
      const savedPrayerValue = prayerValue ?? legacyPrayerValue;
      const permissionGranted = permission.granted || permission.status === "granted";
      setNotificationsEnabled(permissionGranted && savedPrayerValue === "true");
      setAdhkarRemindersEnabled(permissionGranted && adhkarValue === "true");
    };

    void loadNotificationSettings().catch((error) => console.warn("Could not load notification preference", error));
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void loadNotificationSettings().catch((error) => console.warn("Could not refresh notification preference", error));
      }
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const requestNotificationPermission = async () => {
    let permission = await Notifications.getPermissionsAsync();
    if (!(permission.granted || permission.status === "granted")) {
      permission = await Notifications.requestPermissionsAsync();
    }
    if (!(permission.granted || permission.status === "granted")) {
      Alert.alert(
        languages ? "الإشعارات غير مفعلة" : "Notifications are off",
        languages ? "اسمح بالإشعارات من إعدادات جهازك لتفعيلها." : "Allow notifications in your device settings to turn them on."
      );
      return false;
    }
    return true;
  };

  const togglePrayerNotifications = async (enabled) => {
    if (enabled && !(await requestNotificationPermission())) return;
    await AsyncStorage.setItem("notificationsEnabled", String(enabled));
    await AsyncStorage.setItem("prayerNotificationsEnabled", String(enabled));
    setNotificationsEnabled(enabled);
    if (enabled) {
      try {
        const savedLocation = await AsyncStorage.getItem("currentLocation");
        const location = currentLocation ?? (savedLocation ? JSON.parse(savedLocation) : null);
        await refreshPrayerNotifications(location, checked);
      } catch (error) {
        console.warn("Could not schedule prayer notifications:", error);
        Alert.alert(
          languages ? "تعذر تحديث تنبيهات الصلاة" : "Could not update prayer alerts",
          languages ? "تحقق من اتصالك وموقعك ثم حاول مرة أخرى." : "Check your connection and saved location, then try again.",
        );
      }
    } else {
      await cancelNotificationsByType("prayer-time");
    }
  };

  const toggleAdhkarReminders = async (enabled) => {
    if (enabled) {
      if (!(await requestNotificationPermission())) return;
      await AsyncStorage.setItem("adhkarRemindersEnabled", "true");
      setAdhkarRemindersEnabled(true);
      try {
        await scheduleAdhkarReminders(checked);
      } catch (error) {
        await AsyncStorage.setItem("adhkarRemindersEnabled", "false");
        setAdhkarRemindersEnabled(false);
        console.warn("Could not schedule adhkar reminders:", error);
      }
    } else {
      await cancelNotificationsByType("adhkar-reminder");
      await AsyncStorage.setItem("adhkarRemindersEnabled", "false");
      setAdhkarRemindersEnabled(false);
    }
  };

  const openDonatePage = () => {
    Linking.openURL(DONATE_URL).catch((error) => {
      console.warn("Could not open the donation page", error);
    });
  };
  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: AudioColors.background }]}
      edges={["top"]}
    >
      <StatusBar style="light" />
      <ScrollView
        ref={scrollRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View className="mb-7 px-1 pt-3">
          <Text className="text-[30px] font-bold text-primary">
            {languages ? "الإعدادات" : "Settings"}
          </Text>
          <Text className="mt-2 text-base text-secondary">
            {languages
              ? "خصص تجربتك مع الفرقان"
              : "Make Furqan feel right for you."}
          </Text>
        </View>

        <View
          className="mb-7 rounded-[24px] border border-theme-border p-[18px]"
          style={{
            backgroundColor: AudioColors.surface,
            borderColor: AudioColors.separator,
            borderCurve: "continuous",
          }}
        >
          <View className="flex-row items-center">
            <View
              className="mr-3.5 h-14 w-14 items-center justify-center rounded-[18px]"
              style={{ backgroundColor: AudioColors.elevated }}
            >
              <Image
                source={images.trackPlayerIcon}
                className="h-[42px] w-[42px]"
                resizeMode="contain"
              />
            </View>
            <View className="flex-1">
              <Text className="text-lg font-bold text-primary">
                {languages ? "ادعم الفرقان" : "Support Furqan"}
              </Text>
              <Text className="mt-1 text-sm leading-5 text-secondary">
                {languages
                  ? "ساعدنا على إبقاء التطبيق مجانيًا وخاليًا من الإعلانات."
                  : "Help keep Quran listening free and ad-free for everyone."}
              </Text>
            </View>
          </View>
         <Pressable
            accessibilityRole="button"
            accessibilityLabel={languages ? "تبرع" : "Make a donation"}
            onPress={openDonatePage}
            className="mt-[18px] min-h-12 flex-row items-center justify-center rounded-2xl"
            style={{ backgroundColor:AudioColors.accentPressed }}
          >
            <MaterialIcons name="favorite" size={19} color={AudioColors.background} />
            <Text className="ml-2 text-base font-bold" style={{ color: AudioColors.background }}>
              {languages ? "تبرع" : "Make a donation"}
            </Text>
            <MaterialIcons
              name="open-in-new"
              size={17}
              color={AudioColors.background}
              style={styles.externalIcon}
            />
          </Pressable>
        </View>

        <SectionTitle>{languages ? "التفضيلات" : "PREFERENCES"}</SectionTitle>
        <View
          className="mb-[26px] overflow-hidden rounded-[22px] border border-theme-border"
          style={{ backgroundColor: AudioColors.surface, borderColor: AudioColors.separator }}
        >
          <SettingsLink
            icon="person-outline"
            title={languages ? "اسم العرض" : "Display name"}
            subtitle={userName || (languages ? "أخي المسلم" : "Muslim Friend")}
            onPress={openNameEditor}
          />
          <SettingsLink
            icon="language"
            title={languages ? "اللغة" : "Language"}
            subtitle={languages ? "العربية" : "English"}
            onPress={() => router.push("/(tabs)/(Settings)/Languagues")}
          />
          <SettingsLink
            icon="campaign"
            title={languages ? "صوت الأذان" : "Adhan audio"}
            subtitle={languages ? "اختر التسجيل واستمع إليه" : "Choose and preview a recording"}
            onPress={() => router.push("/(tabs)/(Settings)/AdhanAudio")}
          />
          <SettingsLink
            icon="palette"
            title={languages ? "ألوان المظهر" : "Theme colors"}
            subtitle={themePalettes[themePalette]?.name}
            onPress={() => router.push("/(tabs)/(Settings)/theme-colors")}
          />
          <View className="min-h-[82px] flex-row items-center justify-between px-[15px]">
            <View className="mr-3.5 h-[42px] w-[42px] items-center justify-center rounded-[14px] bg-elevated">
              <MaterialIcons name="notifications-none" size={21} color={Colors.blue} />
            </View>
            <View className="flex-1 rtl:items-start ">
              <Text className="text-base font-semibold text-primary">
                {languages ? "الإشعارات" : "Notifications"}
              </Text>
              <Text className="mt-1 text-sm text-secondary">
                {languages
                  ? "تنبيهات الصلاة والاستماع"
                  : "Prayer-time notifications"}
              </Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={togglePrayerNotifications}
              color={Colors.blue}
              accessibilityLabel={languages ? "الإشعارات" : "Notifications"}
            />
          </View>

         

          <View className="min-h-[82px]  flex-row items-center justify-between px-[15px]">
            <View className="mr-3.5 h-[42px] w-[42px] items-center justify-center rounded-[14px] bg-elevated">
              <MaterialCommunityIcons name="hands-pray" size={21} color={Colors.blue} />
            </View>
            
            <View className="flex-1 text-start rtl:items-start">
              <Text className="text-base  font-semibold text-primary">
                {languages ? "تذكير الأذكار" : "Adhkar reminders"}
              </Text>
              <Text className="mt-1 text-sm text-secondary">
                {languages ? "أذكار الصباح ٨:٠٠ والمساء ٦:٠٠" : "Morning at 8:00 AM and evening at 6:00 PM"}
              </Text>
            </View>
            <Switch
              value={adhkarRemindersEnabled}
              onValueChange={toggleAdhkarReminders}
              color={Colors.blue}
              accessibilityLabel={languages ? "تذكير الأذكار" : "Adhkar reminders"}
            />
          </View>
        </View>

        <SectionTitle>{languages ? "حول التطبيق" : "ABOUT"}</SectionTitle>
        <View
          className="mb-[26px] overflow-hidden rounded-[22px] border border-theme-border"
          style={{ backgroundColor: AudioColors.surface, borderColor: AudioColors.separator }}
        >
          <SettingsLink
            icon="verified-user"
            title={languages ? "سياسة الخصوصية" : "Privacy policy"}
            subtitle={languages ? "كيف نحمي بياناتك" : "How we handle your data"}
            onPress={() => router.push("/(tabs)/(Settings)/Privacy")}
          />
          <SettingsLink
            icon="description"
            title={languages ? "الشروط والأحكام" : "Terms & conditions"}
            subtitle={languages ? "شروط استخدام التطبيق" : "App usage information"}
            onPress={() => router.push("/(tabs)/(Settings)/Terms")}
            last
          />
        </View>

        <Text className="mb-3 mt-1 text-center text-xs text-[#7287b2]">
          Furqan · Quran audio for every day
        </Text>
      </ScrollView>
      <Modal
        visible={isNameModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setIsNameModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.nameModal,
              {
                backgroundColor: AudioColors.surface,
                borderColor: AudioColors.separator,
              },
            ]}
          >
            <View className="mb-5 flex-row items-center justify-between">
              <Text className="text-xl font-bold text-primary">
                {languages ? "تعديل الاسم" : "Edit name"}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={languages ? "إغلاق" : "Close"}
                hitSlop={10}
                onPress={() => setIsNameModalVisible(false)}
                style={[
                  styles.modalClose,
                  { backgroundColor: AudioColors.elevated },
                ]}
              >
                <MaterialIcons name="close" size={21} color="#B9C4B8" />
              </Pressable>
            </View>
            <Text className="mb-3 text-sm leading-5 text-secondary">
              {languages
                ? "سيظهر هذا الاسم في رسالة الترحيب على الصفحة الرئيسية."
                : "This name appears in your Home screen greeting."}
            </Text>
            <TextInput
              accessibilityLabel={languages ? "اسم العرض" : "Display name"}
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={32}
              onChangeText={setNameDraft}
              onSubmitEditing={() => void saveName()}
              placeholder={languages ? "اكتب اسمك" : "Enter your name"}
              placeholderTextColor={AudioColors.mutedText}
              returnKeyType="done"
              value={nameDraft}
              style={[
                styles.nameInput,
                {
                  backgroundColor: AudioColors.background,
                  borderColor: AudioColors.separator,
                  color: AudioColors.text,
                },
                languages && styles.nameInputArabic,
              ]}
            />
            <Text className="mt-2 text-xs text-[#858585]">
              {languages
                ? "اتركه فارغًا لاستخدام الاسم الافتراضي."
                : "Leave blank to use the default greeting."}
            </Text>
            <View className="mt-6 flex-row gap-3">
              <Pressable
                accessibilityRole="button"
                disabled={savingName}
                onPress={() => setIsNameModalVisible(false)}
                className="min-h-12 flex-1 items-center justify-center rounded-2xl bg-elevated"
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Text className="font-semibold text-primary">
                  {languages ? "إلغاء" : "Cancel"}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={savingName}
                onPress={() => void saveName()}
                className="min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-accent"
                style={({ pressed }) => [
                  pressed && styles.pressed,
                  savingName && styles.disabled,
                ]}
              >
                {savingName ? (
                  <ActivityIndicator size="small" color={Colors.background} />
                ) : (
                  <>
                    <MaterialIcons name="check" size={19} color={Colors.background} />
                    <Text className="font-bold text-background">
                      {languages ? "حفظ" : "Save"}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingHorizontal: 18, paddingBottom: 180 },
  donateButton: {
    minHeight: 52,
    paddingHorizontal: 16,
    backgroundColor: "red",
    borderWidth: 1,
    borderCurve: "continuous",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  externalIcon: { marginStart: 8 },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "rgba(0,0,0,0.72)",
  },
  nameModal: {
    padding: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 24,
  },
  modalClose: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
  },
  nameInput: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 15,
    fontSize: 16,
  },
  nameInputArabic: { textAlign: "right", writingDirection: "rtl" },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.65 },
});
