// Same length and order as HADITHS: each ayah is shown with the hadith on its line, long ones with short ones.
// Short, well-known ayahs for the ayah of the day.
export const DAILY: [number, number][] = [[2, 186], [39, 53], [65, 3], [20, 114], [8, 46], [16, 97], [94, 5], [2, 153], [2, 45], [40, 60], [2, 152], [14, 7], [3, 8], [17, 82], [73, 8], [3, 139], [29, 69], [55, 13], [13, 28], [49, 13], [93, 5]]

// Hadiths about the Quran and its surahs, cut word for word from the published English translations in
// github.com/fawazahmed0/hadith-api (only quote marks tidied). Bukhari and Muslim, or graded sahih or hasan in Tirmidhi. Do not reword them.
export const HADITHS: [text: string, source: string, link: string][] = [
  ["The best among you (Muslims) are those who learn the Qur’an and teach it.", "Sahih al-Bukhari 5027", "bukhari:5027"],
  ["Recite the Qur’an, for on the Day of Resurrection it will come as an intercessor for those who recite It.", "Sahih Muslim 804", "muslim:804a"],
  ["If somebody recited the last two Verses of Surat Al-Baqara at night, that will be sufficient for him.", "Sahih al-Bukhari 5009", "bukhari:5009"],
  ["If anyone learns by heart the first ten verses of the Surah al-Kahf, he will be protected from the Dajjal.", "Sahih Muslim 809", "muslim:809a"],
  ["The example of a Believer who recites the Qur’an, is that of a citron which smells good and tastes good…", "Sahih al-Bukhari 5427", "bukhari:5427"],
  ["Do not make your houses as graveyards. Satan runs away from the house in which Surah Baqara is recited.", "Sahih Muslim 780", "muslim:780"],
  ["A man heard another man reciting (Surat-Al-Ikhlas) ‘Say He is Allah, (the) One.’ (112:1) repeatedly. The next morning he came to Allah’s Messenger (ﷺ) and informed him about it as if he thought that it was not enough to recite. On that Allah’s Messenger (ﷺ) said, ‘By Him in Whose Hand my life is, this Surah is equal to one-third of the Qur’an.’", "Sahih al-Bukhari 5013", "bukhari:5013"],
  ["[Whoever recites a letter] from Allah’s Book, then he receives the reward from it, and the reward of ten the like of it. I do not say that Alif Lam Mim is a letter, but Alif is a letter, Lam is a letter and Mim is a letter.", "Jami at-Tirmidhi 2910", "tirmidhi:2910"],
  ["Recite the two bright ones, al-Baqara and Surah Al ‘Imran, for on the Day of Resurrection they will come as two clouds or two shades, or two flocks of birds in ranks, pleading for those who recite them.", "Sahih Muslim 804", "muslim:804a"],
  ["One who is proficient in the Qur’an is associated with the noble, upright, recording angels; and he who falters in it, and finds it difficult for him, will have two rewards.", "Sahih Muslim 798", "muslim:798a"],
  ["Shall I not teach you the most superior Surah in the Qur’an? … (It is), ‘Praise be to Allah, the Lord of the worlds’ (i.e., Surat Al-Fatiha) which consists of seven repeatedly recited Verses and the Magnificent Qur’an which was given to me.", "Sahih al-Bukhari 5006", "bukhari:5006"],
  ["Indeed there is a Surah in the Qur’an of thirty Ayat, which intercedes for a man until he is forgiven. It is [Surah] Tabarak Alladhi Biyadihil-Mulk.", "Jami at-Tirmidhi 2891", "tirmidhi:2891"],
  ["Commit yourself to the Qur’an, for by Him in whose Hand is my soul, it is surely more prone to break away than a camel in its bind.", "Sahih al-Bukhari 5033", "bukhari:5033"],
  ["What wonderful verses have been sent down today, the like of which has never been seen! They are: ‘Say: I seek refuge with the Lord of the dawn,’ and ‘Say: I seek refuge with the Lord of men.’", "Sahih Muslim 814", "muslim:814a"],
  ["Not to wish to be the like except of two men. A man whom Allah has given the knowledge of the Book and he recites it during the hours of the night, and a man whom Allah has given wealth, and he spends it in charity during the night and the hours of the day.", "Sahih al-Bukhari 5025", "bukhari:5025"],
  ["Rejoice in two lights given to you which have not been given to any prophet before you: Fatihat al-Kitab and the concluding verses of Surah al-Baqara. You will never recite a letter from them for which you will not be given (a reward).", "Sahih Muslim 806", "muslim:806"],
  ["It shall be said - meaning to the one who memorized the Qur’an - ‘Recite, and rise up, recite (melodiously) as you would recite in the world. For indeed your rank shall be at the last Ayah you recited.’", "Jami at-Tirmidhi 2914", "tirmidhi:2914"],
  ["Whenever the Prophet (ﷺ) went to bed every night, he used to cup his hands together and blow over it after reciting Surat Al-Ikhlas, Surat Al-Falaq and Surat An-Nas, and then rub his hands over whatever parts of his body he was able to rub, starting with his head, face and front of his body. He used to do that three times.", "Sahih al-Bukhari 5017", "bukhari:5017"],
  ["The example of the person who knows the Qur’an by heart is like the owner of tied camels. If he keeps them tied, he will control them, but if he releases them, they will run away.", "Sahih al-Bukhari 5031", "bukhari:5031"],
  ["By this Book, Allah would exalt some peoples and degrade others.", "Sahih Muslim 817", "muslim:817a"],
  ["Those persons who assemble in the house among the houses of Allah (mosques) and recite the Book of Allah and they learn and teach the Qur’an (among themselves) there would descend upon them tranquility and mercy would cover them and the angels would surround them and Allah mentions them in the presence of those near Him.", "Sahih Muslim 2699", "muslim:2699a"],
]

export const LINKS: [name: string, to: string, ar?: string][] = [
  ['Al-Fatihah', '/surah/1'], ['Al-Baqarah', '/surah/2'], ['Ayat al-Kursi', '/surah/2#255', '٢٥٥'], ['Baqarah end', '/surah/2#285', '٢٨٥'],
  ['Al-Kahf', '/surah/18'], ['As-Sajdah', '/surah/32'], ['Ya-Sin', '/surah/36'], ['Ar-Rahman', '/surah/55'],
  ['Al-Waqiah', '/surah/56'], ['Al-Mulk', '/surah/67'], ['Ad-Duha', '/surah/93'], ['Ash-Sharh', '/surah/94'],
  ['Al-Qadr', '/surah/97'], ['Al-Ikhlas', '/surah/112'], ['Al-Falaq', '/surah/113'], ['An-Nas', '/surah/114'],
]
