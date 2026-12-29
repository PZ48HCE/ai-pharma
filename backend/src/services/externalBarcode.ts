import type { MedicineDetails, NutritionFacts, ProductCategory, ProductLocalizedContent } from '../types.ts';
import { lookupOpenFdaByUpc, searchOpenFdaByName } from './globalMedResolvers.ts';

export interface ExternalBarcodeResult {
  barcode: string;
  originalNameJa: string;
  romajiName: string;
  brand: string;
  manufacturerJa: string;
  netContents: string;
  originCountry?: string;
  category: ProductCategory;
  priceJpy: number;
  imageUrl: string;
  ingredientsJa: string;
  allergens: string[];
  dietaryTags: string[];
  nutrition?: NutritionFacts | null;
  medicineDetails?: MedicineDetails | null;
  applicableStoreIds: string[];
  isOtcMedicine: boolean;
  otcClass?: 'Class 1' | 'Class 2' | 'Class 3' | 'Quasi-Drug' | null;
  shopLink?: string;
  localPriceText?: string;
  source:
    | 'yahoo_shopping'
    | 'rakuten'
    | 'openfda'
    | 'openfoodfacts'
    | 'openbeautyfacts'
    | 'openproductsfacts'
    | 'upcitemdb';
  baseTranslation: ProductLocalizedContent;
}

const ALLERGEN_MAP: Record<string, string> = {
  milk: 'Milk / Dairy',
  dairy: 'Milk / Dairy',
  wheat: 'Wheat (Gluten)',
  gluten: 'Wheat (Gluten)',
  soybeans: 'Soy',
  soy: 'Soy',
  eggs: 'Egg',
  egg: 'Egg',
  peanuts: 'Peanut',
  peanut: 'Peanut',
  nuts: 'Tree Nuts',
  'sesame-seeds': 'Sesame',
  sesame: 'Sesame',
  crustaceans: 'Shellfish',
  molluscs: 'Shellfish',
  fish: 'Fish',
  buckwheat: 'Buckwheat',
};

function normalizeAllergens(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];
  const found = new Set<string>();
  for (const tag of tags) {
    const clean = String(tag).replace(/^[a-z]{2}:/i, '').toLowerCase();
    for (const [key, label] of Object.entries(ALLERGEN_MAP)) {
      if (clean.includes(key)) found.add(label);
    }
  }
  return Array.from(found);
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 4500): Promise<Record<string, unknown> | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'PaykeCloneApp/3.0 (Japan JAN Product Scanner)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function guessCategoryFromJapaneseText(text: string): ProductCategory {
  const lower = text.toLowerCase();
  if (/化粧|洗顔|美容液|日やけ|uv|マスク|シャンプー|トリートメント|リップ|skin|lotion|cream|serum/.test(lower)) {
    return 'cosmetics';
  }
  if (/医薬品|頭痛|目薬|鎮痛|胃腸|風邪|ビタミン|漢方|medicine|otc/.test(lower)) {
    return 'medicine';
  }
  if (/茶|コーヒー|水|コーラ|ジュース|飲料|ポカリ|drink|tea|coffee|water/.test(lower)) {
    return 'beverages';
  }
  if (/菓子|チョコ|クッキー|ポテト|キャンディ|ラーメン|カップ麺|しょうゆ|snack|chocolate|candy|noodle/.test(lower)) {
    return 'snacks';
  }
  return 'daily';
}

async function lookupYahooJapanShopping(barcode: string): Promise<ExternalBarcodeResult | null> {
  const clientId = process.env.YAHOO_JAPAN_CLIENT_ID?.trim();
  if (!clientId) return null;
  const data = await fetchJsonWithTimeout(
    `https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch?appid=${encodeURIComponent(clientId)}&jan_code=${encodeURIComponent(barcode)}&results=1`
  );
  if (!data || !Array.isArray(data.hits) || data.hits.length === 0) return null;

  const hit = data.hits[0] as Record<string, unknown>;
  const nameJa = String(hit.name || '').trim();
  if (!nameJa) return null;
  const brandObj = hit.brand as Record<string, unknown> | undefined;
  const brand = String(brandObj?.name || 'Japanese Brand').trim();
  const imgObj = hit.image as Record<string, unknown> | undefined;
  const imageUrl = String(imgObj?.medium || imgObj?.small || '');
  const priceJpy = Number(hit.price || 0);
  const category = guessCategoryFromJapaneseText(`${nameJa} ${String(hit.description || '')}`);

  return {
    barcode,
    originalNameJa: nameJa,
    romajiName: nameJa,
    brand,
    manufacturerJa: brand,
    netContents: '',
    category,
    priceJpy,
    imageUrl,
    ingredientsJa: String(hit.description || ''),
    allergens: [],
    dietaryTags: ['Yahoo! Japan JAN Verified'],
    applicableStoreIds: ['don-quijote', 'matsumoto-kiyoshi', 'bic-camera'],
    isOtcMedicine: category === 'medicine',
    source: 'yahoo_shopping',
    baseTranslation: {
      title: nameJa,
      categoryName: category,
      description: String(hit.description || `Japanese retail product matched via Yahoo! Japan Shopping JAN database (${brand}).`).slice(0, 420),
      keyFeatures: [`Matched Japanese JAN ${barcode}`, `Brand: ${brand}`],
      ingredients: ['Use Photo Label OCR on the back label for detailed ingredients.'],
      instructions: 'Refer to packaging or use Photo Label OCR for usage guidance.',
      warnings: [],
      translationSource: 'fallback',
    },
  };
}

