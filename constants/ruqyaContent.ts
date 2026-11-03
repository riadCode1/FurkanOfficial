export type RuqyaPassage = {
  id: string;
  englishText: string;
  title: string;
  titleArabic: string;
  reference: string;
  repeatText: string;
  repeatTextArabic: string;
  text: string;
  verseKeys?: string[];
};

export type RuqyaAudio = {
  id: number;
  reciter: string;
  reciterArabic: string;
  url: string;
};

export const ruqyaPassages: RuqyaPassage[] = [
  {
    id: "al-fatihah",
    englishText: "In the name of Allah, the Most Compassionate, the Most Merciful. All praise is for Allah, Lord of all worlds; the Most Compassionate, the Most Merciful; Master of the Day of Judgment. You alone we worship and You alone we ask for help. Guide us along the Straight Path: the Path of those You have blessed, not those who earned Your anger or went astray.",
    title: "Al-Fatihah",
    titleArabic: "سورة الفاتحة",
    reference: "Al-Fatihah · 1:1–7",
    repeatText: "Repeat 7 times",
    repeatTextArabic: "تُقرأ سبع مرات",
    text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ",
    verseKeys: ["1:1", "1:2", "1:3", "1:4", "1:5", "1:6", "1:7"],
  },
  {
    id: "ayat-al-kursi",
    englishText: "Allah—there is no god worthy of worship except Him, the Ever-Living, All-Sustaining. Neither drowsiness nor sleep overtakes Him. To Him belongs whatever is in the heavens and whatever is on the earth. Who could intercede with Him without His permission? He knows what is before them and what is behind them, but they cannot grasp any of His knowledge except what He wills. His Seat encompasses the heavens and the earth, and preserving them does not tire Him. For He is the Most High, the Greatest.",
    title: "Ayat Al-Kursi",
    titleArabic: "آية الكرسي",
    reference: "Al-Baqarah · 2:255",
    repeatText: "Read once before sleep",
    repeatTextArabic: "تُقرأ مرة قبل النوم",
    text: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
    verseKeys: ["2:255"],
  },
   {
    id: "The last two verses of Surah Al-Baqarah",
    englishText: "The Messenger believes in what has been revealed to him from his Lord, and so do the believers. They all believe in Allah, His angels, His books, and His messengers. They say, ‘We hear and obey. Grant us Your forgiveness, our Lord. To You we will all return.’ Allah does not require of any soul more than what it can afford. All gain is credited to their favor, and all loss is charged to their account. They pray, ‘Our Lord, do not hold us accountable if we forget or make a mistake. Our Lord, do not place a burden on us like the one You placed on those before us. Our Lord, do not burden us with what we cannot bear. Pardon us, forgive us, and have mercy on us. You are our Protector, so grant us victory over the disbelieving people.’",
    title: "The last two verses of Surah Al-Baqarah",
    titleArabic: " آخر آيتين من سورة البقرة",
    reference: "Al-Baqarah · 2:285–286",
    repeatText: "Read 1 time",
    repeatTextArabic: "تُقرأ مرة  ",
    text:" آمَنَ الرَّسُولُ بِمَا أُنْزِلَ إِلَيْهِ مِنْ رَبِّهِ وَالمُؤْمِنُونَ، كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ، لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِنْ رُسُلِهِ، وَقَالُوا سَمِعْنَا وَأَطَعْنَا، غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ المَصِيرُ . لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا، لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ، رَبَّنَا لَا تُؤَاخِذْنَا إِنْ نَسِينَا أَوْ أَخْطَأْنَا， رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِنْ قَبْلِنَا， رَبَّنَا وَلَا تُحَمِّلْnَا مَا لَا طَاقَةَ لَنَا بِهِ， وَاعْفُ عَنَّا， وَاغْفِرْ لَنَا， وَارْحَمْnَا， أَنْتَ مَوْلَانَا فَانْصُرْnَا عَلَى القּوֹمِ الكּافِرِينָ",
    verseKeys: ["2:285", "2:286"],
  },

  
  {
    id: "al-tawba",
    englishText: "Fight them; Allah will punish them at your hands, disgrace them, grant you victory over them, and heal the hearts of the believing people.",
    title: "Al-tawba",
    titleArabic: "سورة التوبة",
    reference: "At-Tawbah · 9:14",
    repeatText: "Read 1 time ",
    repeatTextArabic: "تُقرأ  مرة  ",
    text: "قَاتِلُوهُمْ يُعَذِّبْهُمُ اللَّهُ بِأَيْدِيكُمْ وَيُخْزِهِمْ وَيَنْصُرْكُمْ عَلَيْهِمْ وَيَشْفِ صُدُورَ قَوْمٍ مُؤْمِنِينَ۝",
    verseKeys: ["9:14"],
  },

  {
    id: "al-yunus",
    englishText: "O humanity! Indeed, there has come to you a warning from your Lord, a healing for what is in the hearts, and guidance and mercy for the believers.",
    title: "Al-Yunus",
    titleArabic: "سورة يونس",
    reference: "Yunus · 10:57",
    repeatText: "Read 1 time ",
    repeatTextArabic: "تُقرأ  مرة  ",
    text: "يَا أَيُّهَا النَّاسُ قَدْ جَاءَتْكُمْ مَوْعِظَةٌ مِنْ رَبِّكُمْ وَشِفَاءٌ لِمَا فِي الصُّدُورِ وَهُدًى وَرَحْمَةٌ لِلْمُؤْمِنِينَ۝",
    verseKeys: ["10:57"],
  },

   {
    id: "al-nahl",
    englishText: "Then eat from every kind of fruit and follow the ways your Lord has made easy for you. From their bellies comes a drink of varying colors, in which there is healing for people. Surely in this is a sign for those who reflect.",
    title: "Al-Nahl",
    titleArabic: "سورة النحل",
    reference: "An-Nahl · 16:69",
    repeatText: "Read 1 time ",
    repeatTextArabic: "تُقرأ  مرة  ",
    text: "ثُمَّ كُلِي مِنْ كُلِّ الثَّمَرَاتِ فَاسْلُكِي سُبُلَ رَبِّكِ ذُلُلًا، يَخْرُجُ مِنْ بُطُونِهَا شَرَابٌ مُخْتَلِفٌ أَلْوَانُهُ، فِيهِ شِفَاءٌ لِلنَّاسِ، إِنَّ فِي ذَلِكَ لَآيَةً لِقَوْمٍ يَتَفَكَّرُونَ ۝",
    verseKeys: ["16:69"],
  },

   {
    id: "al-Israa",
    englishText: "We send down the Quran as a healing and mercy for the believers, but it only increases the wrongdoers in loss.",
    title: "Al- Israa",
    titleArabic: "سورة الإسراء",
    reference: "Al-Isra · 17:82",
    repeatText: "Read 1 time ",
    repeatTextArabic: "تُقرأ  مرة  ",
    text: "وَنُنَزِّلُ مِنَ القُرآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ لِلمُؤْمِنِينَ، وَلَا يَزِيدُ الظَّالِمِينَ إِلَّا خَسَارًا ۝",
    verseKeys: ["17:82"],
  },

   {
    id: "al-a'raf",
    englishText: "We inspired Moses: ‘Throw your staff!’ Then it swallowed up everything they had fabricated. So the truth was proven, and what they had been doing was proven false. They were defeated there and returned humbled. And the magicians fell down in prostration. They said, ‘We believe in the Lord of all worlds, the Lord of Moses and Aaron.’",
    title: "Al-A'raf",
    titleArabic: "سورة الأعراف",
    reference: "Al-A'raf · 7:117–122",
    repeatText: "Read 1 time ",
    repeatTextArabic: "تُقرأ  مرة  ",
    text: "وَأَوْحَيْنَا إِلَى مُوسَى أَنْ أَلْقِ عَصَاكَ، فَإِذَا هِيَ تَلْقَفُ مَا يَأْفِكُونَ . فَوَقَعَ الحَقُّ وَبَطَلَ مَا كَانُوا يَعْمَلُونَ . فَغُلِبُوا هُنَالِكَ وَانْقَلَبُوا صَاغِرِينَ . وَأُلْقِيَ السَّحَرَةُ سَاجِدِينَ . قَالُوا آمَنَّا بِرَبِّ العَالَمِينَ . رَبِّ مُوسَى وَهَارُونَ ۝",
    verseKeys: ["7:117", "7:118", "7:119", "7:120", "7:121", "7:122"],
  },
  
  {
    id: "al-ikhlas",
    englishText: "Say, ‘He is Allah, the One; Allah, the Eternal Refuge. He neither begets nor is born, and there is none comparable to Him.’",
    title: "Al-Ikhlas",
    titleArabic: "سورة الإخلاص",
    reference: "Al-Ikhlas · 112:1–4",
    repeatText: "Read 3 times   ",
    repeatTextArabic: "تُقرأ ثلاث مرات صباحًا ومساءً",
    text: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ",
    verseKeys: ["112:1", "112:2", "112:3", "112:4"],
  },
  {
    id: "al-falaq",
    englishText: "Say, ‘I seek refuge in the Lord of the daybreak, from the evil of what He has created, from the evil of the night when it grows dark, from the evil of those who blow on knots, and from the evil of an envier when they envy.’",
    title: "Al-Falaq",
    titleArabic: "سورة الفلق",
    reference: "Al-Falaq · 113:1–5",
    repeatText: "Read 3 times   ",
    repeatTextArabic: "تُقرأ ثلاث مرات صباحًا ومساءً",
    text: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ ۝ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ",
    verseKeys: ["113:1", "113:2", "113:3", "113:4", "113:5"],
  },
  {
    id: "an-nas",
    englishText: "Say, ‘I seek refuge in the Lord of humanity, the King of humanity, the God of humanity, from the evil of the sneaking whisperer, who whispers into the hearts of humanity, from among jinn and humanity.’",
    title: "An-Nas",
    titleArabic: "سورة الناس",
    reference: "An-Nas · 114:1–6",
    repeatText: "Read 3 times   ",
    repeatTextArabic: "تُقرأ ثلاث مرات صباحًا ومساءً",
    text: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ",
    verseKeys: ["114:1", "114:2", "114:3", "114:4", "114:5", "114:6"],
  },

  {
    id: "Lord of mankind ",
    englishText: "O Allah, Lord of humanity, remove the affliction and heal; You are the Healer. There is no healing except Your healing, a healing that leaves no illness behind.",
    title: "Lord of mankind",
    titleArabic: " اللهم رب الناس أذهب البأس",
    reference: "",
    repeatText: "Read 3 times   ",
    repeatTextArabic: "تُقرأ ثلاث مرات  ",
    text: "اللَّهُمَّ رَبَّ النَّاسِ، أَذْهِبِ البَأْسَ، اشْفِ أَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا",
  },

  {
    id: "In the name of God ",
    englishText: "In the name of Allah, I perform ruqya for you, from everything that harms you, from the evil of every soul or envious eye. May Allah heal you. In the name of Allah, I perform ruqya for you.",
    title: "In the name of God ",
    titleArabic: "     بسم الله أرقيك",
    reference: "",
    repeatText: "Read 3 times   ",
    repeatTextArabic: "تُقرأ ثلاث مرات  ",
    text:"بِسْمِ اللَّهِ أَرْقِيكَ، مِنْ كُلِّ شَيْءٍ يُؤْذِيكَ، مِنْ شَرِّ كُلِّ نَفْسٍ أَوْ عَيْنِ حَاسِدٍ، اللَّهُ يَشْفِيكَ، بِسْمِ اللَّهِ أَرْقِيكَ",
  },
  {
    id: "bismilah ",
    englishText: "In the name of Allah.",
    title: "Bismilah ",
    titleArabic: "بسم الله ",
    reference: "",
    repeatText: "Read 3 times   ",
    repeatTextArabic: "تُقرأ ثلاث مرات  ",
    text:"بِسْمِ اللَّهِ",
  },

   {
    id: " I seek refuge ",
    englishText: "I seek refuge in Allah and in His power from the evil of what I feel and fear.",
    title: " I seek refuge ",
    titleArabic: " أَعُوذُ بِاللَّهِ ",
    reference: "",
    repeatText: "Read 7 times   ",
    repeatTextArabic: "تُقرأ ثلاث مرات  ",
    text:" أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ",
  },
  {
    id: "I seek refuge in the perfect words  ",
    englishText: "I seek refuge in the perfect words of Allah from every devil and harmful creature, and from every envious eye.",
    title: "I seek refuge in the perfect words ",
    titleArabic: "  أعوذ بكلمات الله التامة ",
    reference: "",
    repeatText: "Read 7 times   ",
    repeatTextArabic: "تُقرأ ثلاث مرات  ",
    text:"أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّةِ، مِنْ كُلِّ شَيْطَانٍ وَهَامَّةٍ، وَمِنْ كُلِّ عَيْنٍ لَامَّةٍ",
  },

];

