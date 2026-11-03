import { LocalizedText as Text } from "@/components/LocalizedText";
import { Dimensions, StyleSheet, View } from 'react-native';import React from 'react'
import { LinearGradient } from "expo-linear-gradient";
let { width, height } = Dimensions.get("window");

const Lineargradient = () => {
  return (
    <LinearGradient
               colors={[
                 "transparent",
                 "rgba(11,21,17,1)",
                 "rgba(11,21,17,1)",
                 "rgba(11,21,17,1)",
               ]}
               style={{
                 width: width,
                 height: height * 0.1,
                 position: "absolute",
                 zIndex: 1,
                 bottom: 0,
               }}
               start={{ x: 0.5, y: 0 }}
               end={{ x: 0.5, y: 2 }}
             />
  )
}

export default Lineargradient

const styles = StyleSheet.create({})