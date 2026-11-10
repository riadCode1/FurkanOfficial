import { LocalizedText as Text } from "@/components/LocalizedText";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ActivityIndicator, AppState, StyleSheet, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { ImageBackground } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { getThemePalette, Colors } from "../constants/Colors";
import { images } from "../constants/images";
import { useGlobalContext } from "@/context/GlobalProvider";
import { setDeviceLocation } from "@/lib/location";
import { schedulePrayerNotifications } from "../constants/notificationReminders";

const PRAYER_NAMES = {
  Fajr: "\u0627\u0644\u0641\u062c\u0631",
  Dhuhr: "\u0627\u0644\u0638\u0647\u0631",
  Asr: "\u0627\u0644\u0639\u0635\u0631",
  Maghrib: "\u0627\u0644\u0645\u063a\u0631\u0628",
  Isha: "\u0627\u0644\u0639\u0634\u0627\u0621",
};

const DAILY_PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const PRAYER_CACHE_PREFIX = "prayerTimes.v1";

const getPrayerCacheKey = (location, date, hasCoordinates) => {
  const locationId = hasCoordinates
    ? `${Number(location.latitude).toFixed(3)}_${Number(location.longitude).toFixed(3)}`
    : `${location.city}_${location.country}`.toLocaleLowerCase();
  return `${PRAYER_CACHE_PREFIX}.${encodeURIComponent(locationId)}.${date}`;
};

const getCalendarMonths = (date) => {
  const months = [];
  for (let offset = 0; offset < 2; offset += 1) {
    const monthDate = new Date(date.getFullYear(), date.getMonth() + offset, 1);
    months.push({
      month: monthDate.getMonth() + 1,
      year: monthDate.getFullYear(),
    });
  }
  return months;
};

const cachePrayerCalendar = async (location, hasCoordinates, date) => {
  const endpoint = hasCoordinates ? "calendar" : "calendarByAddress";
  const params = new URLSearchParams({
    method: "2",
    ...(hasCoordinates
      ? { latitude: String(location.latitude), longitude: String(location.longitude) }
      : { address: `${location.city}, ${location.country}` }),
  });
  const calendars = await Promise.all(getCalendarMonths(date).map(async ({ month, year }) => {
    const response = await fetch(
      `https://api.aladhan.com/v1/${endpoint}/${year}/${month}?${params}`,
    );
    if (!response.ok) throw new Error(`Prayer calendar service returned ${response.status}.`);
    const result = await response.json();
    if (result?.code !== 200 || !Array.isArray(result?.data)) {
      throw new Error(result?.status || "Prayer calendar was not returned.");
    }
    return result.data;
  }));
  const cacheEntries = calendars.flat().flatMap((day) => {
    const dateKey = day?.date?.gregorian?.date;
    if (typeof dateKey !== "string" || !day?.timings) return [];
    return [[
      getPrayerCacheKey(location, dateKey, hasCoordinates),
      JSON.stringify({
        timings: day.timings,
        hijriDate: day.date?.hijri || null,
        timeZone: day.meta?.timezone || null,
      }),
    ]];
  });
  if (cacheEntries.length > 0) await AsyncStorage.multiSet(cacheEntries);
};

const formatApiDate = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    ...(timeZone ? { timeZone } : {}),
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(date);
  const getPart = (type) => parts.find((part) => part.type === type)?.value;
  return `${getPart("day")}-${getPart("month")}-${getPart("year")}`;
};

const formatHijriNumber = (value, language) =>
  new Intl.NumberFormat(
    language === "fr" ? "fr-FR" : "ar-u-nu-arab",
    { useGrouping: false },
  ).format(Number(value));

const FRENCH_HIJRI_MONTHS = [
  "Mouharram",
  "Safar",
  "Rabia al-awwal",
  "Rabia al-thani",
  "Joumada al-oula",
  "Joumada al-thania",
  "Rajab",
  "Chaabane",
  "Ramadan",
  "Chawwal",
  "Dhou al-qi'da",
  "Dhou al-hijja",
];

