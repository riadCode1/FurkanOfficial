import { LocalizedText as Text } from "@/components/LocalizedText";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Colors } from "@/constants/Colors";

const ONBOARDING_COMPLETE_KEY = "firstRunOnboardingCompleteV1";
const LANGUAGE_STORAGE_KEY = "checked";

export default function IndexRoute() {
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    const chooseStartRoute = async () => {
      setError("");
      try {
        const [onboardingComplete, savedLanguage] = await Promise.all([
          AsyncStorage.getItem(ONBOARDING_COMPLETE_KEY),
          AsyncStorage.getItem(LANGUAGE_STORAGE_KEY),
        ]);
        if (!active) return;

        const isExistingUser = onboardingComplete === "true" || savedLanguage !== null;
        router.replace(isExistingUser ? "/(tabs)/(Home)/Index" : "/onboarding");
      } catch (cause) {
        console.error("Could not determine the app's first-run route:", cause);
        if (active) setError("We couldn't load your saved settings. Please try again.");
      }
    };

    void chooseStartRoute();
    return () => {
      active = false;
    };
  }, [attempt]);

  return (
    <View style={styles.container}>
      {error ? (
        <>
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setAttempt((current) => current + 1)}
            style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </>
      ) : (
        <ActivityIndicator color={Colors.blue} size="large" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    backgroundColor: Colors.background,
  },
  error: { color: Colors.text, fontSize: 15, lineHeight: 22, textAlign: "center" },
  retryButton: {
    minHeight: 46,
    justifyContent: "center",
    marginTop: 18,
    paddingHorizontal: 24,
    borderRadius: 15,
    backgroundColor: Colors.blue,
  },
  retryText: { color: Colors.background, fontWeight: "700" },
  pressed: { opacity: 0.75 },
});
