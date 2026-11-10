import { LocalizedText as Text } from "@/components/LocalizedText";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MaterialIcons } from "@expo/vector-icons";
import { AudioColors } from "../constants/Colors";

const DISMISSED_STORE_UPDATE_KEY = "dismissedPlayStoreUpdateVersion";
const LANGUAGE_STORAGE_KEY = "checked";

type ReleaseNotesModalProps = {
  storeVersion: string | null;
  onDismiss: () => void;
  onUpdate: () => Promise<void>;
  onOpenStore: () => Promise<void>;
};

export default function ReleaseNotesModal({
  storeVersion,
  onDismiss,
  onUpdate,
  onOpenStore,
}: ReleaseNotesModalProps) {
  const [visible, setVisible] = useState(false);
  const [isArabic, setIsArabic] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setVisible(false);
    setError("");

    if (!storeVersion) return () => {
      active = false;
    };

    const checkDismissedVersion = async () => {
      try {
        const [dismissedVersion, savedLanguage] = await Promise.all([
          AsyncStorage.getItem(DISMISSED_STORE_UPDATE_KEY),
          AsyncStorage.getItem(LANGUAGE_STORAGE_KEY),
        ]);
        if (!active) return;

        setIsArabic(savedLanguage === "ar" || savedLanguage === "first");
        setVisible(dismissedVersion !== storeVersion);
      } catch (cause) {
        console.error("Could not check whether the Play Store update was dismissed:", cause);
        if (active) setVisible(true);
      }
    };

    void checkDismissedVersion();
    return () => {
      active = false;
    };
  }, [storeVersion]);

  const dismiss = async () => {
    setVisible(false);
    onDismiss();
    if (!storeVersion) return;
    try {
      await AsyncStorage.setItem(DISMISSED_STORE_UPDATE_KEY, storeVersion);
    } catch (cause) {
      console.error("Could not save dismissed Play Store update version:", cause);
    }
  };

  const startUpdate = async () => {
    if (updating) return;
    setUpdating(true);
    setError("");
    try {
      await onUpdate();
      await dismiss();
    } catch (cause) {
      console.error("Could not start the Play Store update:", cause);
      setError(
        isArabic
          ? "تعذر بدء التحديث. يرجى المحاولة مرة أخرى."
          : "The update could not be started. Please try again."
      );
    } finally {
      setUpdating(false);
    }
  };

  const openStoreListing = async () => {
    try {
      await onOpenStore();
    } catch (cause) {
      console.error("Could not open the Furkan Play Store listing:", cause);
      setError(
        isArabic
          ? "تعذر فتح متجر Google Play. ابحث عن الفرقان في المتجر."
          : "Could not open Google Play. Search for Furkan in the store."
      );
    }
  };

  const isRightToLeft = isArabic;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => void dismiss()}
    >
      <View style={styles.overlay}>
        <View
          accessibilityViewIsModal
          style={[styles.card, isRightToLeft && styles.cardArabic]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isArabic ? "إغلاق" : "Close"}
            onPress={() => void dismiss()}
            hitSlop={10}
            style={({ pressed }) => [styles.closeButton, pressed && styles.buttonPressed]}
          >
            <MaterialIcons name="close" size={22} color={AudioColors.secondaryText} />
          </Pressable>
          <View style={styles.icon}>
            <MaterialIcons name="system-update" size={25} color={AudioColors.accent} />
          </View>
          <Text style={[styles.title, isArabic && styles.textArabic]}>
            {isArabic ? "تحديث جديد متاح" : "A new update is available"}
          </Text>
          <Text style={[styles.message, isArabic && styles.textArabic]}>
            {isArabic
              ? "حدّث الفرقان من متجر Google Play للاستفادة من أحدث التحسينات."
              : "Update Furkan from Google Play to get the latest improvements."}
          </Text>
          {error ? (
            <Text accessibilityRole="alert" style={[styles.error, isArabic && styles.textArabic]}>
              {error}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            disabled={updating}
            onPress={() => void startUpdate()}
            style={({ pressed }) => [
              styles.updateButton,
              pressed && styles.buttonPressed,
              updating && styles.disabled,
            ]}
          >
            {updating ? (
              <ActivityIndicator color={AudioColors.background} />
            ) : (
              <Text style={styles.updateButtonText}>
                {isArabic ? "تحديث من Google Play" : "Update from Google Play"}
              </Text>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="link"
            onPress={() => void openStoreListing()}
            style={({ pressed }) => [styles.storeButton, pressed && styles.buttonPressed]}
          >
            <MaterialIcons name="open-in-new" size={17} color={AudioColors.accent} />
            <Text style={styles.storeButtonText}>
              {isArabic ? "عرض التطبيق في متجر Play" : "View app in Play Store"}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={updating}
            onPress={() => void dismiss()}
            style={styles.laterButton}
          >
            <Text style={styles.laterText}>
              {isArabic ? "ليس الآن" : "Not now"}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
  },
  card: {
    alignItems: "center",
    padding: 24,
    paddingTop: 31,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: AudioColors.separator,
    backgroundColor: AudioColors.surface,
  },
  cardArabic: { alignItems: "stretch" },
  closeButton: {
    position: "absolute",
    top: 12,
    right: 12,
    zIndex: 1,
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    backgroundColor: AudioColors.elevated,
  },
  icon: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderRadius: 18,
    backgroundColor: AudioColors.accentMuted,
  },
  title: {
    color: AudioColors.text,
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
  },
  message: {
    marginTop: 14,
    color: AudioColors.secondaryText,
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
  },
  textArabic: { textAlign: "right", writingDirection: "rtl" },
  error: {
    alignSelf: "stretch",
    marginTop: 12,
    color: "#FFB4A9",
    fontSize: 13,
    lineHeight: 19,
  },
  updateButton: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "stretch",
    marginTop: 22,
    borderRadius: 16,
    backgroundColor: AudioColors.accent,
  },
  updateButtonText: { color: AudioColors.background, fontSize: 15, fontWeight: "700" },
  storeButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    alignSelf: "stretch",
    marginTop: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AudioColors.separator,
  },
  storeButtonText: { color: AudioColors.accent, fontSize: 14, fontWeight: "700" },
  laterButton: { minHeight: 43, alignItems: "center", justifyContent: "center", alignSelf: "stretch" },
  laterText: { color: AudioColors.secondaryText, fontSize: 14, fontWeight: "600" },
  buttonPressed: { opacity: 0.78 },
  disabled: { opacity: 0.65 },
});
