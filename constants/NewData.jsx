const islamSobhiAudioFiles = Array.from({ length: 114 }, (_, index) => {
  const chapterId = index + 1;
  const paddedChapterId = String(chapterId).padStart(3, "0");

  return {
    chapter_id: chapterId,
    audio_url: `https://cdn.mp3quran.net/audio/islam-sobhi/r1/${paddedChapterId}.mp3`,
  };
});

const ahmadAlNufaisAudioFiles = Array.from({ length: 114 }, (_, index) => {
  const chapterId = index + 1;
  const paddedChapterId = String(chapterId).padStart(3, "0");

  return {
    chapter_id: chapterId,
    audio_url: `https://cdn.mp3quran.net/audio/ahmad-nufais/r1/${paddedChapterId}.mp3`,
  };
});

export const NewData = {
  "recitations": [
    {
      id: 1001,
      reciter_name: "Islem Subhi",
      style: "Murattal",
      translated_name: {
        name: "سلام صبحي",
        language_name: "arabic",
      },
      image: "https://storage.googleapis.com/way2quran_storage/imgs/islam-sobhi.jpg",
      audio_files: islamSobhiAudioFiles,
    },
    {
      id: 1002,
      reciter_name: "Ahmad Al Nufais",
      style: "Murattal",
      translated_name: {
        name: "أحمد النفيس",
        language_name: "arabic",
      },
      image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQGsew4Rxz2__TBttWCU8vysOA5kRyAox29JQY34I6BbInh8TEor_N4BVA&s=10",
      audio_files: ahmadAlNufaisAudioFiles,
    },
    {
      id: 10,
      reciter_name: "saud ash-shuraym",
      style: "Murattal",
      translated_name: {
        name: "سعود الشريم",
        language_name: "arabic",
      },
    },
    {
        id: 11,
        reciter_name: "abdul_muhsin alqasim",
        style: "Murattal",
        translated_name: {
          name: "عبد المحسن القاسم",
          language_name: "arabic",
        },
      },
      {
        id: 12,
        reciter_name: "khalil al_husary",
        style: "Murattal",
        translated_name: {
          name: "خليل الحصري",
          language_name: "arabic",
        },
      },
      {
        id: 13,
        reciter_name: "Saad al-Ghamdi",
        style: "Murattal",
        translated_name: {
          name: "سعد الغامدي",
          language_name: "arabic",
        },
      },
      {
        id: 14,
        reciter_name: "Sheikh Fares Abad",
        style: "Murattal",
        translated_name: {
          name: "الشيخ فارس عباد",
          language_name: "arabic",
        },
      },
      {
        id: 15,
        reciter_name: "Abdul Bari Al Thubaity",
        style: "Murattal",
        translated_name: {
          name: "عبد الباري الثبيتي",
          language_name: "arabic",
        },
      },
      {
        id: 17,
        reciter_name: "Sahl yaseen",
        style: "Murattal",
        translated_name: {
          name: "سهل ياسين",
          language_name: "arabic",
        },
      },
      {
        id: 18,
        reciter_name: "Salaah bukhaatir",
        style: "Murattal",
        translated_name: {
          name: "صلاح بو خاطر",
          language_name: "arabic",
        },
      },
      {
        id: 19,
        reciter_name: "Ahmed al-3ajamy",
        style: "Murattal",
        translated_name: {
          name: "أحمد بن علي العجمي",
          language_name: "arabic",
        },
      },
      {
        id: 74,
        reciter_name: "Shawqy Hamed",
        style: "Murattal",
        translated_name: {
          name: "شوقي حامد",
          language_name: "arabic",
        },
      },

      {
        id: 21,
        reciter_name: "Abdulaziz al-ahmad",
        style: "Murattal",
        translated_name: {
          name: "عبد العزيز الأحمد ",
          language_name: "arabic",
        },
      },

      {
        id: 22,
        reciter_name: "Muhammad ayub",
        style: "Murattal",
        translated_name: {
          name: "محمد أيوب",
          language_name: "arabic",
        },
      },

      
      {
        id: 23,
        reciter_name: "Tawfik As Sayegh",
        style: "Murattal",
        translated_name: {
          name: "توفيق الصايغ",
          language_name: "arabic",
        },
      },

      {
        id: 26,
        reciter_name: " Muhammad Al Mohaisany ",
        style: "Murattal",
        translated_name: {
          name: " محمد المحيسني",
          language_name: "arabic",
        },
      },



      {
        id: 40,
        reciter_name: "Abdul wadood haneef",
        style: "Murattal",
        translated_name: {
          name: " عبد الودود حنيف",
          language_name: "arabic",
        },
      },

      {
        id: 43,
        reciter_name: "Salah Al Budair",
        style: "Murattal",
        translated_name: {
          name: "صلاح البدير",
          language_name: "arabic",
        },
      },

      {
        id: 44,
        reciter_name: " Aziz Alili ",
        style: "Murattal",
        translated_name: {
          name: " عزيز عليلي",
          language_name: "arabic",
        },
      },

      
     

     

      {
        id: 53,
        reciter_name: "Muhammad Al-Luhaidan",
        style: "Murattal",
        translated_name: {
          name: "محمد اللحيدان",
          language_name: "arabic",
        },
      },
      {
        id: 60,
        reciter_name: "Abdul Rashid Ali Sufi",
        style: "Murattal",
        translated_name: {
          name: " عبد الرشيد علي صوفي",
          language_name: "arabic",
        },
      },
      {
        id: 64,
        reciter_name: "Hamad Sinan",
        style: "Murattal",
        translated_name: {
          name: "حمد سنان",
          language_name: "arabic",
        },
      },
      {
        id: 68,
        reciter_name: "Abtan Al Dulaimi",
        style: "Murattal",
        translated_name: {
          name: "عبطان الدليمي",
          language_name: "arabic",
        },
      },
      {
        id: 69,
        reciter_name: "Ali Djabir",
        style: "Murattal",
        translated_name: {
          name: " جابر علي",
          language_name: "arabic"
        },
      },

      {
        id: 71,
        reciter_name: "Mustafa Raad Al Azzawi",
        style: "Murattal",
        translated_name: {
          name: "مصطفى رعد العزاوي",
          language_name: "arabic",
        },
      },

      {
        id: 72,
        reciter_name: "Abdullah Al Khayat",
        style: "Murattal",
        translated_name: {
          name: "عبد الله الخياط",
          language_name: "arabic",
        },
      },
      {
        id: 79,
        reciter_name: "Mohamed Hassan",
        style: "Murattal",
        translated_name: {
          name: "محمد حسان",
          language_name: "arabic",
        },
      },

      {
        id: 80,
        reciter_name: "Salah Al Hashem",
        style: "Murattal",
        translated_name: {
          name: "صلاح الهاشم ",
          language_name: "arabic",
        },
      },
      {
        id: 65,
        reciter_name: "Mahir Al Muaiqly",
        style: "Murattal",
        translated_name: {
          name: "ماهر المعيقلي",
          language_name: "arabic",
        },
      },

      {
        id: 70,
        reciter_name: "Muhammad Abdulkareem",
        style: "Murattal",
        translated_name: {
          name: "محمد عبد الكريم ",
          language_name: "arabic",
        },
      },

      {
        id: 85,
        reciter_name: "Hatem Farid ",
        style: "Murattal",
        translated_name: {
          name: "حاتم فريد",
          language_name: "arabic",
        },
      },
      {
        id: 97,
        reciter_name: "Yasser Dossari",
        style: "Murattal",
        translated_name: {
          name: "ياسر الدوسري",
          language_name: "arabic",
        },
      },

      {
        id: 104,
        reciter_name: "Nasser Al Qatami",
        style: "Murattal",
        translated_name: {
          name: "ناصر القطامي",
          language_name: "arabic",
        },
      },

      {
        id: 114,
        reciter_name: "Ali Al houdaifi",
        style: "Murattal",
        translated_name: {
          name: "علي الحذيفي ",
          language_name: "arabic",
        },
      },
      //

      {
        id: 129,
        reciter_name: "Ali albana",
        style: "Murattal",
        translated_name: {
          name: " محمود علي البانِي",
          language_name: "arabic",
        },
      },
      {
           id: 160,
           reciter_name: "bender belila",
           style: "Murattal",
           translated_name: {
             name: "بندر بليلة",
             language_name: "arabic",
           },
         },

         
         {
          id: 163,
          reciter_name: "Abdullah Basfar",
          style: "Murattal",
          translated_name: {
            name: " عبد الله بصفر",
            language_name: "arabic",
          },
        },

        {
          id: 170,
          reciter_name: "Khaled Al Jalil",
          style: "Murattal",
          translated_name: {
            name: "خالد الجليل",
            language_name: "arabic",
          },
        },

         
     
  ],
};

