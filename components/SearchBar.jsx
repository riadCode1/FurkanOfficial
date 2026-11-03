import { LocalizedTextInput as TextInput } from "@/components/LocalizedText";
import { View, useWindowDimensions, StyleSheet } from "react-native";
import React, { useMemo, useState } from "react";
import { MaterialIcons } from "@expo/vector-icons";
import { getThemePalette } from "../constants/Colors";
import { useGlobalContext } from "../context/GlobalProvider";

const SearchBar = ({ title, setSearchQuery, searchQuery }) => {
  const { width } = useWindowDimensions();
  const [isFocused, setIsFocused] = useState(false);
  const { languages, themePalette } = useGlobalContext();
  const palette = getThemePalette(themePalette).audioColors;
  const styles = useMemo(() => createStyles(palette), [palette]);

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.searchField,
          {
            borderColor: isFocused
              ? palette.accent
              : palette.separator,
            width: width * 0.93,
          },
        ]}
      >
        <MaterialIcons
          name="search"
          size={25}
          color={palette.secondaryText}
          style={styles.searchIcon}
        />
        <TextInput
          placeholder={title}
          placeholderTextColor={palette.secondaryText}
          onChangeText={setSearchQuery}
          value={searchQuery}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={[
            styles.textInput,
            { textAlign: languages ? "right" : "left" },
          ]}
        />

        {searchQuery?.length >= 1 ? (
          <MaterialIcons
            onPress={() => setSearchQuery("")}
            name="close"
            size={24}
            color={palette.secondaryText}
          />
        ) : (
          null
        )}
      </View>
    </View>
  );
};

export default SearchBar;

const createStyles = (palette) => {
  return StyleSheet.create({
    container: {},
    searchField: {
      borderWidth: 1,
      borderRadius: 19,
      paddingHorizontal: 16,
      flexDirection: "row",
      alignItems: "center",
      height: 54,
      backgroundColor: palette.elevated,
    },
    searchIcon: { marginEnd: 12 },
    textInput: {
      flex: 1,
      paddingVertical: 0,
      color: palette.text,
      fontSize: 14,
    },
  });
};