export default function PrayerTimes() {
  const { width } = useWindowDimensions();
  const [data, setData] = useState(null);
  const [nextPrayer, setNextPrayer] = useState(null);
  const [hijriDate, setHijriDate] = useState(null);
  const [countdown, setCountdown] = useState("");
  const [isSettingLocation, setIsSettingLocation] = useState(false);
  const [isLoadingPrayerTimes, setIsLoadingPrayerTimes] = useState(false);
  const [prayerTimesError, setPrayerTimesError] = useState("");
  const timerRef = useRef(null);
  const countdownRef = useRef(null);
  const { currentLocation, setCurrentLocation, languages, checked, themePalette } = useGlobalContext();
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);
  const isPlumPalette = themePalette === "plum";

  const handleSetLocation = useCallback(async () => {
    if (isSettingLocation) return;
    setIsSettingLocation(true);
    try {
      await setDeviceLocation(setCurrentLocation);
    } finally {
      setIsSettingLocation(false);
    }
  }, [isSettingLocation, setCurrentLocation]);

  const updateNextPrayer = useCallback((timings) => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const next = DAILY_PRAYERS
      .map((name) => ({
        name,
        time: new Date(`${today}T${String(timings[name]).slice(0, 5)}:00`),
      }))
      .find((prayer) => prayer.time > now);
    const nextTime = next || {
      name: "Fajr",
      time: new Date(`${today}T${String(timings.Fajr).slice(0, 5)}:00`),
    };
    if (!next) nextTime.time.setDate(nextTime.time.getDate() + 1);
    setNextPrayer(nextTime);

    const updateCountdown = () => {
      const remaining = nextTime.time.getTime() - Date.now();
      if (remaining <= 0) {
        setCountdown(languages ? "\u0627\u0644\u0622\u0646" : "Now");
        clearInterval(countdownRef.current);
        return;
      }
      const hours = Math.floor(remaining / 3_600_000);
      const minutes = Math.floor((remaining % 3_600_000) / 60_000);
      const seconds = Math.floor((remaining % 60_000) / 1_000);
      setCountdown(`${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
    };

    clearInterval(countdownRef.current);
    updateCountdown();
    countdownRef.current = setInterval(updateCountdown, 1000);
    return nextTime;
  }, [languages]);

  const fetchPrayerTimes = useCallback(async () => {
    const hasCoordinates = Number.isFinite(Number(currentLocation?.latitude))
      && Number.isFinite(Number(currentLocation?.longitude));
    const hasAddress = Boolean(currentLocation?.city && currentLocation?.country);
    if (!hasCoordinates && !hasAddress) {
      setIsLoadingPrayerTimes(false);
      return;
    }

    setIsLoadingPrayerTimes(true);
    setPrayerTimesError(false);
    setData(null);
    let hasCachedPrayerTimes = false;
    try {
      const requestDate = new Date();
      const date = formatApiDate(requestDate);
      const cacheKey = getPrayerCacheKey(currentLocation, date, hasCoordinates);
      try {
        const cachedValue = await AsyncStorage.getItem(cacheKey);
        const cachedData = cachedValue ? JSON.parse(cachedValue) : null;
        if (cachedData?.timings) {
          setData(cachedData.timings);
          setHijriDate(cachedData.hijriDate || null);
          updateNextPrayer(cachedData.timings);
          hasCachedPrayerTimes = true;
        }
      } catch (cacheError) {
        console.warn("Could not read cached prayer times:", cacheError);
      }

      const endpoint = hasCoordinates ? "timings" : "timingsByAddress";
      const params = new URLSearchParams({
        method: "2",
        ...(hasCoordinates
          ? { latitude: String(currentLocation.latitude), longitude: String(currentLocation.longitude) }
          : { address: `${currentLocation.city}, ${currentLocation.country}` }),
      });
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      let prayerData;
      let localizedHijriDate;
      try {
        const fetchDateData = async (requestedDate) => {
          const response = await fetch(`https://api.aladhan.com/v1/${endpoint}/${requestedDate}?${params}`, {
            signal: controller.signal,
          });
          if (!response.ok) throw new Error(`Prayer times service returned ${response.status}.`);

          const result = await response.json();
          if (result?.code !== 200 || !result?.data?.timings) {
            throw new Error(result?.status || "Prayer times were not returned.");
          }
          return result.data;
        };

        prayerData = await fetchDateData(date);
        localizedHijriDate = prayerData.date?.hijri;
        const locationDate = prayerData.meta?.timezone
          ? formatApiDate(requestDate, prayerData.meta.timezone)
          : date;

        if (locationDate !== date) {
          try {
            const locationDateData = await fetchDateData(locationDate);
            localizedHijriDate = locationDateData.date?.hijri || localizedHijriDate;
          } catch (dateError) {
            console.warn("Could not refresh Hijri date for the prayer location:", dateError);
          }
        }
      } finally {
        clearTimeout(timeoutId);
      }

      setHijriDate(localizedHijriDate);
      setData(prayerData.timings);
      await AsyncStorage.setItem(cacheKey, JSON.stringify({
        timings: prayerData.timings,
        hijriDate: localizedHijriDate || null,
      })).catch((cacheError) => {
        console.warn("Could not cache prayer times:", cacheError);
      });
      try {
        await schedulePrayerNotifications(prayerData.timings, checked);
      } catch (notificationError) {
        console.warn("Could not schedule prayer notifications:", notificationError);
      }
      void cachePrayerCalendar(currentLocation, hasCoordinates, requestDate).catch((cacheError) => {
        console.warn("Could not cache the prayer calendar for offline use:", cacheError);
      });

      const now = new Date();
      const nextTime = updateNextPrayer(prayerData.timings);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(fetchPrayerTimes, nextTime.time.getTime() - now.getTime());
    } catch (error) {
      console.error("Failed to fetch prayer times:", error.response?.data || error.message);
      if (!hasCachedPrayerTimes) {
        setPrayerTimesError(
          error?.name === "AbortError"
            ? "The request timed out. Check your internet connection and retry."
            : "Check your internet connection and retry."
        );
      }
    } finally {
      setIsLoadingPrayerTimes(false);
    }
  }, [currentLocation, checked, updateNextPrayer]);

  useEffect(() => {
    fetchPrayerTimes();
    return () => {
      clearTimeout(timerRef.current);
      clearInterval(countdownRef.current);
    };
  }, [fetchPrayerTimes]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") fetchPrayerTimes();
    });
    return () => subscription.remove();
  }, [fetchPrayerTimes]);

  const hasCoordinates = Number.isFinite(Number(currentLocation?.latitude))
    && Number.isFinite(Number(currentLocation?.longitude));
  if ((!currentLocation?.city || !currentLocation?.country) && !hasCoordinates) {
    return (
      <TouchableOpacity disabled={isSettingLocation} onPress={handleSetLocation} style={[styles.card, styles.locationPrompt]}>
        {isSettingLocation ? <ActivityIndicator size="small" color={Colors.blue} /> : <MaterialIcons name="add-location-alt" size={22} color={Colors.blue} />}
        <Text style={styles.locationText}>
          {isSettingLocation ? (languages ? "\u064a\u062c\u0631\u064a \u062a\u062d\u062f\u064a\u062f \u0645\u0648\u0642\u0639\u0643..." : "Getting your location...") : languages ? "\u0627\u062e\u062a\u0631 \u0645\u0648\u0642\u0639\u0643 \u0644\u0639\u0631\u0636 \u0645\u0648\u0627\u0642\u064a\u062a \u0627\u0644\u0635\u0644\u0627\u0629" : "Set your location to see prayer times"}
        </Text>
        {!isSettingLocation && <MaterialIcons name="chevron-right" size={21} color={Colors.textGray} />}
      </TouchableOpacity>
    );
  }

  if (!data) {
    return (
      <View style={[styles.card, styles.loading]}>
        {isLoadingPrayerTimes ? (
          <ActivityIndicator color={Colors.blue} />
        ) : prayerTimesError ? (
          <>
            <Text style={styles.locationText}>
              {languages ? "تعذر تحميل مواقيت الصلاة" : "Could not load prayer times"}
            </Text>
            <Text style={styles.errorDetail}>{prayerTimesError}</Text>
            <TouchableOpacity onPress={fetchPrayerTimes} style={styles.retryButton}>
              <Text style={styles.retryText}>{languages ? "إعادة المحاولة" : "Try again"}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <Text style={styles.locationText}>
            {languages ? "في انتظار مواقيت الصلاة" : "Waiting for prayer times..."}
          </Text>
        )}
      </View>
    );
  }

  return (
    <ImageBackground
      source={images.prayerTimesBackgrounds[themePalette]}
      contentFit="cover"
      imageStyle={styles.backgroundImage}
      style={styles.card}
    >
      <LinearGradient
        colors={themePalette === "plum"
          ? ["rgba(44, 20, 37, 0.30)", "rgba(36, 16, 31, 0.72)"]
          : ["rgba(4, 17, 28, 0.32)", "rgba(4, 17, 28, 0.78)"]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <TouchableOpacity disabled={isSettingLocation} onPress={handleSetLocation} style={styles.locationRow}>
        {isSettingLocation ? <ActivityIndicator size="small" color={isPlumPalette ? "#FFB6D0" : Colors.blue} /> : <MaterialIcons name="location-on" size={16} color={isPlumPalette ? "#FFB6D0" : Colors.blue} />}
        <Text numberOfLines={1} style={styles.locationName}>
          {[currentLocation.city || currentLocation.state, currentLocation.country].filter(Boolean).join(", ") || (languages ? "الموقع الحالي" : "Current location")}
        </Text>
        <MaterialIcons name="edit-location-alt" size={16} color={isPlumPalette ? "#F5DCE6" : Colors.textGray} />
      </TouchableOpacity>

      <View style={styles.nextPrayerRow}>
        <View>
          <Text style={styles.eyebrow}>{languages ? "\u0627\u0644\u0635\u0644\u0627\u0629 \u0627\u0644\u0642\u0627\u062f\u0645\u0629" : "NEXT PRAYER"}</Text>
          <Text style={styles.nextPrayerName}>
            {languages ? PRAYER_NAMES[nextPrayer?.name] : nextPrayer?.name}
          </Text>
        </View>
        <Text style={styles.countdown}>{countdown}</Text>
      </View>

      <View style={styles.divider} />
      <View style={[styles.prayerRow, width < 360 && styles.compactPrayerRow]}>
        {DAILY_PRAYERS.map((name) => (
          <View key={name} style={styles.prayerItem}>
            <Text style={styles.prayerName}>{languages ? PRAYER_NAMES[name] : name}</Text>
            <Text style={styles.prayerTime}>{data[name]}</Text>
          </View>
        ))}
      </View>

      {hijriDate && (
        <Text style={[styles.dateText, languages && styles.dateTextArabic]}>
          {checked === "fr"
            ? `${formatHijriNumber(hijriDate.day, checked)} ${FRENCH_HIJRI_MONTHS[Number(hijriDate.month?.number) - 1] || "Mois islamique"} ${formatHijriNumber(hijriDate.year, checked)} H`
            : languages
              ? `${formatHijriNumber(hijriDate.day, checked)} ${hijriDate.month?.ar || hijriDate.month?.en} ${formatHijriNumber(hijriDate.year, checked)} هـ`
              : `${hijriDate.day} ${hijriDate.month?.en} AH`}
        </Text>
      )}
    </ImageBackground>
  );
}

