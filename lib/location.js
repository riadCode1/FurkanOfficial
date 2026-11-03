import { Alert, Platform } from "react-native";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";

function hasCoordinates(location) {
  return location?.latitude !== undefined
    && location.latitude !== null
    && location.latitude !== ""
    && Number.isFinite(Number(location.latitude))
    && location?.longitude !== undefined
    && location.longitude !== null
    && location.longitude !== ""
    && Number.isFinite(Number(location.longitude));
}

export async function setDeviceLocation(setCurrentLocation) {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Location permission needed", "Allow location access to show prayer times.");
      return false;
    }

    let savedLocation = null;
    const storedLocation = await AsyncStorage.getItem("currentLocation");
    if (storedLocation) {
      try {
        const parsedLocation = JSON.parse(storedLocation);
        if (hasCoordinates(parsedLocation)) savedLocation = parsedLocation;
      } catch (error) {
        console.warn("Could not read the saved location:", error);
      }
    }

    const saveLocation = async (coords, fallback = false) => {
      let place;
      try {
        [place] = await Location.reverseGeocodeAsync(coords);
      } catch (geocodingError) {
        console.warn("Could not reverse geocode device location:", geocodingError);
      }

      const locationData = {
        ...savedLocation,
        city: place?.city || place?.district || place?.subregion || place?.region || savedLocation?.city,
        state: place?.region || place?.subregion || savedLocation?.state,
        country: place?.country || savedLocation?.country,
        latitude: coords.latitude,
        longitude: coords.longitude,
      };

      await AsyncStorage.setItem("currentLocation", JSON.stringify(locationData));
      setCurrentLocation(locationData);
      if (fallback) {
        Alert.alert(
          "Using saved location",
          "The device could not get a current location, so prayer times will use your last saved location."
        );
      }
      return true;
    };

    let lastKnownPosition = null;
    try {
      lastKnownPosition = await Location.getLastKnownPositionAsync({
        maxAge: 24 * 60 * 60 * 1000,
        requiredAccuracy: 10_000,
      });
    } catch (error) {
      console.warn("Could not read the last known device location:", error);
    }

    let servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled && Platform.OS === "android") {
      try {
        await Location.enableNetworkProviderAsync();
        servicesEnabled = await Location.hasServicesEnabledAsync();
      } catch (error) {
        console.warn("Could not enable the Android network location provider:", error);
      }
    }

    if (servicesEnabled) {
      try {
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
          mayShowUserSettingsDialog: true,
        });
        return await saveLocation(position.coords);
      } catch (locationError) {
        console.warn("Could not get the current device location:", locationError);
      }
    }

    const fallbackCoords = lastKnownPosition?.coords
      ?? (savedLocation
        ? { latitude: Number(savedLocation.latitude), longitude: Number(savedLocation.longitude) }
        : null);
    if (fallbackCoords) return await saveLocation(fallbackCoords, true);

    Alert.alert(
      "Location unavailable",
      servicesEnabled
        ? "The device could not determine your location. Check that location services are enabled, then try again."
        : "Turn on location services in your device settings, then try again."
    );
    return false;
  } catch (error) {
    console.error("Could not set device location:", error);
    Alert.alert("Could not set location", error?.message || "Check your location settings and try again.");
    return false;
  }
}
