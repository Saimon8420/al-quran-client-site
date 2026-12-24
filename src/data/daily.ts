// Short, well-known ayahs for the ayah of the day.
export const DAILY: [number, number][] = [[94, 5], [2, 286], [13, 28], [65, 3], [39, 53], [2, 152], [3, 139], [20, 114], [2, 186], [29, 69], [93, 5], [8, 46], [17, 82], [49, 13], [55, 13], [2, 45], [16, 97], [3, 8], [40, 60], [73, 8]]

// Hadiths about the Quran, only from collections and numbers that are easy to look up.
export const HADITHS: [text: string, source: string][] = [
  ['The best of you are those who learn the Quran and teach it.', 'Sahih al-Bukhari 5027'],
  ['Recite the Quran, for it will come as an intercessor for its companions on the Day of Resurrection.', 'Sahih Muslim 804'],
  ['Do not make your houses like graves. Shaytan flees from the house in which Surah Al-Baqarah is recited.', 'Sahih Muslim 780'],
  ['Recite the two bright ones, Al-Baqarah and Aal Imran, for they will come as two clouds or shades, pleading for those who recited them.', 'Sahih Muslim 804'],
  ['The one who is skilled in reciting the Quran will be with the noble, righteous scribes.', 'Sahih Muslim 798'],
  ['The one who recites the Quran and stumbles over it, finding it hard, will have a double reward.', 'Sahih Muslim 798'],
  ['The believer who recites the Quran is like a citron: its fragrance is pleasant and its taste is good.', 'Sahih al-Bukhari 5427'],
  ['Whoever recites a letter from the Book of Allah will have a good deed, and a good deed is multiplied by ten.', 'Jami at-Tirmidhi 2910'],
]

export const LINKS: [name: string, to: string, ar?: string][] = [
  ['Al-Fatihah', '/surah/1'], ['Al-Baqarah', '/surah/2'], ['Ayat al-Kursi', '/surah/2#255', '٢٥٥'], ['Baqarah end', '/surah/2#285', '٢٨٥'],
  ['Al-Kahf', '/surah/18'], ['As-Sajdah', '/surah/32'], ['Ya-Sin', '/surah/36'], ['Ar-Rahman', '/surah/55'],
  ['Al-Waqiah', '/surah/56'], ['Al-Mulk', '/surah/67'], ['Ad-Duha', '/surah/93'], ['Ash-Sharh', '/surah/94'],
  ['Al-Qadr', '/surah/97'], ['Al-Ikhlas', '/surah/112'], ['Al-Falaq', '/surah/113'], ['An-Nas', '/surah/114'],
]