const createStyles = (themePalette) => {
  const palette = getThemePalette(themePalette);
  const isPlumPalette = themePalette === "plum";
  const primaryTextColor = isPlumPalette ? "#FFF7FA" : palette.audioColors.text;
  const secondaryTextColor = isPlumPalette ? "#F5DCE6" : palette.audioColors.secondaryText;
  const accentColor = isPlumPalette ? "#FFB6D0" : palette.colors.blue;
  return StyleSheet.create({
  card: {
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.audioColors.separator,
    overflow: "hidden",
  },
  backgroundImage: { borderRadius: 18 },
  locationPrompt: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: 10 },
  locationText: { flex: 1, color: palette.audioColors.secondaryText, fontSize: 13 },
  loading: { minHeight: 80, alignItems: "center", justifyContent: "center" },
  retryButton: { marginTop: 8, paddingVertical: 6, paddingHorizontal: 12 },
  retryText: { color: palette.colors.blue, fontSize: 13, fontWeight: "700" },
  errorDetail: { color: palette.colors.textGray, fontSize: 11, textAlign: "center", marginTop: 4 },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", maxWidth: "100%" },
  locationName: { color: secondaryTextColor, fontSize: 12, flexShrink: 1 },
  nextPrayerRow: { marginTop: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  eyebrow: { color: secondaryTextColor, fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
  nextPrayerName: { color: primaryTextColor, fontSize: 22, fontWeight: "700", marginTop: 3 },
  countdown: { color: accentColor, fontSize: 20, fontWeight: "700", fontVariant: ["tabular-nums"] },
  divider: { height: 1, backgroundColor: isPlumPalette ? "rgba(255,255,255,0.28)" : palette.audioColors.separator, marginVertical: 14 },
  prayerRow: { flexDirection: "row", justifyContent: "space-between", gap: 5 },
  compactPrayerRow: { gap: 2 },
  prayerItem: { flex: 1, minWidth: 0, alignItems: "center", gap: 5 },
  prayerName: { color: secondaryTextColor, fontSize: 10, fontWeight: "500" },
  prayerTime: { color: primaryTextColor, fontSize: 11, fontWeight: "600", fontVariant: ["tabular-nums"] },
  dateText: { color: secondaryTextColor, fontSize: 10, marginTop: 13 },
  dateTextArabic: { textAlign: "right", writingDirection: "rtl" },
  });
};
