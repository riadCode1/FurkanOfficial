import React, { useMemo } from "react";
import { StyleSheet, I18nManager, useWindowDimensions } from "react-native";
import { TouchableRipple } from "react-native-paper";
import { MaterialIcons } from "@expo/vector-icons";
import { getThemePalette } from "../constants/Colors";
import { router } from "expo-router";
import { useGlobalContext } from "../context/GlobalProvider";

const Goback = ({ onPress, inline = false, style }) => {
  const { width } = useWindowDimensions();
  const leftPosition = width > 700 ? 32 : 16;
  const { languages, themePalette } = useGlobalContext();
  const palette = getThemePalette(themePalette).audioColors;
  const styles = useMemo(() => createStyles(palette), [palette]);
  const isRTL = languages || I18nManager.isRTL;
  const edgePosition = isRTL
    ? { right: leftPosition }
    : { left: leftPosition };
  const buttonStyle = inline
    ? styles.inlineButton
    : [styles.backButton, edgePosition];

  return (
    <TouchableRipple
      accessibilityRole="button"
      accessibilityLabel={isRTL ? "رجوع" : "Go back"}
      onPress={onPress || (() => router.back())}
      rippleColor={palette.accentMuted}
      style={[buttonStyle, style]}
      borderless={inline}
    >
      <MaterialIcons
        name={ "arrow-back"}
        size={24}
        color={palette.text}
      />
    </TouchableRipple>
  );
};

export default Goback;

const createStyles = (palette) => StyleSheet.create({
  backButton: {
    position: "absolute",
    top: 50,
    zIndex: 99,
    elevation: 50,
    width: 42,
    height: 42,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: palette.elevated,
    borderWidth: 1,
    borderColor: palette.separator,
    borderRadius: 21,
  },
  inlineButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: palette.elevated,
    borderWidth: 1,
    borderColor: palette.separator,
  },
});
