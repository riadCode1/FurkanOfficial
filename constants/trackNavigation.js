import TrackPlayer, { RepeatMode } from "react-native-track-player";
import { NewData } from "./NewData";
import { getDownloadedAudioUri } from "./offlineDownloads";
import { getReciterImage } from "./reciterArtwork";
import { resolveAudioUrl } from "./audioUrl";

const QURAN_API_URL = "https://api.quran.com/api/v4";
let chapterMetadata = null;
let chapterMetadataRequest = null;

const getChapterMetadata = async () => {
  if (chapterMetadata) return chapterMetadata;

  if (!chapterMetadataRequest) {
    chapterMetadataRequest = fetch(`${QURAN_API_URL}/chapters?language=en`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Could not load Surah names: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data?.chapters)) {
          throw new Error("The Surah name list is unavailable.");
        }
        chapterMetadata = data.chapters;
        return chapterMetadata;
      })
      .catch((error) => {
        chapterMetadataRequest = null;
        throw error;
      });
  }

  return chapterMetadataRequest;
};

export const navigateToSurah = async (chapterNumber, fallbackTrack = {}) => {
  fallbackTrack = fallbackTrack || {};
  const currentTrack = await TrackPlayer.getActiveTrack();
  const idParts = String(currentTrack?.id || "").match(/^(\d+)-(\d+)$/);
  const reciterId = Number(
    currentTrack?.reciterId ?? fallbackTrack.reciterId ?? idParts?.[1] ?? currentTrack?.id
  );
  const currentChapter = Number(
    currentTrack?.chapterNumber ?? fallbackTrack.chapterNumber ?? idParts?.[2]
  );

  if (!reciterId || !currentChapter) {
    throw new Error("The active track is missing reciter or chapter information.");
  }

  if (chapterNumber < 1 || chapterNumber > 114) return;

  let audioUrl = await getDownloadedAudioUri(reciterId, chapterNumber);
  const customReciter = NewData.recitations.find(
    (reciter) => reciter.id === reciterId && reciter.audio_files
  );
  audioUrl ||= customReciter?.audio_files.find(
    (audioFile) => audioFile.chapter_id === chapterNumber
  )?.audio_url;

  if (!audioUrl && !customReciter) {
    const response = await fetch(
      `${QURAN_API_URL}/chapter_recitations/${reciterId}/${chapterNumber}`
    );
    if (!response.ok) {
      throw new Error(`Could not load Surah ${chapterNumber}: ${response.status}`);
    }

    const data = await response.json();
    audioUrl = data?.audio_file?.audio_url;
  }
  audioUrl = resolveAudioUrl(audioUrl);
  if (!audioUrl) throw new Error(`No audio is available for Surah ${chapterNumber}.`);

  const chapterTitles = currentTrack?.chapterTitles || fallbackTrack.chapterTitles;
  let chapter = chapterTitles?.[chapterNumber - 1];
  if (!chapter) {
    try {
      const chapters = await getChapterMetadata();
      chapter = chapters.find((item) => Number(item.id) === Number(chapterNumber));
    } catch (error) {
      console.warn("Could not resolve the Surah name:", error);
    }
  }
  const titleEnglish = chapter?.titleEnglish
    || chapter?.name_simple
    || chapter?.translated_name?.name
    || chapter?.title
    || `Surah ${chapterNumber}`;
  const titleArabic = chapter?.titleArabic || chapter?.name_arabic;
  const nextTrack = {
    id: `${reciterId}-${chapterNumber}`,
    url: audioUrl,
    title: fallbackTrack.languages ? titleArabic || titleEnglish : titleEnglish,
    artist: currentTrack?.artist || fallbackTrack.artist,
    artistAR: currentTrack?.artistAR || fallbackTrack.artistAR,
    artwork: currentTrack?.artwork || fallbackTrack.artwork || getReciterImage(reciterId),
    reciterId,
    chapterNumber,
    titleEnglish,
    titleArabic,
    chapterTitles,
  };

  await TrackPlayer.reset();
  await TrackPlayer.add(nextTrack);
  await TrackPlayer.setRepeatMode(
    fallbackTrack.repeatTrack ? RepeatMode.Track : RepeatMode.Off
  );
  await TrackPlayer.play();
};

export const navigateToAdjacentSurah = async (direction, fallbackTrack = {}) => {
  fallbackTrack = fallbackTrack || {};
  const currentTrack = await TrackPlayer.getActiveTrack();
  const currentChapter = Number(
    currentTrack?.chapterNumber ?? fallbackTrack.chapterNumber
  );
  if (!currentChapter) {
    throw new Error("The active track is missing chapter information.");
  }

  await navigateToSurah(currentChapter + direction, fallbackTrack);
};
