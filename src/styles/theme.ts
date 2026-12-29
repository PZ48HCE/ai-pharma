import { AppThemeMode, MedicineSymptomCategory, ProductCategory, SupportedLanguage } from '../types/product';

// AI Pharma Royal Luxury Palette (Imperial Navy, Royal Sapphire, Imperial Gold, Jewel Emerald, Regal Plum)
export const ROYAL_COLORS = {
  primary: '#1E3A8A', // Royal Sapphire Blue
  primaryLight: '#EEF2FF', // Soft Royal Ice Tint
  primaryDark: '#132257', // Deep Imperial Navy
  royalDeep: '#0D173A', // Midnight Imperial Navy
  gold: '#D4AF37', // Imperial Royal Gold
  goldLight: '#FDF6DC', // Soft Champagne Gold
  goldDark: '#9A7B16', // Burnished Antique Gold
  orange: '#C9961A', // Regal Amber Gold
  coral: '#7B245D', // Regal Royal Plum / Burgundy (Coupons & Tax-Free)
  coralLight: '#FBF0F7',
  green: '#10B981', // Jewel Emerald Highlight
  greenDark: '#0F6D52', // Deep Jewel Emerald (OTC Clinical)
  teal: '#0F5C5C', // Imperial Teal
  accent: '#4338CA', // Royal Indigo
  success: '#0F6D52',
  warning: '#C9961A',
  danger: '#BE123C', // Royal Crimson (Allergen Alerts)
  background: '#F6F4EE', // Warm Pearl / Royal Ivory Canvas
  card: '#FFFFFF',
  textMain: '#121A3B', // Deep Midnight Navy Ink
  textMuted: '#57607E', // Slate Indigo Muted
  textSubtle: '#8A92AE',
  border: '#E5DFCE', // Champagne Border
  borderLight: '#EFECE2',
  overlay: 'rgba(10,16,38,0.72)',
  silver: '#8E99B2',
  bronze: '#A66A2E',
};

// PharmaGlobe Obsidian Black Clover Dark Palette (Obsidian, Grimoire Charcoal, Golden Dawn Gold, Anti-Magic Crimson)
export const OBSIDIAN_COLORS = {
  ...ROYAL_COLORS,
  primary: '#D4AF37',
  primaryLight: '#1E2538',
  primaryDark: '#0A0D16',
  royalDeep: '#070910',
  gold: '#E5B942',
  goldLight: '#2A2312',
  goldDark: '#F5D57A',
  coral: '#BE123C',
  coralLight: '#2B111C',
  greenDark: '#10B981',
  background: '#0B0E17',
  card: '#151A28',
  textMain: '#F1F5F9',
  textMuted: '#94A3B8',
  textSubtle: '#64748B',
  border: '#252D42',
  borderLight: '#1D2436',
  overlay: 'rgba(3,5,12,0.82)',
};

export function getPalette(mode: AppThemeMode) {
  return mode === 'obsidian' ? OBSIDIAN_COLORS : ROYAL_COLORS;
}

export const THEME = {
  colors: ROYAL_COLORS,
  typography: {
    fontFamily: undefined,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },
  borderRadius: {
    sm: 6,
    md: 10,
    lg: 16,
    xl: 22,
    round: 9999,
  },
  shadows: {
    card: {
      shadowColor: '#0D173A',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
      elevation: 3,
    },
    float: {
      shadowColor: '#0D173A',
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: 0.34,
      shadowRadius: 12,
      elevation: 7,
    },
  },
};

export const CATEGORY_STYLE: Record<
  ProductCategory,
  { color: string; bg: string; icon: string; labelJa: string }
> = {
  cosmetics: { color: '#7B245D', bg: '#FBF0F7', icon: 'sparkles-outline', labelJa: 'コスメ' },
  medicine: { color: '#0F6D52', bg: '#ECFDF5', icon: 'medkit-outline', labelJa: '医薬品' },
  snacks: { color: '#9A7B16', bg: '#FDF6DC', icon: 'fast-food-outline', labelJa: 'お菓子・食品' },
  beverages: { color: '#0F5C5C', bg: '#E6F7F7', icon: 'cafe-outline', labelJa: '飲料' },
  daily: { color: '#1E3A8A', bg: '#EEF2FF', icon: 'basket-outline', labelJa: '日用品・ホビー' },
};