async function lookupRakutenJapan(barcode: string): Promise<ExternalBarcodeResult | null> {
  const appId = process.env.RAKUTEN_APP_ID?.trim();
  if (!appId) return null;
  const data = await fetchJsonWithTimeout(
    `https://app.rakuten.co.jp/services/api/IchibaItem/Search/20220601?applicationId=${encodeURIComponent(appId)}&keyword=${encodeURIComponent(barcode)}&hits=1`
  );
  if (!data || !Array.isArray(data.Items) || data.Items.length === 0) return null;

  const wrapped = data.Items[0] as { Item?: Record<string, unknown> };
  const item = wrapped.Item;
  if (!item || !item.itemName) return null;

  const nameJa = String(item.itemName).trim();
  const priceJpy = Number(item.itemPrice || 0);
  const imgs = Array.isArray(item.mediumImageUrls) ? item.mediumImageUrls : [];
  const firstImg = imgs[0] as { imageUrl?: string } | undefined;
  const imageUrl = String(firstImg?.imageUrl || '');
  const category = guessCategoryFromJapaneseText(`${nameJa} ${String(item.itemCaption || '')}`);

  return {
    barcode,
    originalNameJa: nameJa,
    romajiName: nameJa,
    brand: String(item.shopName || 'Japanese Brand'),
    manufacturerJa: String(item.shopName || ''),
    netContents: '',
    category,
    priceJpy,
    imageUrl,
    ingredientsJa: String(item.itemCaption || '').slice(0, 500),
    allergens: [],
    dietaryTags: ['Rakuten Japan JAN Verified'],
    applicableStoreIds: ['don-quijote', 'matsumoto-kiyoshi', 'sundrug'],
    isOtcMedicine: category === 'medicine',
    source: 'rakuten',
    baseTranslation: {
      title: nameJa,
      categoryName: category,
      description: String(item.itemCaption || `Matched via Rakuten Japan JAN catalog (${barcode}).`).slice(0, 420),
      keyFeatures: [`Rakuten Japan JAN match: ${barcode}`],
      ingredients: ['Use Photo Label OCR for detailed ingredient extraction.'],
      instructions: 'Check label or run Photo Label OCR for usage instructions.',
      warnings: [],
      translationSource: 'fallback',
    },
  };
}

