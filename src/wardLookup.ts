export const TOKYO_WARDS = [
  'Adachi (足立)',
  'Arakawa (荒川)',
  'Bunkyo (文京)',
  'Chiyoda (千代田)',
  'Chuo (中央)',
  'Edogawa (江戸川)',
  'Itabashi (板橋)',
  'Katsushika (葛飾)',
  'Kita (北)',
  'Koto (江東)',
  'Meguro (目黒)',
  'Minato (港)',
  'Nakano (中野)',
  'Nerima (練馬)',
  'Ota (大田)',
  'Setagaya (世田谷)',
  'Shibuya (渋谷)',
  'Shinagawa (品川)',
  'Shinjuku (新宿)',
  'Suginami (杉並)',
  'Sumida (墨田)',
  'Taito (台東)',
  'Toshima (豊島)',
] as const;

export type TokyoWard = (typeof TOKYO_WARDS)[number];

/**
 * Maps 3-digit Japan Post prefixes (上3桁) to their primary Tokyo 23-ward name.
 * Excludes unassigned prefixes (109, 117-119, 122, 126-129, 138-139, 147-149, 159),
 * regional sorting centers (137 Shin-Tokyo, 172 Tokyo Hokubu), and Tama/other areas (180+).
 */
const PREFIX_TO_WARD: Record<string, TokyoWard> = {
  // Chiyoda (100 handled specially below to exclude Tokyo islands 100-01xx..100-22xx)
  '101': 'Chiyoda (千代田)',
  '102': 'Chiyoda (千代田)',
  // Chuo
  '103': 'Chuo (中央)',
  '104': 'Chuo (中央)',
  // Minato
  '105': 'Minato (港)',
  '106': 'Minato (港)',
  '107': 'Minato (港)',
  '108': 'Minato (港)',
  // Taito
  '110': 'Taito (台東)',
  '111': 'Taito (台東)',
  // Bunkyo
  '112': 'Bunkyo (文京)',
  '113': 'Bunkyo (文京)',
  // Kita
  '114': 'Kita (北)',
  '115': 'Kita (北)',
  // Arakawa
  '116': 'Arakawa (荒川)',
  // Adachi
  '120': 'Adachi (足立)',
  '121': 'Adachi (足立)',
  '123': 'Adachi (足立)',
  // Katsushika
  '124': 'Katsushika (葛飾)',
  '125': 'Katsushika (葛飾)',
  // Sumida
  '130': 'Sumida (墨田)',
  '131': 'Sumida (墨田)',
  // Edogawa
  '132': 'Edogawa (江戸川)',
  '133': 'Edogawa (江戸川)',
  '134': 'Edogawa (江戸川)',
  // Koto (135-0091 & 135-8707 Odaiba overrides handled before prefix lookup)
  '135': 'Koto (江東)',
  '136': 'Koto (江東)',
  // Shinagawa
  '140': 'Shinagawa (品川)',
  '141': 'Shinagawa (品川)',
  '142': 'Shinagawa (品川)',
  // Ota
  '143': 'Ota (大田)',
  '144': 'Ota (大田)',
  '145': 'Ota (大田)',
  '146': 'Ota (大田)',
  // Shibuya
  '150': 'Shibuya (渋谷)',
  '151': 'Shibuya (渋谷)',
  // Meguro
  '152': 'Meguro (目黒)',
  '153': 'Meguro (目黒)',
  // Setagaya
  '154': 'Setagaya (世田谷)',
  '155': 'Setagaya (世田谷)',
  '156': 'Setagaya (世田谷)',
  '157': 'Setagaya (世田谷)',
  '158': 'Setagaya (世田谷)',
  // Shinjuku
  '160': 'Shinjuku (新宿)',
  '161': 'Shinjuku (新宿)',
  '162': 'Shinjuku (新宿)',
  '163': 'Shinjuku (新宿)',
  '169': 'Shinjuku (新宿)',
  // Nakano
  '164': 'Nakano (中野)',
  '165': 'Nakano (中野)',
  // Suginami
  '166': 'Suginami (杉並)',
  '167': 'Suginami (杉並)',
  '168': 'Suginami (杉並)',
  // Toshima
  '170': 'Toshima (豊島)',
  '171': 'Toshima (豊島)',
  // Itabashi
  '173': 'Itabashi (板橋)',
  '174': 'Itabashi (板橋)',
  '175': 'Itabashi (板橋)',
  // Nerima
  '176': 'Nerima (練馬)',
  '177': 'Nerima (練馬)',
  '178': 'Nerima (練馬)',
  '179': 'Nerima (練馬)',
};

/**
 * Exact 7-digit overrides where a postal code falls under a neighbouring ward's 3-digit prefix.
 */
const EXACT_ZIP_OVERRIDES: Record<string, TokyoWard> = {
  // Daiba (Odaiba), Minato-ku uses the 135 prefix shared with Koto-ku
  '1350091': 'Minato (港)',
  '1358707': 'Minato (港)',
};

/**
 * Normalizes user zip input by converting full-width digits/symbols to ASCII
 * and stripping common separators (`〒`, spaces, hyphens).
 */
export function normalizeZipInput(raw: string): { digits: string; hasInvalidChars: boolean } {
  const halfWidth = raw
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[〒\s\-－ー‐―−]/g, '');

  const hasInvalidChars = /[^0-9]/.test(halfWidth);
  const digits = halfWidth.replace(/\D/g, '');
  return { digits, hasInvalidChars };
}

/**
 * Formats 7 digits as `XXX-XXXX` for display.
 */
export function formatZipDisplay(digits: string): string {
  if (digits.length !== 7) return digits;
  return `${digits.slice(0, 3)}-${digits.slice(3)}`;
}

/**
 * Resolves a normalized 7-digit Japanese postal code to one of Tokyo's 23 wards,
 * or returns `null` if it is outside the 23 wards or not in our database.
 */
export function lookupWardByZip(rawInput: string): TokyoWard | null {
  const { digits, hasInvalidChars } = normalizeZipInput(rawInput);
  if (hasInvalidChars || digits.length !== 7) {
    return null;
  }

  if (EXACT_ZIP_OVERRIDES[digits]) {
    return EXACT_ZIP_OVERRIDES[digits];
  }

  const prefix3 = digits.slice(0, 3);

  // Prefix 100 is shared by Chiyoda-ku (100-00xx, 100-6xxx..100-9xxx) and Tokyo's islands
  // (100-01xx..100-22xx such as Oshima, Niijima, Miyakejima, Hachijojima, Ogasawara).
  if (prefix3 === '100') {
    const sub2 = Number(digits.slice(3, 5));
    if (sub2 === 0 || sub2 >= 60) {
      return 'Chiyoda (千代田)';
    }
    return null;
  }

  return PREFIX_TO_WARD[prefix3] ?? null;
}
