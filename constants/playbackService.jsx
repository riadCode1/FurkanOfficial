import TrackPlayer, { Event } from 'react-native-track-player'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { SLEEP_TIMER_STORAGE_KEY } from './sleepTimer'

let sleepTimerCheckStarted = false

export const playbackService = async () => {
	TrackPlayer.addEventListener(Event.RemotePlay, () => {
		TrackPlayer.play()
	})

	TrackPlayer.addEventListener(Event.RemotePause, () => {
		TrackPlayer.pause()
	})

	TrackPlayer.addEventListener(Event.RemoteStop, () => {
		TrackPlayer.stop()
	})

	if (!sleepTimerCheckStarted) {
		sleepTimerCheckStarted = true
		setInterval(async () => {
			try {
				const endAt = Number(await AsyncStorage.getItem(SLEEP_TIMER_STORAGE_KEY))
				if (!endAt || Date.now() < endAt) return

				await AsyncStorage.removeItem(SLEEP_TIMER_STORAGE_KEY)
				await TrackPlayer.pause()
			} catch (error) {
				console.warn('Could not check the sleep timer:', error)
			}
		}, 5000)
	}

	// TrackPlayer.addEventListener('playback-track-changed', async (data) => {
		
	// 	const track = await TrackPlayer.getTrack(data.nextTrack);
	// 	if (track) {
	// 	  await TrackPlayer.updateMetadataForTrack(track.id, {
	// 		title: "rack.title",
	// 		artist: track.artist,
	// 		artwork: track.artwork, // Add artwork for the notification
	// 	  });
	// 	}
	//   });
	
}
