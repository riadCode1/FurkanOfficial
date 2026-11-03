import React from "react";
import { useWindowDimensions } from "react-native";
import { TouchableRipple } from "react-native-paper";
import { AudioColors } from "../constants/Colors";
import { MaterialIcons } from "@expo/vector-icons";

const TogglePlay = ({
  name,
  dataAudio,
  togglePlayback,
  playAuto,
  arab_name,
  id,
  isPlaying,
}) => {
  const { width } = useWindowDimensions();

  const dynamicSize = width > 700 ? 46 : 42;

  return (
    <TouchableRipple
      onPress={
        isPlaying
          ? togglePlayback
          : () =>
              playAuto(
                dataAudio[0]?.audio_url,
                1,
                "Al-Fatihah",
                name,
                arab_name,
                id,
                "الفاتحة"
              )
      }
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

const styles = {
  playPauseButton: {
    backgroundColor: AudioColors.accent,
    justifyContent: "center",
    alignItems: "center",
  },
};

export default TogglePlay;
