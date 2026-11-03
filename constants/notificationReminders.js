import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SUNNI_ADHAN_RECORDINGS } from "./adhanRecordings";

export const ADHKAR_NOTIFICATION_CHANNEL = "adhkar-reminders";
const DAILY_PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
// iOS allows at most 64 pending local notifications. Twelve days of prayers
// (60) plus the two daily adhkar reminders stays below that system limit.
const PRAYER_SCHEDULE_DAYS = 12;
const PRAYER_NAMES_AR = {
  Fajr: "الفجر",
  Dhuhr: "الظهر",
  Asr: "العصر",
  Maghrib: "المغرب",
  Isha: "العشاء",
};
const PRAYER_NAMES_FR = {
  Fajr: "Fajr",
  Dhuhr: "Dhuhr",
  Asr: "Asr",
  Maghrib: "Maghrib",
  Isha: "Isha",
};

const isArabicLanguage = (language) =>
  language === true || language === "ar" || language === "first";

async function getPreferredAdhanRecording() {
  const preferredId = await AsyncStorage.getItem("preferredAdhanRecordingId");
  return SUNNI_ADHAN_RECORDINGS.find((recording) => recording.id === preferredId)
    ?? SUNNI_ADHAN_RECORDINGS[0];
}

function getPrayerNotificationChannel(recordingId) {
  // Android channels are immutable after creation; v4 refreshes channels created before full sounds were bundled.
  return `prayer-adhan-v4-${recordingId}`;
}

async function configurePrayerNotificationChannel(recording) {
  if (Platform.OS !== "android") return;

  const channel = await Notifications.setNotificationChannelAsync(getPrayerNotificationChannel(recording.id), {
    name: `Prayer Adhan · ${recording.name}`,
    importance: Notifications.AndroidImportance.HIGH,
    sound: recording.androidNotificationSound,
  });
  if (channel && channel.sound !== "custom") {
    throw new Error("Full Adhan audio is missing from this Android build. Install a rebuilt app to enable it.");
  }
}

async function hasNotificationPermission() {
  const permission = await Notifications.getPermissionsAsync();
  return permission.granted || permission.status === "granted";
}

function hasCoordinates(location) {
  const hasCoordinate = (value) => value !== null
    && value !== undefined
    && value !== ""
    && Number.isFinite(Number(value));
  return hasCoordinate(location?.latitude) && hasCoordinate(location?.longitude);
}

export async function cancelNotificationsByType(type) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((item) => item.content.data?.type === type)
      .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)),
  );
}

