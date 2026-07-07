import { pageAyahs } from '@/features/reader/ayah-data';
import { TOTAL_PAGES } from '@/features/reader/constants';

export type SurahItem = {
  /** Surah number, 1–114. */
  number: number;
  /** Transliterated name. */
  name: string;
  /** Page (1–604) where this surah begins in the 15-line Madani mushaf. */
  startPage: number;
};

/** The 114 surah names, index 0 = surah 1. */
const SURAH_NAMES: readonly string[] = [
  'Al-Fātiḥah',
  'Al-Baqarah',
  'Āli ʿImrān',
  'An-Nisāʾ',
  'Al-Māʾidah',
  'Al-Anʿām',
  'Al-Aʿrāf',
  'Al-Anfāl',
  'At-Tawbah',
  'Yūnus',
  'Hūd',
  'Yūsuf',
  'Ar-Raʿd',
  'Ibrāhīm',
  'Al-Ḥijr',
  'An-Naḥl',
  'Al-Isrāʾ',
  'Al-Kahf',
  'Maryam',
  'Ṭā-Hā',
  'Al-Anbiyāʾ',
  'Al-Ḥajj',
  'Al-Muʾminūn',
  'An-Nūr',
  'Al-Furqān',
  'Ash-Shuʿarāʾ',
  'An-Naml',
  'Al-Qaṣaṣ',
  'Al-ʿAnkabūt',
  'Ar-Rūm',
  'Luqmān',
  'As-Sajdah',
  'Al-Aḥzāb',
  'Sabaʾ',
  'Fāṭir',
  'Yā-Sīn',
  'Aṣ-Ṣāffāt',
  'Ṣād',
  'Az-Zumar',
  'Ghāfir',
  'Fuṣṣilat',
  'Ash-Shūrā',
  'Az-Zukhruf',
  'Ad-Dukhān',
  'Al-Jāthiyah',
  'Al-Aḥqāf',
  'Muḥammad',
  'Al-Fatḥ',
  'Al-Ḥujurāt',
  'Qāf',
  'Adh-Dhāriyāt',
  'Aṭ-Ṭūr',
  'An-Najm',
  'Al-Qamar',
  'Ar-Raḥmān',
  'Al-Wāqiʿah',
  'Al-Ḥadīd',
  'Al-Mujādilah',
  'Al-Ḥashr',
  'Al-Mumtaḥanah',
  'Aṣ-Ṣaff',
  'Al-Jumuʿah',
  'Al-Munāfiqūn',
  'At-Taghābun',
  'Aṭ-Ṭalāq',
  'At-Taḥrīm',
  'Al-Mulk',
  'Al-Qalam',
  'Al-Ḥāqqah',
  'Al-Maʿārij',
  'Nūḥ',
  'Al-Jinn',
  'Al-Muzzammil',
  'Al-Muddaththir',
  'Al-Qiyāmah',
  'Al-Insān',
  'Al-Mursalāt',
  'An-Nabaʾ',
  'An-Nāziʿāt',
  'ʿAbasa',
  'At-Takwīr',
  'Al-Infiṭār',
  'Al-Muṭaffifīn',
  'Al-Inshiqāq',
  'Al-Burūj',
  'Aṭ-Ṭāriq',
  'Al-Aʿlā',
  'Al-Ghāshiyah',
  'Al-Fajr',
  'Al-Balad',
  'Ash-Shams',
  'Al-Layl',
  'Aḍ-Ḍuḥā',
  'Ash-Sharḥ',
  'At-Tīn',
  'Al-ʿAlaq',
  'Al-Qadr',
  'Al-Bayyinah',
  'Az-Zalzalah',
  'Al-ʿĀdiyāt',
  'Al-Qāriʿah',
  'At-Takāthur',
  'Al-ʿAṣr',
  'Al-Humazah',
  'Al-Fīl',
  'Quraysh',
  'Al-Māʿūn',
  'Al-Kawthar',
  'Al-Kāfirūn',
  'An-Naṣr',
  'Al-Masad',
  'Al-Ikhlāṣ',
  'Al-Falaq',
  'An-Nās',
];

/**
 * Derive each surah's start page from the bundled ayah-bounds data (the first
 * page on which the surah appears) — guaranteed consistent with the mushaf
 * images and highlight coordinates, with nothing hand-transcribed.
 */
function deriveStartPages(): Map<number, number> {
  const startPages = new Map<number, number>();
  for (let page = 1; page <= TOTAL_PAGES; page++) {
    for (const { sura } of pageAyahs(page)) {
      if (!startPages.has(sura)) startPages.set(sura, page);
    }
  }
  return startPages;
}

const startPages = deriveStartPages();

/** All 114 surahs with their Madani start pages, in mushaf order. */
export const SURAH_ITEMS: readonly SurahItem[] = SURAH_NAMES.map((name, i) => ({
  number: i + 1,
  name,
  startPage: startPages.get(i + 1) ?? 1,
}));