export const ruqyaAudios: RuqyaAudio[] = [
  { id: 11, reciter: "Idris Abkar", reciterArabic: "إدريس أبكر", url: "https://quran.tv/mp3/roqya/files/011.mp3" },
  { id: 10, reciter: "Maher Al-Muaiqly", reciterArabic: "ماهر المعيقلي", url: "https://quran.tv/mp3/roqya/files/010.mp3" },
  { id: 9, reciter: "Faris Abbad", reciterArabic: "فارس عباد", url: "https://quran.tv/mp3/roqya/files/009.mp3" },
  { id: 8, reciter: "Nasser Al-Qatami", reciterArabic: "ناصر القطامي", url: "https://quran.tv/mp3/roqya/files/008.mp3" },
  { id: 7, reciter: "Yasser Salamah", reciterArabic: "ياسر سلامة", url: "https://quran.tv/mp3/roqya/files/007.mp3" },
  { id: 6, reciter: "Mishary Alafasy", reciterArabic: "مشاري العفاسي", url: "https://quran.tv/mp3/roqya/files/006.mp3" },
  { id: 5, reciter: "Saad Al-Ghamdi", reciterArabic: "سعد الغامدي", url: "https://quran.tv/mp3/roqya/files/005.mp3" },
  { id: 4, reciter: "Khaled Al-Qahtani", reciterArabic: "خالد القحطاني", url: "https://quran.tv/mp3/roqya/files/004.mp3" },
  { id: 3, reciter: "Ahmed Al-Ajmi", reciterArabic: "أحمد العجمي", url: "https://quran.tv/mp3/roqya/files/003.mp3" },
  { id: 2, reciter: "Yasser Al-Dosari", reciterArabic: "ياسر الدوسري", url: "https://quran.tv/mp3/roqya/files/002.mp3" },
  { id: 1, reciter: "Fahad Al-Qarni", reciterArabic: "فهد القرني  ", url: "https://archive.org/download/ruqyah_taateel/%D8%B1%D9%82%D9%8A%D8%A9%20%D8%A7%D9%84%D8%AA%D8%B9%D8%B7%D9%8A%D9%84%20%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20%D9%81%D9%87%D8%AF%20%D8%A7%D9%84%D9%82%D8%B1%D9%86%D9%8A%20%28%20%D8%A8%D8%B5%D9%88%D8%AA%20%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20%D9%81%D9%87%D8%AF%20%D8%A7%D9%84%D9%82%D8%B1%D9%86%D9%8A%20%29%20ruqyah.mp3" },
];