function getCalendarMonths(startDate, endDate) {
  const months = new Map();
  const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
  const lastMonth = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
  while (cursor <= lastMonth) {
    months.set(`${cursor.getFullYear()}-${cursor.getMonth() + 1}`, {
      year: cursor.getFullYear(),
      month: cursor.getMonth() + 1,
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return [...months.values()];
}

async function fetchPrayerCalendar(location, startDate, endDate) {
  const useCoordinates = hasCoordinates(location);
  const hasAddress = Boolean(location?.city && location?.country);
  if (!useCoordinates && !hasAddress) return [];

  const months = getCalendarMonths(startDate, endDate);
  const results = await Promise.all(months.map(async ({ year, month }) => {
    const endpoint = useCoordinates ? "calendar" : "calendarByAddress";
    const params = new URLSearchParams({
      method: "2",
      iso8601: "true",
      ...(useCoordinates
        ? { latitude: String(location.latitude), longitude: String(location.longitude) }
        : { address: `${location.city}, ${location.country}` }),
    });
    const response = await fetch(
      `https://api.aladhan.com/v1/${endpoint}/${year}/${month}?${params}`,
    );
    if (!response.ok) throw new Error(`Prayer times service returned ${response.status}.`);
    const result = await response.json();
    if (result?.code !== 200 || !Array.isArray(result?.data)) {
      throw new Error(result?.status || "Prayer times were not returned.");
    }
    return result.data;
  }));

  return results.flat();
}

/** Schedule each prayer at its actual local date and time for the next 12 days. */
async function refreshPrayerNotificationsNow(location, language) {
  const isArabic = isArabicLanguage(language);
  const isFrench = language === "fr";
  const enabled = await AsyncStorage.getItem("prayerNotificationsEnabled")
    ?? await AsyncStorage.getItem("notificationsEnabled");
  if (enabled !== "true" || !(await hasNotificationPermission())) {
    await cancelNotificationsByType("prayer-time");
    return;
  }

  const now = new Date();
  const horizon = new Date(now.getTime() + PRAYER_SCHEDULE_DAYS * 24 * 60 * 60 * 1000);
  // Include an extra day around the device calendar in case the selected city
  // is in a different time zone from the device.
  const calendarStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const calendarEnd = new Date(horizon.getFullYear(), horizon.getMonth(), horizon.getDate() + 1);
  const calendar = await fetchPrayerCalendar(location, calendarStart, calendarEnd);
  const recording = await getPreferredAdhanRecording();
  await configurePrayerNotificationChannel(recording);

  const upcoming = calendar.flatMap((day) => DAILY_PRAYERS.flatMap((name) => {
    const rawTime = day?.timings?.[name];
    if (typeof rawTime !== "string") return [];
    const prayerDate = new Date(rawTime.trim().split(/\s+/)[0]);
    if (!Number.isFinite(prayerDate.getTime()) || prayerDate <= now || prayerDate > horizon) return [];
    return [{ name, prayerDate }];
  }));

  // Keep existing alerts if the API returned no usable times.
  if (upcoming.length === 0) throw new Error("No upcoming prayer times were returned.");
  await cancelNotificationsByType("prayer-time");
  await Promise.all(upcoming.map(({ name, prayerDate }) =>
    Notifications.scheduleNotificationAsync({
      content: {
        title: isArabic
          ? `حان وقت صلاة ${PRAYER_NAMES_AR[name]}`
          : isFrench
            ? `Prière de ${PRAYER_NAMES_FR[name]}`
            : `${name} prayer time`,
        body: isArabic
          ? "حان الآن وقت الصلاة"
          : isFrench
            ? "C’est l’heure de prier."
            : "It's time to pray.",
        sound: Platform.OS === "android"
          ? recording.androidNotificationSound
          : recording.notificationSound,
        data: { type: "prayer-time", prayer: name },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: prayerDate,
        ...(Platform.OS === "android"
          ? { channelId: getPrayerNotificationChannel(recording.id) }
          : {}),
      },
    }),
  ));
}

let prayerRefreshQueue = Promise.resolve();

export function refreshPrayerNotifications(location, language) {
  prayerRefreshQueue = prayerRefreshQueue
    .catch(() => {})
    .then(() => refreshPrayerNotificationsNow(location, language));
  return prayerRefreshQueue;
}

export async function scheduleAdhkarReminders(language) {
  if (!(await hasNotificationPermission())) return;
  const isArabic = isArabicLanguage(language);
  const isFrench = language === "fr";

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(ADHKAR_NOTIFICATION_CHANNEL, {
      name: "Adhkar reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: "default",
    });
  }

  const reminders = [
    {
      hour: 8,
      title: isArabic
        ? "أذكار الصباح"
        : isFrench
          ? "Adhkar du matin"
          : "Morning adhkar",
      body: isArabic
        ? "ابدأ يومك بذكر الله"
        : isFrench
          ? "Prenez un moment pour vos adhkar du matin."
          : "Take a moment for your morning remembrance.",
    },
    {
      hour: 18,
      title: isArabic
        ? "أذكار المساء"
        : isFrench
          ? "Adhkar du soir"
          : "Evening adhkar",
      body: isArabic
        ? "حان وقت أذكار المساء"
        : isFrench
          ? "Prenez un moment pour vos adhkar du soir."
          : "Take a moment for your evening remembrance.",
    },
  ];

  await cancelNotificationsByType("adhkar-reminder");
  await Promise.all(reminders.map(({ hour, title, body }) =>
    Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: "default",
        data: { type: "adhkar-reminder" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute: 0,
        ...(Platform.OS === "android" ? { channelId: ADHKAR_NOTIFICATION_CHANNEL } : {}),
      },
    }),
  ));
}
