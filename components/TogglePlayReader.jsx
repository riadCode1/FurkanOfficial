import React from "react";
import { TouchableRipple } from "react-native-paper";
import { AudioColors } from "../constants/Colors";
import { MaterialIcons } from "@expo/vector-icons";
import { useWindowDimensions } from "react-native";

const TogglePlayReader = ({ isPlaying, togglePlayback, onPlay }) => {
  const { width } = useWindowDimensions();

  const dynamicSize = width > 700 ? 46 : 42;

  return (
    <TouchableRipple
      onPress={isPlaying ? togglePlayback : onPlay}
      rippleColor="rgba(214, 179, 106, 0.2)"
      style={[
        styles.playPauseButton,
        {
          width: dynamicSize,
          height: dynamicSize,
          borderRadius: dynamicSize / 2,
        },
      ]}
      borderless
    >
      <MaterialIcons
        name={isPlaying ? "pause" : "play-arrow"}
        size={22}
        color={AudioColors.background}
      />
    </TouchableRipple>
  );
};

export default TogglePlayReader;

const styles = {
  playPauseButton: {
    backgroundColor: AudioColors.accent,
    justifyContent: "center",
    alignItems: "center",
  },
};
