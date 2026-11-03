import { LocalizedAlert as Alert } from "@/components/LocalizedText";
import React, { useEffect } from "react";
import { AppState } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useGlobalContext } from "@/context/GlobalProvider";
import {
  cancelNotificationsByType,
  refreshPrayerNotifications,
  scheduleAdhkarReminders,
} from "@/constants/notificationReminders";

// ✅ Notification handler setup
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// ✅ Main prepare function
export const prepareLocation = async (setCurrentLocation) => {
  try {
    // 1️⃣ Try to load stored location first
    const storedLocation = await AsyncStorage.getItem("currentLocation");

    if (storedLocation) {
      console.log("📦 Loaded location from AsyncStorage");
      const parsed = JSON.parse(storedLocation);
     
      setCurrentLocation(parsed);
      return; // Skip fetching again
    }

    // 2️⃣ If no stored location, request permissions
    const { status: locStatus } =
      await Location.requestForegroundPermissionsAsync();
    if (locStatus !== "granted") {
      Alert.alert("Location permission needed", "Allow location access to show prayer times.");
      return;
    }

    // 3️⃣ Get current location
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    const { latitude, longitude } = location.coords;
    console.log("📍 Current coordinates:", latitude, longitude);

    // 4️⃣ Reverse geocode
    const placemarks = await Location.reverseGeocodeAsync({
      latitude,
      longitude,
    });

    if (placemarks.length === 0) {
      Alert.alert("Location unavailable", "Could not determine your location. Try again.");
      return;
    }

    if (placemarks.length > 0) {
      const place = placemarks[0];
      const locationData = {
        city: place.city || place.district || place.subregion || place.region,
        state: place.region || place.subregion,
        country: place.country,
      };

      if (!locationData.city || !locationData.country) {
        Alert.alert("Location unavailable", "Could not determine your city and country. Try again.");
        return;
      }

      console.log("🌍 Location data:", locationData);

      // Save to context
      await AsyncStorage.setItem(
        "currentLocation",
        JSON.stringify(locationData)
      );
      setCurrentLocation(locationData);

      console.log("✅ Location saved to AsyncStorage");
    }
  } catch (error) {
    console.error("❌ Error during prepare:", error);
  }
};

export const prepare = async (setCurrentLocation) => {
  try {
    // 1️⃣ Try to load stored location first
    

    // 2️⃣ If no stored location, request permissions
    const { status: locStatus } =
      await Location.requestForegroundPermissionsAsync();
    if (locStatus !== "granted") {
      Alert.alert("Location permission needed", "Allow location access to show prayer times.");
      return;
    }

    // 3️⃣ Get current location
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    const { latitude, longitude } = location.coords;
    console.log("📍 Current coordinates:", latitude, longitude);

    // 4️⃣ Reverse geocode
    const placemarks = await Location.reverseGeocodeAsync({
      latitude,
      longitude,
    });

    if (placemarks.length === 0) {
      Alert.alert("Location unavailable", "Could not determine your location. Try again.");
      return;
    }

    if (placemarks.length > 0) {
      const place = placemarks[0];
      const locationData = {
        city: place.city || place.district || place.subregion || place.region,
        state: place.region || place.subregion,
        country: place.country,
      };

      if (!locationData.city || !locationData.country) {
        Alert.alert("Location unavailable", "Could not determine your city and country. Try again.");
        return;
      }

      console.log("🌍 Location data:", locationData);

      // Save to context
      await AsyncStorage.setItem(
        "currentLocation",
        JSON.stringify(locationData)
      );
      setCurrentLocation(locationData);

      console.log("✅ Location saved to AsyncStorage");
    }
  } catch (error) {
    console.error("❌ Error during prepare:", error);
  }
};

