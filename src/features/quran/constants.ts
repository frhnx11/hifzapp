/**
 * The 30 Juz (Ajzāʾ / Para) of the Qur'an, each named by its opening words.
 *
 * This is the single source of truth for the "The Holy Quran" list. If we ever
 * need the 114 surahs instead, swap this array — nothing else changes.
 */

export type JuzItem = {
  /** Juz number, 1–30. */
  number: number;
  /** Transliterated opening-word name. */
  name: string;
  /** Arabic opening words. */
  arabic: string;
  /** Page (1–604) where this juz begins in the 15-line Madani mushaf. */
  page: number;
};

export const JUZ_ITEMS: readonly JuzItem[] = [
  { number: 1, name: 'Alif-Lām-Mīm', arabic: 'الم', page: 1 },
  { number: 2, name: 'Sayaqūl', arabic: 'سيقول', page: 22 },
  { number: 3, name: 'Tilkal-Rusul', arabic: 'تلك الرسل', page: 42 },
  { number: 4, name: 'Lan Tanālū', arabic: 'لن تنالوا', page: 62 },
  { number: 5, name: 'Wal-Muḥṣanāt', arabic: 'والمحصنات', page: 82 },
  { number: 6, name: 'Lā Yuḥibbullāh', arabic: 'لا يحب الله', page: 102 },
  { number: 7, name: 'Wa Idhā Samiʿū', arabic: 'وإذا سمعوا', page: 121 },
  { number: 8, name: 'Wa Law Annanā', arabic: 'ولو أننا', page: 142 },
  { number: 9, name: 'Qālal-Malaʾ', arabic: 'قال الملأ', page: 162 },
  { number: 10, name: 'Wa Aʿlamū', arabic: 'واعلموا', page: 182 },
  { number: 11, name: 'Yaʿtadhirūn', arabic: 'يعتذرون', page: 201 },
  { number: 12, name: 'Wa Mā Min Dābbah', arabic: 'وما من دابة', page: 222 },
  { number: 13, name: 'Wa Mā Ubarriʾu', arabic: 'وما أبرئ', page: 242 },
  { number: 14, name: 'Rubamā', arabic: 'ربما', page: 262 },
  { number: 15, name: 'Subḥānalladhī', arabic: 'سبحان الذي', page: 282 },
  { number: 16, name: 'Qāla Alam', arabic: 'قال ألم', page: 302 },
  { number: 17, name: 'Iqtaraba', arabic: 'اقترب', page: 322 },
  { number: 18, name: 'Qad Aflaḥa', arabic: 'قد أفلح', page: 342 },
  { number: 19, name: 'Wa Qālalladhīna', arabic: 'وقال الذين', page: 362 },
  { number: 20, name: 'Amman Khalaqa', arabic: 'أمن خلق', page: 382 },
  { number: 21, name: 'Utlu Mā Ūḥiya', arabic: 'اتل ما أوحي', page: 402 },
  { number: 22, name: 'Wa Man Yaqnut', arabic: 'ومن يقنت', page: 422 },
  { number: 23, name: 'Wa Mā Liya', arabic: 'وما لي', page: 442 },
  { number: 24, name: 'Faman Aẓlamu', arabic: 'فمن أظلم', page: 462 },
  { number: 25, name: 'Ilayhi Yuraddu', arabic: 'إليه يرد', page: 482 },
  { number: 26, name: 'Ḥā-Mīm', arabic: 'حم', page: 502 },
  { number: 27, name: 'Qāla Famā Khaṭbukum', arabic: 'قال فما خطبكم', page: 522 },
  { number: 28, name: 'Qad Samiʿallāh', arabic: 'قد سمع الله', page: 542 },
  { number: 29, name: 'Tabārakalladhī', arabic: 'تبارك الذي', page: 562 },
  { number: 30, name: 'ʿAmma', arabic: 'عم', page: 582 },
];
