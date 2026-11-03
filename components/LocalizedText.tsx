import React, { forwardRef } from "react";
import {
  Alert as NativeAlert,
  Text as NativeText,
  TextInput as NativeTextInput,
  type TextInputProps,
  type TextProps,
} from "react-native";
import { cssInterop } from "nativewind";
import { getActiveLanguage, useAppLanguage } from "../constants/languageContext";
import { translateChildren } from "../constants/translateChildren";
import { translateUiText } from "../constants/translations";
import { getThemePalette } from "../constants/Colors";
import { useGlobalContext } from "../context/GlobalProvider";

type LocalizedTextProps = TextProps & { className?: string };
type LocalizedTextInputProps = TextInputProps & { className?: string };

export const LocalizedText = forwardRef<NativeText, LocalizedTextProps>(
  function LocalizedText({ children, accessibilityLabel, accessibilityHint, style, ...props }, ref) {
    const language = useAppLanguage();
    const { themePalette } = useGlobalContext();
    const palette = getThemePalette(themePalette);
    return (
      <NativeText
        ref={ref}
        {...props}
        style={[{ color: palette.audioColors.text }, style]}
        accessibilityLabel={translateUiText(language, accessibilityLabel)}
        accessibilityHint={translateUiText(language, accessibilityHint)}
      >
        {translateChildren(children, language)}
      </NativeText>
    );
  },
);

export const LocalizedTextInput = forwardRef<
  NativeTextInput,
  LocalizedTextInputProps
>(function LocalizedTextInput(
  { placeholder, accessibilityLabel, accessibilityHint, style, ...props },
  ref,
) {
  const language = useAppLanguage();
  const { themePalette } = useGlobalContext();
  const palette = getThemePalette(themePalette);
  return (
    <NativeTextInput
      ref={ref}
      {...props}
      style={[{ color: palette.audioColors.text }, style]}
      placeholder={translateUiText(language, placeholder)}
      accessibilityLabel={translateUiText(language, accessibilityLabel)}
      accessibilityHint={translateUiText(language, accessibilityHint)}
    />
  );
});

export const LocalizedAlert = {
  alert(
    title: string,
    message?: string,
    buttons?: Parameters<typeof NativeAlert.alert>[2],
    options?: Parameters<typeof NativeAlert.alert>[3],
  ) {
    const language = getActiveLanguage();
    const localizedButtons = buttons?.map((button) => ({
      ...button,
      text: translateUiText(language, button.text),
    }));

    return NativeAlert.alert(
      translateUiText(language, title),
      translateUiText(language, message),
      localizedButtons,
      options,
    );
  },
};

cssInterop(LocalizedText, { className: "style" });
cssInterop(LocalizedTextInput, { className: "style" });
