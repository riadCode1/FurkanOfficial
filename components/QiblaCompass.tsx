import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, G, Line, Path, Polygon, Text as SvgText } from "react-native-svg";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { getThemePalette, type ThemePaletteId } from "../constants/Colors";

const CENTER = 180;
const LABELS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

type QiblaCompassProps = {
  size: number;
  relativeBearing: number | null;
  heading: number | null;
  themePalette: ThemePaletteId;
};

function pointAt(angle: number, radius: number) {
  const radians = (angle * Math.PI) / 180;
  return {
    x: CENTER + Math.sin(radians) * radius,
    y: CENTER - Math.cos(radians) * radius,
  };
}

function KaabaMarker() {
  return (
    <G>
      <Polygon points="164,31 180,22 196,31 180,40" fill="#333333" />
      <Polygon points="164,31 180,40 180,59 164,50" fill="#171717" />
      <Polygon points="180,40 196,31 196,50 180,59" fill="#050505" />
      <Path d="M164 38 L180 47 L196 38" fill="none" stroke="#d6ad47" strokeWidth="3" />
      <Path d="M164 45 L180 54 L196 45" fill="none" stroke="#f3e7bf" strokeWidth="2" />
      <Path d="M182 47 L187 44 L187 54 L182 57 Z" fill="#b58b32" />
    </G>
  );
}