export const MEDICINE_SYMPTOMS: Array<{
  id: MedicineSymptomCategory;
  label: string;
  ja: string;
  icon: string;
  color: string;
  bg: string;
}> = [
  { id: 'stomach_gi', label: 'Stomach & GI', ja: '胃腸・下痢', icon: 'nutrition-outline', color: '#0F6D52', bg: '#E6F7F1' },
  { id: 'muscle_patch', label: 'Muscle & Patch', ja: '肩こり・貼薬', icon: 'body-outline', color: '#1E3A8A', bg: '#EEF2FF' },
  { id: 'pain_fever', label: 'Pain & Fever', ja: '発熱・鎮痛', icon: 'thermometer-outline', color: '#BE123C', bg: '#FFF1F2' },
  { id: 'allergy', label: 'Allergy', ja: 'アレルギー', icon: 'flower-outline', color: '#7E22CE', bg: '#FAF5FF' },
  { id: 'eye_care', label: 'Eye Drops', ja: '目薬・花粉', icon: 'eye-outline', color: '#0F5C5C', bg: '#E6F7F7' },
  { id: 'skin_bite', label: 'Skin & Bites', ja: '皮膚・虫刺', icon: 'bandage-outline', color: '#14532D', bg: '#DCFCE7' },
  { id: 'vitamins_fatigue', label: 'Vitamins', ja: '疲労回復', icon: 'flash-outline', color: '#9A7B16', bg: '#FDF6DC' },
  { id: 'cold_throat', label: 'Cold & Throat', ja: '風邪・のど', icon: 'medkit-outline', color: '#6B21A8', bg: '#F5F3FF' },
  { id: 'lip_oral', label: 'Lip & Oral', ja: '口唇・口角', icon: 'happy-outline', color: '#7B245D', bg: '#FBF0F7' },
];

export const ORIGIN_COUNTRY_FILTERS: Array<{ id: string; label: string; flag: string }> = [
  { id: 'all', label: 'All 8 Countries', flag: '🌐' },
  { id: 'Japan', label: 'Japan', flag: '🇯🇵' },
  { id: 'USA', label: 'USA', flag: '🇺🇸' },
  { id: 'India', label: 'India', flag: '🇮🇳' },
  { id: 'UK', label: 'UK', flag: '🇬🇧' },
  { id: 'France', label: 'France', flag: '🇫🇷' },
  { id: 'Germany', label: 'Germany', flag: '🇩🇪' },
  { id: 'Spain', label: 'Spain', flag: '🇪🇸' },
  { id: 'South Korea', label: 'South Korea', flag: '🇰🇷' },
];

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  'en',
  'ne',
  'ja',
  'hi',
  'zh-TW',
  'zh-CN',
  'ko',
  'th',
  'vi',
  'fr',
  'es',
  'de',
];

export const LANGUAGE_LABELS: Record<
  SupportedLanguage,
  { label: string; native: string; short: string; flag: string }
> = {
  en: { label: 'English', native: 'English', short: 'EN', flag: '🇺🇸' },
  ne: { label: 'Nepali', native: 'नेपाली', short: 'नेपाली', flag: '🇳🇵' },
  ja: { label: 'Japanese', native: '日本語', short: '日本語', flag: '🇯🇵' },
  hi: { label: 'Hindi', native: 'हिन्दी', short: 'हिन्दी', flag: '🇮🇳' },
  'zh-TW': { label: 'Traditional Chinese', native: '繁體中文', short: '繁中', flag: '🇹🇼' },
  'zh-CN': { label: 'Simplified Chinese', native: '简体中文', short: '简中', flag: '🇨🇳' },
  ko: { label: 'Korean', native: '한국어', short: '한국어', flag: '🇰🇷' },
  th: { label: 'Thai', native: 'ภาษาไทย', short: 'ไทย', flag: '🇹🇭' },
  vi: { label: 'Vietnamese', native: 'Tiếng Việt', short: 'VI', flag: '🇻🇳' },
  fr: { label: 'French', native: 'Français', short: 'FR', flag: '🇫🇷' },
  es: { label: 'Spanish', native: 'Español', short: 'ES', flag: '🇪🇸' },
  de: { label: 'German', native: 'Deutsch', short: 'DE', flag: '🇩🇪' },
};

// Japan's mandatory 8 allergens + key specified allergens & dietary triggers shown visually on Payke
export interface AllergenIconItem {
  key: string;
  label: string;
  ja: string;
  emoji: string;
  mandatory?: boolean;
}

