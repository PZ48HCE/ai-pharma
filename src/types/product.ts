export type SupportedLanguage =
  | 'en'
  | 'ne'
  | 'ja'
  | 'hi'
  | 'zh-TW'
  | 'zh-CN'
  | 'ko'
  | 'th'
  | 'vi'
  | 'fr'
  | 'es'
  | 'de';

export type AppThemeMode = 'royal' | 'obsidian';

export interface LoyaltyVoucher {
  id: string;
  code: string;
  title: string;
  discountLabel: string;
  costPoints: number;
  redeemedAt: string;
  expiresAt: string;
  used: boolean;
}

export interface ArcadeState {
  points: number;
  rouletteSpinsToday: number;
  rouletteLastDate: string;
  vouchers: LoyaltyVoucher[];
  totalGamesWon: number;
}

export interface HealthChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  safetyHighlights?: string[];
  suggestedBarcodes?: string[];
  disclaimer?: string;
  engine?: 'gemini' | 'pharma-rules';
  timestamp: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  icon: string;
  timestamp: string;
  read: boolean;
}

export type CountryCode = 'NP' | 'US' | 'IN' | 'GB' | 'AU' | 'TW' | 'KR' | 'TH' | 'VN' | 'SG' | 'MY';

export interface CountryComparisonResult {
  barcode: string;
  countryCode: CountryCode;
  countryName: string;
  countryFlag: string;
  currencyCode: string;
  currencySymbol: string;
  estimatedHomePriceText: string;
  japanPriceJpy: number;
  japanPriceInHomeCurrency: string;
  equivalentBrandsEn: string[];
  equivalentBrandsLocal?: string[];
  matchLevel: 'Exact Match' | 'Close Equivalent' | 'Similar Category';
  summaryEn: string;
  summaryNe?: string;
  keyDifferencesEn: string[];
  keyDifferencesNe?: string[];
  ingredientComparisonEn: string;
  ingredientComparisonNe?: string;
  travelerTipEn: string;
  travelerTipNe?: string;
}

export interface StoreBranch {
  id: string;
  storeId: string;
  chainNameEn: string;
  chainNameJa: string;
  branchNameEn: string;
  branchNameJa: string;
  city: string;
  area: string;
  addressEn: string;
  lat: number;
  lng: number;
  hours: string;
  taxFree: boolean;
  pharmacistOnDuty: boolean;
  storeCategory: 'drugstore' | 'discount' | 'electronics' | 'department' | 'konbini' | 'souvenir';
  carriedCategories: ProductCategory[];
  distanceKm?: number;
  walkMinutes?: number;
  googleMapsUrl: string;
}

export type ProductCategory = 'cosmetics' | 'snacks' | 'medicine' | 'beverages' | 'daily';

export type MedicineSymptomCategory =
  | 'pain_fever'
  | 'cold_throat'
  | 'stomach_gi'
  | 'allergy'
  | 'eye_care'
  | 'muscle_patch'
  | 'skin_bite'
  | 'vitamins_fatigue'
  | 'lip_oral';

export interface ActiveIngredientEntry {
  nameEn: string;
  nameJa: string;
  amount: string;
  role: string;
}

export interface DosageAgeRule {
  ageGroup: string;
  dose: string;
  frequency: string;
}

export interface MedicineDetails {
  symptomCategories: MedicineSymptomCategory[];
  otcClassJa: string;
  indications: string[];
  activeIngredients: ActiveIngredientEntry[];
  dosageRules: DosageAgeRule[];
  timingNote: string;
  minAgeYears: number;
  causesDrowsiness: boolean;
  avoidAlcohol: boolean;
  pregnancyCaution: boolean;
  customsNote?: string;
}

export interface NutritionFacts {
  servingSize: string;
  energyKcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  saltEquivalentG: number;
}

export interface ProductLocalizedContent {
  title: string;
  description: string;
  categoryName: string;
  keyFeatures: string[];
  ingredients: string[];
  instructions: string;
  warnings: string[];
  translationSource?: 'curated' | 'gemini' | 'fallback';
}