export default function QiblaCompass({ size, relativeBearing, heading, themePalette }: QiblaCompassProps) {
  const palette = getThemePalette(themePalette).audioColors;
  const isPlum = themePalette === "plum";
  const isOcean = themePalette === "ocean";
  const compassColors = {
    outerFill: isPlum ? "#FBE8EF" : isOcean ? "#111C2E" : "#132019",
    outerStroke: isPlum ? "#D9A6B7" : isOcean ? "#35516F" : "#454545",
    innerFill: isPlum ? "#FFF7FA" : isOcean ? "#0B1220" : "#16231B",
    rimText: isPlum ? "#94727E" : isOcean ? "#7487A2" : "#829084",
    ringAccent: palette.accent,
    innerStroke: isPlum ? "#E3C5D0" : isOcean ? "#29405C" : "#414141",
    majorTick: isPlum ? "#755B65" : isOcean ? "#A8B6CA" : "#B9C4B8",
    mediumTick: isPlum ? "#94727E" : isOcean ? "#7487A2" : "#829084",
    minorTick: isPlum ? "#D9B7C3" : isOcean ? "#2C405A" : "#4B4B4B",
    compassLabel: isPlum ? "#755B65" : isOcean ? "#F4F8FF" : "#E5E5E5",
    roseFill: isPlum ? "#B83F68" : isOcean ? "#23677B" : "#285C3A",
    roseAlternate: isPlum ? "#F4D6E1" : isOcean ? "#193249" : "#454545",
    ornament: isPlum ? "#755B65" : isOcean ? "#A8B6CA" : "#B9C4B8",
    needleHighlight: isPlum ? "#FFF7FA" : isOcean ? "#E5F8FF" : "#F4F1E8",
    centerFill: isPlum ? "#F4D6E1" : isOcean ? "#1A2940" : "#19271F",
  };
  const reducedMotion = useReducedMotion();
  const rotation = useSharedValue(relativeBearing ?? 0);
  const needleStyle = useAnimatedStyle(() => ({
    transform: [{ rotateZ: `${rotation.value}deg` }],
  }));

  useEffect(() => {
    if (relativeBearing === null) return;
    const current = rotation.value;
    let next = relativeBearing;
    while (next - current > 180) next -= 360;
    while (next - current < -180) next += 360;
    rotation.value = reducedMotion
      ? next
      : withSpring(next, { damping: 20, stiffness: 150, mass: 0.8 });
  }, [reducedMotion, relativeBearing, rotation]);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 360 360">
        <Circle cx={CENTER} cy={CENTER} r="174" fill={compassColors.outerFill} stroke={compassColors.outerStroke} strokeWidth="2" />
        <Circle cx={CENTER} cy={CENTER} r="164" fill={compassColors.innerFill} stroke={palette.separator} strokeWidth="1" />
        {Array.from({ length: 32 }, (_, index) => {
          const angle = index * 11.25;
          const position = pointAt(angle, 169);
          return (
            <SvgText
              key={`rim-${index}`}
              x={position.x}
              y={position.y}
              fill={compassColors.rimText}
              fontSize="5.5"
              letterSpacing="1"
              textAnchor="middle"
              rotation={angle}
              origin={`${position.x},${position.y}`}
            >
              MOSALY
            </SvgText>
          );
        })}
        <Circle cx={CENTER} cy={CENTER} r="151" fill={compassColors.outerFill} stroke={compassColors.ringAccent} strokeWidth="7" />
        <Circle cx={CENTER} cy={CENTER} r="141" fill={compassColors.innerFill} stroke={compassColors.innerStroke} strokeWidth="1.5" />
        <G rotation={heading === null ? 0 : -heading} originX={CENTER} originY={CENTER}>
          {Array.from({ length: 72 }, (_, index) => {
            const angle = index * 5;
            const major = index % 6 === 0;
            const medium = index % 3 === 0;
            const start = pointAt(angle, major ? 128 : medium ? 131 : 134);
            const end = pointAt(angle, 139);
            return (
              <Line
                key={`tick-${index}`}
                x1={start.x}
                y1={start.y}
                x2={end.x}
                y2={end.y}
                stroke={major ? compassColors.majorTick : medium ? compassColors.mediumTick : compassColors.minorTick}
                strokeWidth={major ? 2.5 : medium ? 1.5 : 0.8}
                strokeLinecap="round"
              />
            );
          })}
          {Array.from({ length: 24 }, (_, index) => {
            const angle = index * 15;
            const position = pointAt(angle, 119);
            return (
              <SvgText
                key={`degree-${index}`}
                x={position.x}
                y={position.y + 2.5}
                fill={compassColors.majorTick}
                fontSize="7"
                fontWeight="600"
                textAnchor="middle"
              >
                {angle}
              </SvgText>
            );
          })}
          {LABELS.map((label, index) => {
            const position = pointAt(index * 45, 83);
            return (
              <SvgText
                key={label}
                x={position.x}
                y={position.y + 5}
                fill={label === "N" ? compassColors.ringAccent : compassColors.compassLabel}
                fontSize={label.length === 1 ? 17 : 12}
                fontWeight="500"
                textAnchor="middle"
              >
                {label}
              </SvgText>
            );
          })}
          {Array.from({ length: 8 }, (_, index) => {
            const angle = index * 45;
            const longPoint = pointAt(angle, index % 2 === 0 ? 67 : 55);
            const leftPoint = pointAt(angle - 11, 13);
            const rightPoint = pointAt(angle + 11, 13);
            return (
              <Polygon
                key={`rose-${index}`}
                points={`${CENTER},${CENTER} ${longPoint.x},${longPoint.y} ${leftPoint.x},${leftPoint.y} ${rightPoint.x},${rightPoint.y}`}
                fill={index % 2 === 0 ? compassColors.roseFill : compassColors.roseAlternate}
                stroke={compassColors.mediumTick}
                strokeWidth="1"
              />
            );
          })}
        </G>
        <Path
          d="M180 19 C168 2 155 9 162 23 C166 31 176 30 176 23 C175 17 168 17 168 22 M180 19 C192 2 205 9 198 23 C194 31 184 30 184 23 C185 17 192 17 192 22 M180 18 C176 10 178 5 180 2 C182 5 184 10 180 18 M157 34 C145 23 139 34 148 40 C154 44 159 40 156 36 M203 34 C215 23 221 34 212 40 C206 44 201 40 204 36"
          fill="none"
          stroke={compassColors.ornament}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <Path d="M180 24 L170 39 L180 34 L190 39 Z" fill={compassColors.ringAccent} stroke={compassColors.outerFill} strokeWidth="2" />
      </Svg>

      {relativeBearing !== null ? (
        <Animated.View pointerEvents="none" style={[styles.needleLayer, { width: size, height: size }, needleStyle]}>
          <Svg width={size} height={size} viewBox="0 0 360 360">
            <Path d="M180 181 L168 153 L180 63 L192 153 Z" fill={compassColors.ringAccent} />
            <Path d="M180 181 L180 63" stroke={compassColors.needleHighlight} strokeOpacity="0.55" strokeWidth="1.5" />
            <KaabaMarker />
          </Svg>
        </Animated.View>
      ) : null}
      <Svg pointerEvents="none" width={size} height={size} viewBox="0 0 360 360" style={StyleSheet.absoluteFillObject}>
        <Circle cx={CENTER} cy={CENTER} r="17" fill={compassColors.outerFill} />
        <Circle cx={CENTER} cy={CENTER} r="12" fill={compassColors.centerFill} stroke={compassColors.ringAccent} strokeWidth="3" />
        <Circle cx={CENTER} cy={CENTER} r="4" fill={compassColors.ringAccent} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", justifyContent: "center" },
  needleLayer: { position: "absolute", top: 0, left: 0 },
});