// ✅ Main layout component
export const prepareQiblaLocation = async (setCurrentLocation) => {
  let savedLocation = null;
  try {
    const storedLocation = await AsyncStorage.getItem("currentLocation");
    if (storedLocation) {
      try {
        savedLocation = JSON.parse(storedLocation);
        if (savedLocation && typeof savedLocation === "object") {
          setCurrentLocation(savedLocation);
        }
      } catch {
        savedLocation = null;
      }
    }

    const permission = await Location.getForegroundPermissionsAsync();
    if (permission.status !== "granted") return;

    const saveCoordinates = async (location) => {
      const data = {
        ...(savedLocation || {}),
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy,
        timestamp: location.timestamp,
      };
      savedLocation = data;
      setCurrentLocation(data);
      void AsyncStorage.setItem("currentLocation", JSON.stringify(data)).catch((error) => {
        console.warn("Could not save the current location:", error);
      });

      try {
        const [place] = await Location.reverseGeocodeAsync({
          latitude: data.latitude,
          longitude: data.longitude,
        });
        if (!place) return;
        const enriched = {
          ...data,
          city: place.city || place.district || place.subregion || place.region || data.city,
          state: place.region || place.subregion || data.state,
          country: place.country || data.country,
        };
        savedLocation = enriched;
        setCurrentLocation(enriched);
        await AsyncStorage.setItem("currentLocation", JSON.stringify(enriched));
      } catch (error) {
        console.warn("Could not resolve the current city:", error);
      }
    };

    const lastKnown = await Location.getLastKnownPositionAsync({
      maxAge: 10 * 60 * 1000,
      requiredAccuracy: 10_000,
    });
    if (lastKnown) await saveCoordinates(lastKnown);

    const freshLocation = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
      mayShowUserSettingsDialog: false,
    });
    await saveCoordinates(freshLocation);
  } catch (error) {
    console.warn("Could not prepare Qibla location from Home:", error);
  }
};

const HomeLayout = () => {
  const { setCurrentLocation, currentLocation, languages, checked } = useGlobalContext();

  useEffect(() => {
    void prepareQiblaLocation(setCurrentLocation);
  }, [setCurrentLocation]);

  useEffect(() => {
    let active = true;
    const refreshAlerts = async () => {
      const savedLocation = await AsyncStorage.getItem("currentLocation").catch((error) => {
        console.warn("Could not read the saved location for prayer notifications:", error);
        return null;
      });
      let location = currentLocation;
      if (!location && savedLocation) {
        try {
          location = JSON.parse(savedLocation);
        } catch (error) {
          console.warn("Could not parse the saved location for prayer notifications:", error);
        }
      }
      if (active && location) {
        try {
          await refreshPrayerNotifications(location, checked);
        } catch (error) {
          console.warn("Could not refresh prayer notifications:", error);
        }
      }

      try {
        if (active) {
          const adhkarEnabled = await AsyncStorage.getItem("adhkarRemindersEnabled");
          if (adhkarEnabled === "true") {
            await scheduleAdhkarReminders(checked);
          } else {
            await cancelNotificationsByType("adhkar-reminder");
          }
        }
      } catch (error) {
        console.warn("Could not refresh adhkar reminders:", error);
      }
    };

    void refreshAlerts();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshAlerts();
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [currentLocation, languages, checked]);

  return (
    <>
      <Stack>
        <Stack.Screen
          name="Index"
          options={{ animation: "fade", headerShown: false }}
        />
        <Stack.Screen
          name="ReaderSurah"
          options={{ animation: "fade", headerShown: false }}
        />
        <Stack.Screen
          name="Readers"
          options={{ animation: "fade", headerShown: false }}
        />
        <Stack.Screen
          name="SmartHifz"
          options={{ animation: "slide_from_right", headerShown: false }}
        />
        <Stack.Screen
          name="smart-hifz-progress"
          options={{ animation: "slide_from_right", headerShown: false }}
        />
      </Stack>

      <StatusBar style="light" />
    </>
  );
};

export default HomeLayout;
