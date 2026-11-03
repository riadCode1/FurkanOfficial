import {LocalizedText as Text, LocalizedAlert as Alert} from "@/components/LocalizedText";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Linking, Pressable, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { MaterialIcons } from "@expo/vector-icons";
import TrackPlayer, { Event, RepeatMode, State } from "react-native-track-player";
import { useIsFocused } from "@react-navigation/native";
import { useGlobalContext } from "../../../context/GlobalProvider";
import { Colors } from "../../../constants/Colors";
import Goback from "../../../components/Goback";
import { SUNNI_ADHAN_RECORDINGS } from "../../../constants/adhanRecordings";
import {
  refreshPrayerNotifications,
} from "../../../constants/notificationReminders";

const AdhanAudio = () => {
  const { currentLocation, languages, checked } = useGlobalContext();
  const isFocused = useIsFocused();
  const previewSessionRef = useRef(null);
  const isRestoringPreviewRef = useRef(false);
  const [selectedAdhanId, setSelectedAdhanId] = useState(SUNNI_ADHAN_RECORDINGS[0].id);
  const [isPreferenceLoaded, setIsPreferenceLoaded] = useState(false);
  const [isSavingSelection, setIsSavingSelection] = useState(false);
  const [previewingAdhanId, setPreviewingAdhanId] = useState(null);
  const [loadingAdhanId, setLoadingAdhanId] = useState(null);

  useEffect(() => {
    let isCurrent = true;
    AsyncStorage.getItem("preferredAdhanRecordingId")
      .then((savedId) => {
        if (!isCurrent) return;
        if (SUNNI_ADHAN_RECORDINGS.some((recording) => recording.id === savedId)) {
          setSelectedAdhanId(savedId);
        }
      })
      .catch((error) => console.warn("Could not load Adhan selection:", error))
      .finally(() => {
        if (isCurrent) setIsPreferenceLoaded(true);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const restorePreviewAudio = useCallback(async () => {
    const session = previewSessionRef.current;
    if (!session || isRestoringPreviewRef.current) return;

    isRestoringPreviewRef.current = true;
    previewSessionRef.current = null;
    try {
      await TrackPlayer.reset();
      if (session.queue.length > 0) {
        await TrackPlayer.add(session.queue);
        await TrackPlayer.setRepeatMode(session.repeatMode);
        if (session.trackIndex !== undefined && session.trackIndex < session.queue.length) {
          await TrackPlayer.skip(session.trackIndex);
          if (session.position > 0) await TrackPlayer.seekTo(session.position);
          if (session.wasPlaying) await TrackPlayer.play();
          else await TrackPlayer.pause();
        }
      } else {
        await TrackPlayer.setRepeatMode(session.repeatMode);
      }
    } catch (error) {
      console.error("Could not restore Quran playback after Adhan preview:", error);
      Alert.alert(
        languages ? "تعذر استعادة التشغيل" : "Could not restore playback",
        languages ? "أعد تشغيل التلاوة من المشغل." : "Please resume your recitation from the player."
      );
    } finally {
      previewSessionRef.current = null;
      isRestoringPreviewRef.current = false;
      setPreviewingAdhanId(null);
      setLoadingAdhanId(null);
    }
  }, [languages]);

  useEffect(() => {
    const endedListener = TrackPlayer.addEventListener(
      Event.PlaybackQueueEnded,
      async ({ track: trackIndex }) => {
        try {
          const endedTrack = await TrackPlayer.getTrack(trackIndex);
          if (endedTrack?.isAdhanPreview) await restorePreviewAudio();
        } catch (error) {
          console.error("Could not inspect finished Adhan preview:", error);
        }
      }
    );
    const errorListener = TrackPlayer.addEventListener(
      Event.PlaybackError,
      async (error) => {
        try {
          const activeTrack = await TrackPlayer.getActiveTrack();
          if (!activeTrack?.isAdhanPreview) return;
          console.warn("Adhan preview playback failed:", {
            ...error,
            trackId: activeTrack.id,
            url: activeTrack.url,
          });
          await restorePreviewAudio();
          Alert.alert(
            languages ? "تعذر تشغيل المعاينة" : "Could not play preview",
            languages ? "تحقق من اتصالك وحاول مرة أخرى." : "Check your connection and try again."
          );
        } catch (listenerError) {
          console.error("Could not handle Adhan preview playback failure:", listenerError);
        }
      }
    );
    return () => {
      endedListener.remove();
      errorListener.remove();
    };
  }, [languages, restorePreviewAudio]);

  useEffect(() => {
    if (!isFocused) void restorePreviewAudio();
  }, [isFocused, restorePreviewAudio]);

  const selectRecording = async (recordingId) => {
    if (!isPreferenceLoaded || isSavingSelection || selectedAdhanId === recordingId) return;
    setIsSavingSelection(true);
    try {
      await AsyncStorage.setItem("preferredAdhanRecordingId", recordingId);
      setSelectedAdhanId(recordingId);
      try {
        const savedLocation = await AsyncStorage.getItem("currentLocation");
        const location = currentLocation ?? (savedLocation ? JSON.parse(savedLocation) : null);
        if (location) await refreshPrayerNotifications(location, checked);
      } catch (error) {
        console.error("Could not update prayer notifications for the selected Adhan:", error);
        Alert.alert(
          languages ? "تم حفظ الاختيار" : "Selection saved",
          languages
            ? "تعذر تحديث إشعارات الصلاة. تحقق من الموقع والإشعارات."
            : "Could not update prayer alerts. Check your location and notification settings."
        );
      }
    } catch (error) {
      console.error("Could not save Adhan selection:", error);
      Alert.alert(
        languages ? "تعذر حفظ الاختيار" : "Could not save selection",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    } finally {
      setIsSavingSelection(false);
    }
  };

  const previewRecording = async (recording) => {
    if (loadingAdhanId) return;
    if (previewingAdhanId === recording.id) {
      await restorePreviewAudio();
      return;
    }

    setLoadingAdhanId(recording.id);
    try {
      if (!previewSessionRef.current) {
        const [queue, trackIndex, progress, playbackState, repeatMode] = await Promise.all([
          TrackPlayer.getQueue(),
          TrackPlayer.getActiveTrackIndex(),
          TrackPlayer.getProgress(),
          TrackPlayer.getPlaybackState(),
          TrackPlayer.getRepeatMode(),
        ]);
        previewSessionRef.current = {
          queue,
          trackIndex,
          position: progress.position,
          wasPlaying: playbackState.state === State.Playing,
          repeatMode,
        };
      }

      await TrackPlayer.reset();
      await TrackPlayer.setRepeatMode(RepeatMode.Off);
      await TrackPlayer.add({
        id: `adhan-preview-${recording.id}`,
        url: recording.url,
        title: recording.name,
        artist: "PrayTimes · Sunni Adhan",
        isAdhanPreview: true,
      });
      await TrackPlayer.play();
      setPreviewingAdhanId(recording.id);
    } catch (error) {
      console.error("Could not play Adhan preview:", {
        error,
        recordingId: recording.id,
        url: recording.url,
      });
      await restorePreviewAudio();
      Alert.alert(
        languages ? "تعذر تشغيل المعاينة" : "Could not play preview",
        languages ? "تحقق من اتصالك وحاول مرة أخرى." : "Check your connection and try again."
      );
    } finally {
      setLoadingAdhanId(null);
    }
  };

  const openAudioSource = () => {
    Linking.openURL("https://praytimes.org/docs/adhan").catch((error) => {
      console.error("Could not open the Adhan audio source:", error);
      Alert.alert(
        languages ? "تعذر فتح المصدر" : "Could not open source",
        languages ? "حاول مرة أخرى." : "Please try again."
      );
    });
  };

  const renderRecording = ({ item, index }) => {
    const selected = isPreferenceLoaded && item.id === selectedAdhanId;
    const previewing = previewingAdhanId === item.id;
    const loading = loadingAdhanId === item.id;
    return (
      <View
        className={`min-h-[66px] flex-row items-center ${
          index < SUNNI_ADHAN_RECORDINGS.length - 1
            ? "border-b border-[rgba(143,169,212,0.16)]"
            : ""
        }`}
      >
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: selected, disabled: !isPreferenceLoaded || isSavingSelection }}
          disabled={!isPreferenceLoaded || isSavingSelection}
          onPress={() => selectRecording(item.id)}
          className="min-h-[66px] flex-1 flex-row items-center"
        >
          <MaterialIcons
            name={selected ? "radio-button-checked" : "radio-button-unchecked"}
            size={22}
            color={selected ? Colors.blue : "#8298c3"}
          />
          <View className="ml-3 flex-1">
            <Text numberOfLines={1} className="text-sm font-medium text-primary">{item.name}</Text>
            {selected && (
              <Text className="mt-0.5 text-xs text-secondary">
                {languages ? "محدد للمعاينة والإشعارات" : "Selected for preview and notifications"}
              </Text>
            )}
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${previewing ? "Stop" : "Preview"} ${item.name}`}
          disabled={Boolean(loadingAdhanId)}
          onPress={() => previewRecording(item)}
          className="ml-2 h-10 min-w-10 items-center justify-center rounded-full bg-[rgba(255,255,255,0.08)] px-3"
        >
          <MaterialIcons
            name={loading ? "hourglass-top" : previewing ? "stop" : "play-arrow"}
            size={22}
            color={Colors.blue}
          />
        </Pressable>
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <StatusBar style="light" />
      <View className="flex-1 px-[18px]">
        <View className="mb-5 mt-2 flex-row items-center gap-3">
          <Goback inline />
          <View className="flex-1">
            <Text className="text-[22px] font-bold text-primary">
              {languages ? "صوت الأذان" : "Prayer sound"}
            </Text>
            <Text className="mt-0.5 text-xs font-semibold uppercase tracking-[1.5px] text-secondary">
              {languages ? "اختر تسجيلك المفضل" : "Choose your preferred recording"}
            </Text>
          </View>
        </View>
        <FlatList
          data={SUNNI_ADHAN_RECORDINGS}
          keyExtractor={(item) => item.id}
          renderItem={renderRecording}
          showsVerticalScrollIndicator={false}
         contentContainerStyle={{ paddingBottom: 160 }}
          ListFooterComponent={
            <View className="mt-5 gap-3">
             
              <Pressable accessibilityRole="link" onPress={openAudioSource} className="self-center py-2">
                <Text className="text-xs font-medium text-secondary">
                  {languages ? "التسجيلات مقدمة من PrayTimes.org" : "Recordings provided by PrayTimes.org"}
                </Text>
              </Pressable>
            </View>
          }
        />
      </View>
    </SafeAreaView>
  );
};

export default AdhanAudio;