// Japan's FULL 28 Statutory Allergens (消費者庁 特定原材料8品目 + 準ずる20品目) + Alcohol
export const JAPAN_ALLERGEN_MATRIX: AllergenIconItem[] = [
  // 8 Mandatory Allergens (特定原材料8品目)
  { key: 'Wheat (Gluten)', label: 'Wheat', ja: '小麦', emoji: '🌾', mandatory: true },
  { key: 'Milk / Dairy', label: 'Milk', ja: '乳', emoji: '🥛', mandatory: true },
  { key: 'Egg', label: 'Egg', ja: '卵', emoji: '🥚', mandatory: true },
  { key: 'Peanut', label: 'Peanut', ja: '落花生', emoji: '🥜', mandatory: true },
  { key: 'Buckwheat', label: 'Soba', ja: 'そば', emoji: '🍜', mandatory: true },
  { key: 'Shellfish', label: 'Shrimp/Crab', ja: 'えび・かに', emoji: '🍤', mandatory: true },
  { key: 'Tree Nuts', label: 'Walnut/Nuts', ja: 'くるみ等', emoji: '🌰', mandatory: true },
  { key: 'Soy', label: 'Soy', ja: '大豆', emoji: '🫘' },
  // High-priority dietary & remaining statutory 20 items
  { key: 'Pork', label: 'Pork', ja: '豚肉', emoji: '🐖' },
  { key: 'Beef', label: 'Beef', ja: '牛肉', emoji: '🐄' },
  { key: 'Chicken', label: 'Chicken', ja: '鶏肉', emoji: '🐓' },
  { key: 'Gelatin', label: 'Gelatin', ja: 'ゼラチン', emoji: '🍮' },
  { key: 'Sesame', label: 'Sesame', ja: 'ごま', emoji: '🫛' },
  { key: 'Peach', label: 'Peach', ja: 'もも', emoji: '🍑' },
  { key: 'Apple', label: 'Apple', ja: 'りんご', emoji: '🍎' },
  { key: 'Orange', label: 'Orange', ja: 'オレンジ', emoji: '🍊' },
  { key: 'Banana', label: 'Banana', ja: 'バナナ', emoji: '🍌' },
  { key: 'Kiwi', label: 'Kiwi', ja: 'キウイ', emoji: '🥝' },
  { key: 'Fish', label: 'Fish/Dashi', ja: '魚・かつお', emoji: '🐟' },
  { key: 'Salmon', label: 'Salmon', ja: 'さけ', emoji: '🐠' },
  { key: 'Mackerel', label: 'Mackerel', ja: 'さば', emoji: '🐡' },
  { key: 'Squid', label: 'Squid', ja: 'いか', emoji: '🦑' },
  { key: 'Abalone', label: 'Abalone', ja: 'あわび', emoji: '🐚' },
  { key: 'Salmon Roe', label: 'Ikura', ja: 'いくら', emoji: '🟠' },
  { key: 'Yam', label: 'Yam', ja: 'やまいも', emoji: '🍠' },
  { key: 'Alcohol', label: 'Alcohol', ja: 'アルコール', emoji: '🍷' },
];

export const COMMON_ALLERGENS = JAPAN_ALLERGEN_MATRIX.map((a) => a.key);

export const DIETARY_PREFERENCES = [
  'Pork-Free',
  'Vegetarian Friendly',
  'Vegan',
  'Alcohol-Free',
  'Gluten-Free',
  'Fragrance-Free',
];

export const COUNTRY_OPTIONS = [
  { code: 'NP' as const, country: 'Nepal', flag: '🇳🇵', currency: 'NPR', symbol: 'रू', ratePerJpy: 0.9 },
  { code: 'US' as const, country: 'United States', flag: '🇺🇸', currency: 'USD', symbol: '$', ratePerJpy: 0.0067 },
  { code: 'IN' as const, country: 'India', flag: '🇮🇳', currency: 'INR', symbol: '₹', ratePerJpy: 0.56 },
  { code: 'GB' as const, country: 'United Kingdom', flag: '🇬🇧', currency: 'GBP', symbol: '£', ratePerJpy: 0.0052 },
  { code: 'AU' as const, country: 'Australia', flag: '🇦🇺', currency: 'AUD', symbol: 'A$', ratePerJpy: 0.0102 },
  { code: 'TW' as const, country: 'Taiwan', flag: '🇹🇼', currency: 'TWD', symbol: 'NT$', ratePerJpy: 0.215 },
  { code: 'KR' as const, country: 'South Korea', flag: '🇰🇷', currency: 'KRW', symbol: '₩', ratePerJpy: 9.2 },
  { code: 'TH' as const, country: 'Thailand', flag: '🇹🇭', currency: 'THB', symbol: '฿', ratePerJpy: 0.23 },
  { code: 'VN' as const, country: 'Vietnam', flag: '🇻🇳', currency: 'VND', symbol: '₫', ratePerJpy: 170 },
  { code: 'SG' as const, country: 'Singapore', flag: '🇸🇬', currency: 'SGD', symbol: 'S$', ratePerJpy: 0.009 },
  { code: 'MY' as const, country: 'Malaysia', flag: '🇲🇾', currency: 'MYR', symbol: 'RM', ratePerJpy: 0.03 },
];
