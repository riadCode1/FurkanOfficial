# Notification audio

The `adhan-notifications/` directory contains two notification sound sets for the Adhan recordings listed in `constants/adhanRecordings.js`:

- The 29-second mono WAV clips are used on iOS, where custom notification sounds must stay under 30 seconds.
- The `adhan_full_*.mp3` files are used for Android notification channels. `plugins/withAndroidAdhanSounds.js` copies them into Android's `res/raw` resources during prebuild. They are bundled so notifications work without a network connection.

The clips and full Android tracks are derived from the recordings on [PrayTimes.org](https://praytimes.org/docs/adhan).