export const newData2={
  "recitations": [
    {
      id: 1,
      reciter_name: "Islam subhy",
      urlName:"mishary_rashid_alafasy",
      style: "Murattal",
      translated_name: {
        name: "مشاري راشد العفاسي",
        language_name: "arabic",
      },

      "audio_files": [
        {
          chapter_id: 1,
          chapterName:"Al-Fatiha",
          url: "https://listen.ourquraan.com/Islam_sobhy/013.mp3"
        },
        {
          chapter_id: 2,
          chapterName:"Al-Baqarah",

          url: "https://listen.ourquraan.com/mishary_rashid_alafasy/002.mp3"
        },
        {
          chapter_id: 3,
          url: "https://listen.ourquraan.com/mishary_rashid_alafasy/003.mp3"
        },
        {
          chapter_id: 4,
          url: "https://listen.ourquraan.com/mishary_rashid_alafasy/004.mp3"
        },
        {
          chapter_id: 5,
          url: "https://listen.ourquraan.com/mishary_rashid_alafasy/005.mp3"
        },
        {
          chapter_id: 6,
          url: "https://listen.ourquraan.com/mishary_rashid_alafasy/006.mp3" 
        }
      ]
    },

    {
      id: 2,
      reciter_name: "Islam subhy",
      urlName:"mishary_rashid_alafasy",
      style: "Murattal",
      translated_name: {
        name: "مشاري راشد العفاسي",
        language_name: "arabic",
      },

      "audio_files": [
        {
          "chapter_id": 1,
          "chapterName":"Al-Fatiha",
          "url": "https://listen.ourquraan.com/Islam_sobhy/013.mp3"
        },
        {
          "chapter_id": 2,
          "chapterName":"Al-Baqarah",

          "url": "https://listen.ourquraan.com/mishary_rashid_alafasy/002.mp3"
        },
        {
          "chapter_id": 3,
          "url": "https://listen.ourquraan.com/mishary_rashid_alafasy/003.mp3"
        },
        {
          "chapter_id": 4,
          "url": "https://listen.ourquraan.com/mishary_rashid_alafasy/004.mp3"
        },
        {
          "chapter_id": 5,
          "url": "https://listen.ourquraan.com/mishary_rashid_alafasy/005.mp3"
        },
        {
          "chapter_id": 6,
          "url": "https://listen.ourquraan.com/mishary_rashid_alafasy/006.mp3" 
        }
      ]
    },
  ],
}

