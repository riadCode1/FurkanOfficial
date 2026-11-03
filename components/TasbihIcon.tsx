import React from "react";
import Svg, { Circle, Path } from "react-native-svg";

type TasbihIconProps = {
  size?: number;
};

export default function TasbihIcon({ size = 38 }: TasbihIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel="Tasbih prayer beads">
      <Circle cx={24} cy={21} r={13} fill="none" stroke="#83BFA1" strokeWidth={1.5} />
      <Circle cx={24} cy={8} r={2.2} fill="#D6B36A" />
      <Circle cx={33.2} cy={11.8} r={2.2} fill="#D6B36A" />
      <Circle cx={37} cy={21} r={2.2} fill="#D6B36A" />
      <Circle cx={33.2} cy={30.2} r={2.2} fill="#D6B36A" />
      <Circle cx={24} cy={34} r={2.8} fill="#F4C76A" />
      <Circle cx={14.8} cy={30.2} r={2.2} fill="#D6B36A" />
      <Circle cx={11} cy={21} r={2.2} fill="#D6B36A" />
      <Circle cx={14.8} cy={11.8} r={2.2} fill="#D6B36A" />
      <Path d="M24 37 L24 41 M21 36 L19 40 M27 36 L29 40" stroke="#F4C76A" strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}
