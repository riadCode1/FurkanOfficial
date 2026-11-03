import { LocalizedText as Text } from "@/components/LocalizedText";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router, useLocalSearchParams } from "expo-router";
import { Accelerometer, DeviceMotion, Magnetometer } from "expo-sensors";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Goback from "../../components/Goback";
import QiblaCompass from "../../components/QiblaCompass";
import { getThemePalette, type ThemePaletteId } from "../../constants/Colors";
import { useGlobalContext } from "../../context/GlobalProvider";

const KAABA = { latitude: 21.422487, longitude: 39.826206 };
const EARTH_RADIUS_KM = 6371;
const LOCATION_TIMEOUT_MS = 15_000;

type Position = { latitude: number; longitude: number };
type Vector3 = { x: number; y: number; z: number };
type CompassAccuracy = 0 | 1 | 2 | 3;

function normalizeHeading(degrees: number) {
  return ((degrees % 360) + 360) % 360;
}

function getMagneticHeading(gravity: Vector3 | null, magneticField: Vector3 | null) {
  if (!gravity || !magneticField) return null;

  const gravityLength = Math.hypot(gravity.x, gravity.y, gravity.z);
  if (gravityLength === 0) return null;

  const ax = gravity.x / gravityLength;
  const ay = gravity.y / gravityLength;
  const az = gravity.z / gravityLength;
  const east = {
    x: magneticField.y * az - magneticField.z * ay,
    y: magneticField.z * ax - magneticField.x * az,
    z: magneticField.x * ay - magneticField.y * ax,
  };
  const eastLength = Math.hypot(east.x, east.y, east.z);
  if (eastLength === 0) return null;

  const hx = east.x / eastLength;
  const hy = east.y / eastLength;
  const hz = east.z / eastLength;
  const northY = az * hx - ax * hz;
  const azimuth = Math.atan2(hy, northY) * (180 / Math.PI);
  return Number.isFinite(azimuth) ? normalizeHeading(azimuth) : null;
}

function getHeadingReading(value: Location.LocationHeadingObject) {
  if (!Number.isFinite(value.accuracy) || value.accuracy < 0) return null;
  if (Number.isFinite(value.trueHeading) && value.trueHeading >= 0) {
    return { heading: normalizeHeading(value.trueHeading), isTrueHeading: true };
  }
  if (Number.isFinite(value.magHeading) && value.magHeading >= 0) {
    return { heading: normalizeHeading(value.magHeading), isTrueHeading: false };
  }
  return null;
}

function getCurrentPositionWithTimeout() {
  return new Promise<Location.LocationObject>((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error("Location request timed out")),
      LOCATION_TIMEOUT_MS
    );

    Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
      mayShowUserSettingsDialog: true,
    }).then(
      (location) => {
        clearTimeout(timeout);
        resolve(location);
      },
      (error: unknown) => {
        clearTimeout(timeout);
        reject(error);
      }
    );
  });
}

function getQiblaBearing({ latitude, longitude }: Position) {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeRadians = toRadians(latitude);
  const kaabaLatitudeRadians = toRadians(KAABA.latitude);
  const longitudeDifference = toRadians(KAABA.longitude - longitude);
  const y = Math.sin(longitudeDifference) * Math.cos(kaabaLatitudeRadians);
  const x =
    Math.cos(latitudeRadians) * Math.sin(kaabaLatitudeRadians) -
    Math.sin(latitudeRadians) * Math.cos(kaabaLatitudeRadians) * Math.cos(longitudeDifference);

  return (((Math.atan2(y, x) * 180) / Math.PI + 360) % 360);
}