export interface ProductReview {
  id: string;
  barcode?: string;
  author: string;
  country: string;
  countryFlag: string;
  rating: number;
  comment: string;
  helpfulCount?: number;
  date: string;
}

export interface Product {
  barcode: string;
  originalNameJa: string;
  romajiName: string;
  brand: string;
  manufacturerJa: string;
  netContents: string;
  originCountry: string;
  category: ProductCategory;
  priceJpy: number;
  rating: number;
  reviewCount: number;
  scanCount: number;
  rank: number;
  imageUrl: string;
  ingredientsJa: string;
  allergens: string[];
  dietaryTags: string[];
  nutrition?: NutritionFacts | null;
  medicineDetails?: MedicineDetails | null;
  applicableStoreIds: string[];
  isOtcMedicine?: boolean;
  otcClass?: 'Class 1' | 'Class 2' | 'Class 3' | 'Quasi-Drug' | null;
  source?: string;
  shopLink?: string;
  localPriceText?: string;
  translations: Partial<Record<SupportedLanguage, ProductLocalizedContent>>;
  reviews: ProductReview[];
}

export interface StoreCouponTier {
  minSpendJpy: number;
  extraDiscountPercent: number;
  label: string;
}

export interface StoreCoupon {
  id: string;
  storeId: string;
  storeNameEn: string;
  storeNameJa: string;
  storeCategory: 'drugstore' | 'discount' | 'electronics' | 'department';
  brandColor: string;
  badgeText: string;
  headlineDiscount: string;
  taxFreePercent: number;
  maxExtraDiscountPercent: number;
  barcodeValue: string;
  validUntil: string;
  redemptionCount: number;
  tiers: StoreCouponTier[];
  cashierNoteJa: string;
  terms: string[];
  applicableCategories: ProductCategory[];
  translations: Partial<Record<SupportedLanguage, { title: string; subtitle: string; howToUse: string }>>;
}

export interface ShoppingListItem {
  barcode: string;
  quantity: number;
  purchased: boolean;
  addedAt: number;
}

export interface ScannedHistoryItem {
  barcode: string;
  scannedAt: number;
}

export interface ArticleTranslation {
  title: string;
  subtitle: string;
  readTime: string;
  body: string[];
  tips: string[];
}

export interface Article {
  id: string;
  slug: string;
  category: string;
  imageUrl: string;
  featuredBarcodes: string[];
  publishedAt: string;
  translations: Partial<Record<SupportedLanguage, ArticleTranslation>>;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  country: string;
  countryFlag: string;
  preferredLanguage: SupportedLanguage;
  allergenProfile: string[];
  dietaryPreferences: string[];
  paykePoints: number;
  referralCode: string;
  createdAt: string;
}

export interface ProxyCartItem {
  barcode: string;
  title: string;
  priceJpy: number;
  quantity: number;
  imageUrl: string;
}

export interface ProxyChatMessage {
  id: string;
  sender: 'user' | 'concierge';
  text: string;
  timestamp: string;
}

export interface ProxyOrder {
  id: string;
  userId: string | null;
  items: ProxyCartItem[];
  subtotalJpy: number;
  proxyFeeJpy: number;
  shippingJpy: number;
  totalJpy: number;
  destinationCountry: string;
  shippingAddress: string;
  status: 'submitted' | 'purchasing' | 'shipped';
  chatMessages: ProxyChatMessage[];
  createdAt: string;
}

export interface OcrTranslationResult {
  detectedTextJa: string;
  productName: string;
  brand?: string;
  category: ProductCategory;
  description: string;
  ingredients: string[];
  detectedAllergens: string[];
  dietaryNotes: string[];
  instructions: string;
  warnings: string[];
  targetLanguage: SupportedLanguage;
  engine: 'gemini' | 'dictionary-fallback';
  confidence: number;
}

export interface BackendHealth {
  status: string;
  version: string;
  geminiEnabled: boolean;
  yahooJanEnabled?: boolean;
  rakutenJanEnabled?: boolean;
  database: {
    totalProducts: number;
    totalTranslations: number;
    totalCoupons?: number;
    totalReviews: number;
    totalScans: number;
    totalOrders: number;
  };
}
