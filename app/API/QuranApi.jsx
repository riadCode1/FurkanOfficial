// apiService.js


import axios from 'axios';



const URL = 'https://api.quran.com/api/v4'; 
const URL2 = 'https://listen.ourquraan.com/'; 
const URLADN= "https://api.aladhan.com/v1/timings/"
const ReciterEndpoint = `${URL}/resources/recitations` 
const chaptersEndpoint = `${URL}/chapters` ;
const SearchEndpoint = `${URL}/search`


export const AudioReciterEndpoint = id => id ? `${URL}/chapter_recitations/${id}` : null;
export const ChapterRecitersEndpoint = `${URL}/resources/chapter_reciters`;
export const ChapterIDEndpoint = id => id ? `${URL}/chapters/${id}` : null;
export const ChapterInfoEndpoint = id => id ? `${URL}/chapters/${id}/info` : null;
export const ChapterReciterEndpoint = (id1, id2) =>  id1 && id2 ? `${URL}/chapter_recitations/${id1}/${id2}` : null;
export const AdanTimes = (id1,id2,id3) => id1 && id2 && id3 `${AdanTimes}/${id1}?latitude=${id2}&longitude=${id3}&method=2`
 

const apicalls = async (endpoint, params) => {

 

  const options = {
      method: 'GET',
      url: endpoint,
      params: { language: "ar", ...params }

  }

  try {
      const response = await axios.request(options);
      return response.data;
  } catch (error) {
      console.log('error', error)
      return {}
  }
}




export const fetchSuwar = () => {
  return apicalls(ReciterEndpoint)
}


export const fetchChater = (language = "ar") => {
  return apicalls(chaptersEndpoint, { language })
}

export const fetchVersesByChapter = (chapterId, params = {}) => {
  if (!chapterId) return Promise.resolve({});
  return apicalls(`${URL}/verses/by_chapter/${chapterId}`, {
    fields: "text_uthmani",
    ...params,
  });
}

export const fetchSearch = params => {
  return apicalls(SearchEndpoint,params)
}

export const fetchAudio = (id) => {
  return apicalls(AudioReciterEndpoint(id))
}

export const fetchChapterReciters = () => {
  return apicalls(ChapterRecitersEndpoint)
}

export const fetchChapterID = (id, language = "en") => {
  return apicalls(ChapterIDEndpoint(id), { language })
}


export const fetchChapterInfo = (id, language = "ar") => {
  return apicalls(ChapterInfoEndpoint(id), { language })
}

export const fetchQuranpediaSurahInfo = async (id) => {
  if (!id) return null;
  try {
    const response = await axios.get(`https://api.quranpedia.net/v1/surah/information/${id}`);
    return response.data;
  } catch (error) {
    console.log("Could not load Quranpedia Surah information", error);
    return null;
  }
}

export const fetchChapterReciter = (id1,id2) => {
  return apicalls(ChapterReciterEndpoint(id1,id2))
}


export const fetchAdanTime = (id1,id2,id3) => {
  return apicalls(AdanTimes(id1,id2,id3))
}