function getDistanceKm({ latitude, longitude }: Position) {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDifference = toRadians(KAABA.latitude - latitude);
  const longitudeDifference = toRadians(KAABA.longitude - longitude);
  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(latitude)) *
      Math.cos(toRadians(KAABA.latitude)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getLocationLabel(address: Location.LocationGeocodedAddress | null) {
  if (!address) return null;
  return [address.city, address.district, address.region, address.country].find(Boolean) ?? null;
}

export default function QiblaScreen() {
  const { languages, currentLocation, themePalette } = useGlobalContext();
  const palette = getThemePalette(themePalette).audioColors;
  const styles = useMemo(() => createStyles(themePalette), [themePalette]);
  const currentLocationRef = useRef(currentLocation);
  const languagesRef = useRef(languages);
  currentLocationRef.current = currentLocation;
  languagesRef.current = languages;
  const routeParams = useLocalSearchParams<{
    latitude?: string | string[];
    longitude?: string | string[];
    city?: string | string[];
    country?: string | string[];
  }>();
  const routeLatitude = Array.isArray(routeParams.latitude) ? routeParams.latitude[0] : routeParams.latitude;
  const routeLongitude = Array.isArray(routeParams.longitude) ? routeParams.longitude[0] : routeParams.longitude;
  const routePosition = useMemo(
    () => routeLatitude && routeLongitude &&
      Number.isFinite(Number(routeLatitude)) && Number.isFinite(Number(routeLongitude))
      ? { latitude: Number(routeLatitude), longitude: Number(routeLongitude) }
      : null,
    [routeLatitude, routeLongitude]
  );
  const routeCity = Array.isArray(routeParams.city) ? routeParams.city[0] : routeParams.city;
  const routeCountry = Array.isArray(routeParams.country) ? routeParams.country[0] : routeParams.country;
  const { width: screenWidth } = useWindowDimensions();
  const compassSize = Math.min(screenWidth - 80, 280);
  const [position, setPosition] = useState<Position | null>(routePosition);
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
  const [locationName, setLocationName] = useState<string | null>([routeCity, routeCountry].filter(Boolean).join(", ") || null);
  const [heading, setHeading] = useState<number | null>(null);
  const [headingAccuracy, setHeadingAccuracy] = useState<CompassAccuracy>(0);
  const [usingMagneticHeading, setUsingMagneticHeading] = useState(false);
  const [loading, setLoading] = useState(routePosition === null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    let headingSubscription: Location.LocationSubscription | undefined;
    let headingTimeout: ReturnType<typeof setTimeout> | undefined;
    let accelerometerSubscription: ReturnType<typeof Accelerometer.addListener> | undefined;
    let deviceMotionSubscription: ReturnType<typeof DeviceMotion.addListener> | undefined;
    let magnetometerSubscription: ReturnType<typeof Magnetometer.addListener> | undefined;
    let receivedHeading = false;
    let fallbackStarted = false;
    let lastNativeHeadingAt: number | null = null;
    let gravity: Vector3 | null = null;
    let magneticField: Vector3 | null = null;
    let lastFallbackHeading: number | null = null;

    const stopSensorFallback = () => {
      accelerometerSubscription?.remove();
      deviceMotionSubscription?.remove();
      magnetometerSubscription?.remove();
      accelerometerSubscription = undefined;
      deviceMotionSubscription = undefined;
      magnetometerSubscription = undefined;
      fallbackStarted = false;
    };

    const updateFallbackHeading = (nextHeading: number | null) => {
      if (
        !active ||
        (lastNativeHeadingAt !== null && Date.now() - lastNativeHeadingAt < 3000) ||
        nextHeading === null
      ) {
        return;
      }

      const headingChange = lastFallbackHeading === null
        ? 360
        : Math.abs(((nextHeading - lastFallbackHeading + 540) % 360) - 180);
      if (headingChange < 1) return;

      lastFallbackHeading = nextHeading;
      receivedHeading = true;
      if (headingTimeout) clearTimeout(headingTimeout);
      setError((existingError) => existingError === "compassUnavailable" ? null : existingError);
      setHeading(nextHeading);
      setUsingMagneticHeading(true);
      setHeadingAccuracy(0);
    };

    const startSensorFallback = async () => {
      if (Platform.OS !== "android" || !active || fallbackStarted) {
        if (Platform.OS !== "android" && active && !receivedHeading) {
          setError("compassUnavailable");
        }
        return;
      }

      fallbackStarted = true;
      try {
        DeviceMotion.setUpdateInterval(200);
        deviceMotionSubscription = DeviceMotion.addListener(({ rotation }) => {
          const heading = -rotation.alpha * (180 / Math.PI);
          updateFallbackHeading(Number.isFinite(heading) ? normalizeHeading(heading) : null);
        });

        const [hasAccelerometer, hasMagnetometer] = await Promise.all([
          Accelerometer.isAvailableAsync(),
          Magnetometer.isAvailableAsync(),
        ]);
        if (
          !active ||
          (lastNativeHeadingAt !== null && Date.now() - lastNativeHeadingAt < 3000)
        ) {
          fallbackStarted = false;
          return;
        }
        if (!hasAccelerometer || !hasMagnetometer) {
          throw new Error("This device does not have the sensors needed for a compass.");
        }

        const updateHeadingFromVectors = () => {
          updateFallbackHeading(getMagneticHeading(gravity, magneticField));
        };

        Accelerometer.setUpdateInterval(200);
        Magnetometer.setUpdateInterval(200);
        accelerometerSubscription = Accelerometer.addListener((reading) => {
          gravity = reading;
          updateHeadingFromVectors();
        });
        magnetometerSubscription = Magnetometer.addListener((reading) => {
          magneticField = reading;
          updateHeadingFromVectors();
        });
      } catch (cause) {
        stopSensorFallback();
        console.warn("Could not start the Android compass sensor fallback:", cause);
        if (active && !receivedHeading) setError("compassUnavailable");
      }
    };

    const scheduleSensorFallback = () => {
      if (headingTimeout) clearTimeout(headingTimeout);
      headingTimeout = setTimeout(() => {
        if (
          active &&
          (lastNativeHeadingAt === null || Date.now() - lastNativeHeadingAt >= 3000)
        ) {
          void startSensorFallback();
        }
      }, 5000);
    };

    const start = async () => {
      const locationSnapshot = currentLocationRef.current;
      setLoading(routePosition === null && locationSnapshot?.latitude == null);
      setError(null);
      setHeading(null);
      setHeadingAccuracy(0);
      setUsingMagneticHeading(false);

      const savedLatitude = locationSnapshot?.latitude ?? routePosition?.latitude;
      const savedLongitude = locationSnapshot?.longitude ?? routePosition?.longitude;
      const hasSavedCoordinates =
        savedLatitude !== null && savedLatitude !== undefined && savedLatitude !== "" &&
        savedLongitude !== null && savedLongitude !== undefined && savedLongitude !== "" &&
        Number.isFinite(Number(savedLatitude)) && Number.isFinite(Number(savedLongitude));
      let hasCachedPosition = false;
      let cachedPosition: Position | null = hasSavedCoordinates
        ? { latitude: Number(savedLatitude), longitude: Number(savedLongitude) }
        : null;
      let cachedAccuracy: number | null = null;
      if (hasSavedCoordinates) {
        setPosition({ latitude: Number(savedLatitude), longitude: Number(savedLongitude) });
        setLocationName(
          [locationSnapshot?.city ?? routeCity, locationSnapshot?.state, locationSnapshot?.country ?? routeCountry]
            .filter(Boolean)
            .join(", ") || null
        );
        setLocationAccuracy(null);
        setLoading(false);
      }

      try {
        // Android motion sensors can start while the location permission check is in flight.
        const permissionRequest = Location.requestForegroundPermissionsAsync();
        if (Platform.OS === "android") {
          scheduleSensorFallback();
          void startSensorFallback();
        }
        const permission = await permissionRequest;
        if (!active) return;
        if (permission.status !== "granted") {
          if (headingTimeout) clearTimeout(headingTimeout);
          stopSensorFallback();
          setError("locationPermission");
          setLoading(false);
          return;
        }

        // Start heading independently so a slow sensor subscription cannot block location.
        if (Platform.OS !== "android") scheduleSensorFallback();
        void Location.watchHeadingAsync(
            (value) => {
              if (!active) return;
              const reading = getHeadingReading(value);
              if (!reading) return;
              receivedHeading = true;
              lastNativeHeadingAt = Date.now();
              stopSensorFallback();
              scheduleSensorFallback();
              setError((existingError) => existingError === "compassUnavailable" ? null : existingError);
              setHeading(reading.heading);
              setUsingMagneticHeading(!reading.isTrueHeading);
              setHeadingAccuracy(value.accuracy as CompassAccuracy);
            },
            (reason) => {
              console.warn("Qibla compass watcher failed:", reason);
              if (active && !receivedHeading) void startSensorFallback();
            }
          )
          .then((subscription) => {
            if (!active) subscription.remove();
            else headingSubscription = subscription;
          })
          .catch((cause) => {
            console.warn("Could not start Qibla compass watcher:", cause);
            if (active && !receivedHeading) void startSensorFallback();
          });

        try {
          const lastKnown = await Location.getLastKnownPositionAsync({
            maxAge: 5 * 60 * 1000,
            requiredAccuracy: 10_000,
          });
          if (active && lastKnown) {
            setPosition({ latitude: lastKnown.coords.latitude, longitude: lastKnown.coords.longitude });
            setLocationAccuracy(lastKnown.coords.accuracy ?? null);
            cachedPosition = {
              latitude: lastKnown.coords.latitude,
              longitude: lastKnown.coords.longitude,
            };
            cachedAccuracy = lastKnown.coords.accuracy ?? null;
            hasCachedPosition = true;
            setLoading(false);
          }
        } catch {
          // A cached fix is optional; request a fresh GPS position below.
        }

        let servicesEnabled = await Location.hasServicesEnabledAsync();
        if (!active) return;
        if (!servicesEnabled && Platform.OS === "android") {
          try {
            await Location.enableNetworkProviderAsync();
            servicesEnabled = await Location.hasServicesEnabledAsync();
          } catch {
            // Keep a usable cached fix; otherwise show location settings guidance.
          }
        }
        const canUseFreshLocation = servicesEnabled;
        if (!servicesEnabled) {
          if (!hasCachedPosition && !hasSavedCoordinates && !locationSnapshot?.city) {
            setError("locationServices");
            setLoading(false);
            return;
          }
          // A cached or saved location can still calculate the Qibla without live GPS.
          if (!active) return;
          setLoading(false);
        }

        let current: Location.LocationObject | null = null;
        if (canUseFreshLocation) {
          try {
            current = await getCurrentPositionWithTimeout();
          } catch (locationError) {
            console.warn("Fresh Qibla location request failed:", locationError);
          }
        }

        const fallbackCity = locationSnapshot?.city ?? routeCity;
        const fallbackCountry = locationSnapshot?.country ?? routeCountry;
        if (!current && fallbackCity && fallbackCountry) {
          try {
            const place = await Location.geocodeAsync(
              [fallbackCity, locationSnapshot?.state, fallbackCountry]
                .filter(Boolean)
                .join(", ")
            );
            if (place[0]) {
              current = {
                coords: {
                  latitude: place[0].latitude,
                  longitude: place[0].longitude,
                  accuracy: 10_000,
                  altitude: null,
                  altitudeAccuracy: null,
                  heading: null,
                  speed: null,
                },
                timestamp: Date.now(),
              };
              setLocationName(
                `${fallbackCity}, ${fallbackCountry} · ${languagesRef.current ? "موقع تقريبي" : "approximate"}`
              );
            }
          } catch (geocodeError) {
            console.warn("Could not use the saved city as a Qibla fallback:", geocodeError);
          }
        }

        if (!current && cachedPosition) {
          current = {
            coords: {
              ...cachedPosition,
              accuracy: cachedAccuracy,
              altitude: null,
              altitudeAccuracy: null,
              heading: null,
              speed: null,
            },
            timestamp: Date.now(),
          };
        }

        if (!current) throw new Error("No current or saved location could be resolved");
        if (!active) return;

        const nextPosition = {
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
        };
        setPosition(nextPosition);
        setLocationAccuracy(current.coords.accuracy ?? null);
        setLoading(false);

        try {
          const addresses = await Location.reverseGeocodeAsync(nextPosition);
          if (active) setLocationName(getLocationLabel(addresses[0] ?? null));
        } catch {
          // Coordinates and Qibla direction remain available without a place name.
        }
      } catch (cause) {
        console.warn("Could not load Qibla direction:", cause);
        if (active) {
          setError("locationUnavailable");
          setLoading(false);
        }
      }
    };

    void start();
    return () => {
      active = false;
      if (headingTimeout) clearTimeout(headingTimeout);
      headingSubscription?.remove();
      stopSensorFallback();
    };
  }, [retry, routePosition, routeCity, routeCountry]);

  const tryAgain = useCallback(() => setRetry((value) => value + 1), []);
  const qiblaBearing = position ? getQiblaBearing(position) : null;
  const distanceKm = position ? getDistanceKm(position) : null;
  const relativeBearing =
    qiblaBearing !== null && heading !== null
      ? ((qiblaBearing - heading + 360) % 360 + 360) % 360
      : 0;
  const errorMessage = languages
    ? error === "locationPermission"
      ? "اسمح بالوصول إلى موقعك لتحديد اتجاه القبلة."
      : error === "locationServices"
        ? "فعّل خدمات الموقع في جهازك ثم حاول مرة أخرى."
        : error === "compassUnavailable"
          ? "تم تحديد موقعك، لكن تعذر قراءة البوصلة. حرّك الهاتف بشكل الرقم ٨ ثم حاول مجددًا."
          : "تعذر تحديد موقعك. تحقق من GPS ثم حاول مرة أخرى."
    : error === "locationPermission"
      ? "Allow location access to find the Qibla from your current position."
      : error === "locationServices"
        ? "Turn on your device location, then try again."
        : error === "compassUnavailable"
            ? "Your location is ready, but the compass sensor is unavailable. Move the phone in a figure eight, then retry."
          : "We could not determine your location. Check your connection to GPS and try again.";

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <Goback onPress={() => router.back()} style={{}} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-6 mt-2 items-center">
          <View className="mb-3" style={styles.iconContainer}>
            <MaterialCommunityIcons name="compass-outline" size={23} color={palette.accent} />
          </View>
          <Text className="text-xs font-bold tracking-[3px]" style={styles.accentText}>
            {languages ? "اتجاه الصلاة" : "DIRECTION OF PRAYER"}
          </Text>
          <Text className="mt-1 text-center text-3xl font-extrabold" style={styles.primaryText}>
            {languages ? "محدد القبلة" : "Qibla Finder"}
          </Text>
          <Text className="mt-2 text-center text-sm" style={styles.secondaryText}>
            {languages ? "اعرف اتجاه الكعبة من موقعك." : "Face the Kaaba from wherever you are."}
          </Text>
        </View>

        <View className="mb-5 flex-row items-center rounded-2xl p-4" style={styles.surfaceCard}>
          <View className="mr-3" style={styles.locationIcon}>
            <MaterialIcons name="location-on" size={22} color={palette.accent} />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-semibold uppercase tracking-wider" style={styles.mutedText}>
              {languages ? "موقعك" : "Your location"}
            </Text>
            <Text numberOfLines={1} className="mt-1 text-base font-bold" style={styles.primaryText}>
              {loading && !position
                ? languages ? "جارٍ تحديد موقعك…" : "Finding your location…"
                : locationName ??
                  (position
                    ? `${position.latitude.toFixed(4)}°, ${position.longitude.toFixed(4)}°`
                    : languages ? "الموقع الحالي" : "Current location")}
            </Text>
          {position ? (
              <Text className="mt-1 text-xs" style={styles.mutedText}>
                {`${position.latitude.toFixed(4)}°, ${position.longitude.toFixed(4)}°`}
                {locationAccuracy !== null ? ` · ±${Math.round(locationAccuracy)} m` : ""}
              </Text>
            ) : null}
          </View>
          {loading ? <ActivityIndicator color={palette.accent} /> : null}
        </View>

        {error && !loading ? (
          <View className="mb-5 rounded-2xl p-4" style={styles.errorCard}>
            <Text className="text-sm leading-5" style={styles.errorText}>{errorMessage}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => error === "locationPermission" ? void Linking.openSettings() : tryAgain()}
              className="mt-3 self-start rounded-full px-4 py-2"
              style={styles.accentButton}
            >
              <Text className="font-bold" style={styles.accentButtonText}>
                {error === "locationPermission"
                  ? languages ? "فتح الإعدادات" : "Open settings"
                  : languages ? "حاول مجددًا" : "Try again"}
              </Text>
            </Pressable>
          </View>
        ) : null}

        <View className="items-center rounded-[28px] px-5 pb-6 pt-7" style={styles.surfaceCard}>
          <View className="mb-4 flex-row items-center justify-between self-stretch">
            <Text className="text-sm font-bold" style={styles.primaryText}>{languages ? "اتجاه القبلة" : "Qibla direction"}</Text>
            <Text className="text-sm font-bold" style={styles.accentText}>
              {qiblaBearing === null ? "—" : `${Math.round(qiblaBearing)}°`}
            </Text>
          </View>

          <QiblaCompass
            size={compassSize}
            relativeBearing={qiblaBearing === null ? null : heading === null ? qiblaBearing : relativeBearing}
            heading={heading}
            themePalette={themePalette}
          />

          <Text className="mt-5 text-base font-bold" style={styles.primaryText}>
            {heading === null
              ? languages ? "حرّك هاتفك لتحديد الاتجاه" : "Move your phone to find direction"
              : languages ? "استدر حتى يشير السهم إلى الأمام" : "Turn until the arrow points ahead"}
          </Text>
          <Text className="mt-1 text-center text-xs leading-5" style={styles.secondaryText}>
            {heading === null
              ? languages ? "أبقِ هاتفك أفقيًا وحرّكه برفق بشكل الرقم ٨." : "Keep your phone flat and move it gently in a figure eight."
              : usingMagneticHeading
                ? languages ? "تُستخدم البوصلة المغناطيسية؛ قد تتأثر بالأجسام المعدنية." : "Using magnetic north. Compass accuracy can vary near metal or electronics."
                : headingAccuracy <= 1
                  ? languages ? "تحتاج البوصلة إلى معايرة. حرّك هاتفك بشكل الرقم ٨." : "Compass needs calibration. Move your phone in a figure eight."
                  : languages ? "اتجاه مباشر · أبقِ هاتفك أفقيًا للحصول على أفضل دقة." : "Live compass direction · keep your phone flat for best accuracy."}
          </Text>
          <Text className="mt-3 rounded-full px-3 py-1.5 text-xs font-semibold" style={[styles.statusBadge, styles.secondaryText]}>
            {heading === null
              ? languages ? "\u062d\u0633\u0627\u0633 \u0627\u0644\u0628\u0648\u0635\u0644\u0629: \u0628\u0627\u0646\u062a\u0638\u0627\u0631 \u0627\u0644\u0642\u0631\u0627\u0621\u0629" : "Compass sensor: waiting for reading"
              : `${languages ? "\u0627\u0644\u0628\u0648\u0635\u0644\u0629" : "Heading"}: ${Math.round(heading)}°`}
          </Text>
        </View>

        <View className="mt-4 flex-row gap-3">
          <View className="flex-1 items-center rounded-2xl p-4" style={styles.surfaceCard}>
            <Text className="text-xs font-semibold uppercase tracking-wider" style={styles.mutedText}>
              {languages ? "المسافة إلى الكعبة" : "Distance to Kaaba"}
            </Text>
            <Text className="mt-2 text-2xl font-extrabold" style={styles.accentText}>
              {distanceKm === null ? "—" : Math.round(distanceKm).toLocaleString()}
            </Text>
            <Text className="text-xs" style={styles.mutedText}>{languages ? "كيلومتر" : "kilometers"}</Text>
          </View>
          <View className="flex-1 items-center justify-center rounded-2xl p-4" style={styles.surfaceCard}>
            <MaterialIcons name="mosque" size={34} color={palette.accent} />
            <Text className="mt-2 text-center text-xs font-semibold" style={styles.secondaryText}>{languages ? "مكة المكرمة" : "Makkah, Saudi Arabia"}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (themePalette: ThemePaletteId) => {
  const palette = getThemePalette(themePalette).audioColors;
  const isPlum = themePalette === "plum";
  const isOcean = themePalette === "ocean";
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: palette.background },
    scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 180 },
    iconContainer: {
      width: 56,
      height: 56,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 16,
      borderWidth: 1,
      borderColor: palette.separator,
      backgroundColor: palette.accentMuted,
    },
    accentText: { color: isPlum ? palette.accentPressed : palette.accent },
    primaryText: { color: palette.text },
    secondaryText: { color: palette.secondaryText },
    mutedText: { color: palette.mutedText },
    surfaceCard: {
      borderWidth: 1,
      borderColor: palette.separator,
      backgroundColor: palette.surface,
    },
    locationIcon: {
      width: 40,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 12,
      backgroundColor: palette.accentMuted,
    },
    errorCard: {
      borderWidth: 1,
      borderColor: isPlum
        ? "rgba(165, 92, 48, 0.3)"
        : isOcean
          ? "rgba(99, 199, 232, 0.28)"
          : "rgba(252, 211, 77, 0.2)",
      backgroundColor: palette.elevated,
    },
    errorText: { color: isPlum ? "#754019" : isOcean ? palette.text : "#FEF3C7" },
    accentButton: { backgroundColor: palette.accent },
    accentButtonText: { color: isPlum ? "#FFFFFF" : palette.background },
    statusBadge: { backgroundColor: palette.elevated },
  });
};