async function lookupOpenFacts(
  barcode: string,
  domain: 'world.openfoodfacts.org' | 'world.openbeautyfacts.org' | 'world.openproductsfacts.org',
  source: 'openfoodfacts' | 'openbeautyfacts' | 'openproductsfacts'
): Promise<ExternalBarcodeResult | null> {
  const data = await fetchJsonWithTimeout(
    `https://${domain}/api/v2/product/${encodeURIComponent(barcode)}.json?fields=product_name,product_name_ja,product_name_en,brands,categories,ingredients_text,ingredients_text_en,ingredients_text_ja,allergens_tags,labels_tags,nutriments,image_front_url,image_url,quantity`
  );
  if (!data || data.status !== 1 || typeof data.product !== 'object' || !data.product) {
    return null;
  }

  const p = data.product as Record<string, unknown>;
  const nameJa = String(p.product_name_ja || p.product_name || p.product_name_en || '').trim();
  const nameEn = String(p.product_name_en || p.product_name || p.product_name_ja || '').trim();
  if (!nameJa && !nameEn) return null;

  const brand = String(p.brands || 'Japanese Brand').split(',')[0].trim();
  const rawCategories = String(p.categories || '').toLowerCase();
  let category: ProductCategory =
    source === 'openbeautyfacts' ? 'cosmetics' : source === 'openproductsfacts' ? 'daily' : 'snacks';
  if (rawCategories.includes('beverage') || rawCategories.includes('drink') || rawCategories.includes('tea') || rawCategories.includes('coffee')) {
    category = 'beverages';
  } else if (rawCategories.includes('cosmetic') || rawCategories.includes('skin') || rawCategories.includes('shampoo') || rawCategories.includes('lotion')) {
    category = 'cosmetics';
  }

  const ingredientsJa = String(p.ingredients_text_ja || p.ingredients_text || '').trim();
  const rawIngredients = String(p.ingredients_text_en || p.ingredients_text || p.ingredients_text_ja || '').trim();
  const ingredients = rawIngredients
    ? rawIngredients
        .split(/[,、;・]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
        .slice(0, 25)
    : ['Ingredient list not provided upstream — tap Photo Label OCR to scan the packaging.'];

  const nut = p.nutriments as Record<string, unknown> | undefined;
  let nutrition: NutritionFacts | null = null;
  if (nut && (nut['energy-kcal_100g'] !== undefined || nut['energy-kcal_serving'] !== undefined)) {
    nutrition = {
      servingSize: nut['energy-kcal_serving'] !== undefined ? '1 serving' : '100g / 100mL',
      energyKcal: Number(nut['energy-kcal_serving'] ?? nut['energy-kcal_100g'] ?? 0),
      proteinG: Number(nut.proteins_serving ?? nut.proteins_100g ?? 0),
      fatG: Number(nut.fat_serving ?? nut.fat_100g ?? 0),
      carbsG: Number(nut.carbohydrates_serving ?? nut.carbohydrates_100g ?? 0),
      saltEquivalentG: Number(nut.salt_serving ?? nut.salt_100g ?? 0),
    };
  }

  const allergens = normalizeAllergens(p.allergens_tags);
  const dietaryTags: string[] = [];
  if (Array.isArray(p.labels_tags)) {
    for (const tag of p.labels_tags) {
      const clean = String(tag).replace(/^[a-z]{2}:/i, '').toLowerCase();
      if (clean.includes('vegan')) dietaryTags.push('Vegan');
      else if (clean.includes('vegetarian')) dietaryTags.push('Vegetarian Friendly');
      else if (clean.includes('gluten-free')) dietaryTags.push('Gluten-Free');
      else if (clean.includes('halal')) dietaryTags.push('Halal Certified');
    }
  }
  if (dietaryTags.length === 0) {
    dietaryTags.push(
      source === 'openbeautyfacts'
        ? 'Open Beauty Facts Verified'
        : source === 'openproductsfacts'
          ? 'Open Products Facts Verified'
          : 'Open Food Facts Verified'
    );
  }

  const netContents = String(p.quantity || '').trim();
  const imageUrl = String(p.image_front_url || p.image_url || '');

  return {
    barcode,
    originalNameJa: nameJa || nameEn,
    romajiName: nameEn,
    brand,
    manufacturerJa: brand,
    netContents,
    category,
    priceJpy: 0,
    imageUrl,
    ingredientsJa,
    allergens,
    dietaryTags: Array.from(new Set(dietaryTags)),
    nutrition,
    applicableStoreIds: ['don-quijote', 'matsumoto-kiyoshi', 'sundrug'],
    isOtcMedicine: false,
    source,
    baseTranslation: {
      title: netContents ? `${nameEn || nameJa} (${netContents})` : nameEn || nameJa,
      categoryName: category.charAt(0).toUpperCase() + category.slice(1),
      description: `Verified barcode product from ${source} (${brand}).`,
      keyFeatures: [
        `Brand: ${brand}`,
        `JAN / EAN Code: ${barcode}`,
        allergens.length > 0 ? `Detected allergens: ${allergens.join(', ')}` : 'Check packaging or run Label OCR to double-check allergens.',
      ],
      ingredients,
      instructions: 'Refer to packaging directions or run Photo Label OCR for detailed usage steps.',
      warnings: allergens.length > 0 ? [`ALLERGEN NOTICE: Contains ${allergens.join(', ')}.`] : [],
      translationSource: 'fallback',
    },
  };
}

async function lookupUpcItemDb(barcode: string): Promise<ExternalBarcodeResult | null> {
  const data = await fetchJsonWithTimeout(`https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(barcode)}`);
  if (!data || !Array.isArray(data.items) || data.items.length === 0) return null;
  const item = data.items[0] as Record<string, unknown>;
  const title = String(item.title || '').trim();
  if (!title) return null;

  const brand = String(item.brand || 'Global Brand').trim();
  const images = Array.isArray(item.images) ? item.images : [];
  const category = guessCategoryFromJapaneseText(`${title} ${String(item.category || '')}`);

  return {
    barcode,
    originalNameJa: title,
    romajiName: title,
    brand,
    manufacturerJa: brand,
    netContents: '',
    category,
    priceJpy: 0,
    imageUrl: String(images[0] || ''),
    ingredientsJa: '',
    allergens: [],
    dietaryTags: ['UPCitemdb Verified'],
    applicableStoreIds: ['don-quijote', 'bic-camera'],
    isOtcMedicine: false,
    source: 'upcitemdb',
    baseTranslation: {
      title,
      categoryName: String(item.category || category),
      description: String(item.description || `Discovered via UPCitemdb (${brand}).`),
      keyFeatures: [`Brand: ${brand}`, `Barcode: ${barcode}`],
      ingredients: ['Use Photo Label OCR on the packaging to extract Japanese ingredients.'],
      instructions: 'Refer to packaging directions or run Label OCR.',
      warnings: [],
      translationSource: 'fallback',
    },
  };
}

export async function lookupExternalBarcode(barcode: string): Promise<ExternalBarcodeResult | null> {
  const clean = barcode.trim();
  if (!/^\d{8,14}$/.test(clean)) return null;

  // Tier 1: Japanese commercial JAN APIs first (if keys configured)
  const fromYahoo = await lookupYahooJapanShopping(clean);
  if (fromYahoo) return fromYahoo;

  const fromRakuten = await lookupRakutenJapan(clean);
  if (fromRakuten) return fromRakuten;

  // Tier 2: Live US OpenFDA Direct UPC/NDC Drug Label API (ported from PharmaGlobe)
  const fdaProduct = await lookupOpenFdaByUpc(clean);
  if (fdaProduct) {
    return {
      barcode: clean,
      originalNameJa: fdaProduct.originalNameJa,
      romajiName: fdaProduct.romajiName,
      brand: fdaProduct.brand,
      manufacturerJa: fdaProduct.manufacturerJa,
      netContents: fdaProduct.netContents,
      originCountry: fdaProduct.originCountry,
      category: 'medicine',
      priceJpy: fdaProduct.priceJpy,
      imageUrl: fdaProduct.imageUrl,
      ingredientsJa: fdaProduct.ingredientsJa,
      allergens: fdaProduct.allergens,
      dietaryTags: fdaProduct.dietaryTags,
      nutrition: null,
      medicineDetails: fdaProduct.medicineDetails,
      applicableStoreIds: fdaProduct.applicableStoreIds,
      isOtcMedicine: true,
      otcClass: 'Class 2',
      shopLink: fdaProduct.shopLink,
      localPriceText: fdaProduct.localPriceText,
      source: 'openfda',
      baseTranslation: fdaProduct.translations.en!,
    };
  }

  // Tier 3: Open global/Japan barcode registries (free, zero keys)
  const fromFood = await lookupOpenFacts(clean, 'world.openfoodfacts.org', 'openfoodfacts');
  if (fromFood) return fromFood;

  const fromBeauty = await lookupOpenFacts(clean, 'world.openbeautyfacts.org', 'openbeautyfacts');
  if (fromBeauty) return fromBeauty;

  const fromProducts = await lookupOpenFacts(clean, 'world.openproductsfacts.org', 'openproductsfacts');
  if (fromProducts) return fromProducts;

  // Tier 4: UPCitemdb Global Registry + cross-enrichment with OpenFDA by resolved brand/title
  const fromUpc = await lookupUpcItemDb(clean);
  if (fromUpc) {
    if (fromUpc.category === 'medicine' || /pain|cold|allergy|tablet|capsule|mg|relief|tylenol|advil/i.test(fromUpc.romajiName)) {
      const fdaMatches = await searchOpenFdaByName(fromUpc.brand || fromUpc.romajiName, 1);
      if (fdaMatches.length > 0 && fdaMatches[0].medicineDetails) {
        fromUpc.category = 'medicine';
        fromUpc.isOtcMedicine = true;
        fromUpc.medicineDetails = fdaMatches[0].medicineDetails;
        fromUpc.dietaryTags = Array.from(new Set([...fromUpc.dietaryTags, 'OpenFDA Label Enriched']));
      }
    }
    return fromUpc;
  }

  return null;
}
