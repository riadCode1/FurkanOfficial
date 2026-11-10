import React, { useCallback, useEffect, useState } from "react";
import "../global.css";
import { router, SplashScreen, Stack, usePathname } from "expo-router";
import { Provider as PaperProvider } from "react-native-paper";
import "react-native-reanimated";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ModalPortal } from "react-native-modals";
import GlobalProvider, { useGlobalContext } from "../context/GlobalProvider";

import TrackPlayer from "react-native-track-player";
import { useSetupTrackPlayer } from "@/hooks/useSetupTrackPlayer";
import { playbackService } from "../constants/playbackService";
import { Linking, Platform, View } from "react-native";
import * as Notifications from "expo-notifications";
import * as NavigationBar from 'expo-navigation-bar';


import SpInAppUpdates, {
  IAUUpdateKind,
} from 'sp-react-native-in-app-updates';
import { Colors, getThemePalette } from "@/constants/Colors";
import { vars } from "nativewind";
import { ScrollToTopProvider } from "../context/ScrollToTopProvider";
import ReleaseNotesModal from "../components/ReleaseNotesModal";



SplashScreen.preventAutoHideAsync();

TrackPlayer.registerPlaybackService(() => playbackService);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function RootLayout() {
  const [storeUpdateVersion, setStoreUpdateVersion] = useState<string | null>(null);
  const pathname = usePathname();
  const canShowStoreUpdate =
    pathname !== "/" &&
    !pathname.toLowerCase().endsWith("/onboarding");

  useEffect(() => {
    if (Platform.OS !== "android") return;
    let active = true;

    const checkForStoreUpdate = async () => {
      try {
        const result = await new SpInAppUpdates(false).checkNeedsUpdate();
        if (active && result.shouldUpdate) {
          setStoreUpdateVersion(result.storeVersion);
        }
      } catch (error) {
        const message = String(error);
        if (
          message.includes("Install Error(-10)") ||
          message.includes("ERROR_APP_NOT_OWNED") ||
          message.includes("Install Error(-6)") ||
          message.includes("ERROR_INSTALL_NOT_ALLOWED")
        ) {
          return;
        }
        console.error("Could not check for a Google Play update:", error);
      }
    };

    void checkForStoreUpdate();
    return () => {
      active = false;
    };
  }, []);

  const startStoreUpdate = useCallback(async () => {
    await new SpInAppUpdates(false).startUpdate({
      updateType: IAUUpdateKind.IMMEDIATE,
    });
  }, []);

  const openPlayStoreListing = useCallback(async () => {
    await Linking.openURL(
      "https://play.google.com/store/apps/details?id=com.riadp1.Quran"
    );
  }, []);

  const dismissStoreUpdate = useCallback(() => {
    setStoreUpdateVersion(null);
  }, []);


// native tab bar 

 useEffect(() => {
      if (Platform.OS !== "android") return;

      NavigationBar.setButtonStyleAsync("light");
   }, [])


  const handleTrackPlayerLoaded = useCallback(() => {
    SplashScreen.hideAsync();
  }, []);

  useSetupTrackPlayer({
    onLoad: handleTrackPlayerLoaded,
  });
  useEffect(() => {
    const handleDeepLink = (url: string) => {
      if (url === "trackplayer://notification.click") {
        // Navigate to your player screen
        router.navigate("/(tabs)/(Home)/Index"); // Replace with your navigation logic
      }
    };

    // Check if the app was launched from a closed state with the URI
    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink(url);
    });

    // Listen for incoming links while the app is running
    Linking.addEventListener("url", ({ url }) => {
      handleDeepLink(url);
    });

    // Cleanup
    return () => {
      Linking.removeAllListeners("url");
    };
  }, []);
  {
    /*check internet */
  }

  

  return (
    <GlobalProvider>
      <ThemedApplicationFrame>
      

       
          <PaperProvider>
           
            <ScrollToTopProvider>
            <Stack>


              
              <Stack.Screen
                name="index"
                options={{
                  animation: "fade",
                  headerShown: false,
                }}
              />
              <Stack.Screen
                name="onboarding"
                options={{
                  animation: "fade",
                  headerShown: false,
                }}
              />
              <Stack.Screen
                name="(auth)"
                options={{
                  animation: "slide_from_bottom",
                  headerShown: false,
                }}
              />
              <Stack.Screen
                name="(tabs)"
                options={{
                  animation: "fade",
                  headerShown: false,
                  navigationBarColor:Colors.background,
                  
                }}
              />
            </Stack>
            <ModalPortal />
            <ReleaseNotesModal
              storeVersion={canShowStoreUpdate ? storeUpdateVersion : null}
              onUpdate={startStoreUpdate}
              onOpenStore={openPlayStoreListing}
              onDismiss={dismissStoreUpdate}
            />
            </ScrollToTopProvider>
          </PaperProvider>
      
        
      </ThemedApplicationFrame>
    </GlobalProvider>
  );
}

function ThemedApplicationFrame({ children }: { children: React.ReactNode }) {
  const { themePalette } = useGlobalContext();
  const palette = getThemePalette(themePalette);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    Promise.all([
      NavigationBar.setBackgroundColorAsync(palette.audioColors.background),
      NavigationBar.setButtonStyleAsync("light"),
    ]).catch((error) => {
      console.warn("Could not update the Android navigation bar theme:", error);
    });
  }, [palette]);

  return (
    <GestureHandlerRootView
      style={{ flex: 1, backgroundColor: palette.audioColors.background }}
    >
      <View
        className="flex-1 bg-background"
        style={vars({
          "--app-background": palette.audioColors.background,
          "--app-surface": palette.audioColors.surface,
          "--app-elevated": palette.audioColors.elevated,
          "--app-accent": palette.audioColors.accent,
          "--app-primary-text": palette.audioColors.text,
          "--app-secondary-text": palette.audioColors.secondaryText,
          "--app-muted-text": palette.audioColors.mutedText,
          "--app-border": palette.audioColors.separator,
        })}
      >
        {children}
      </View>
    </GestureHandlerRootView>
  );
}
