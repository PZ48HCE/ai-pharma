import fs from 'node:fs';
import path from 'node:path';
import type {
  OcrTranslationResult,
  Product,
  ProductCategory,
  ProductLocalizedContent,
  SupportedLanguage,
} from '../types.ts';

const LANGUAGE_FULL_NAMES: Record<SupportedLanguage, string> = {
  en: 'English',
  ne: 'Nepali (नेपाली)',
  ja: 'Japanese',
  hi: 'Hindi (हिन्दी)',
  'zh-TW': 'Traditional Chinese (Taiwan)',
  'zh-CN': 'Simplified Chinese',
  ko: 'Korean',
  th: 'Thai',
  vi: 'Vietnamese',
  fr: 'French (Français)',
  es: 'Spanish (Español)',
  de: 'German (Deutsch)',
};

const GOOGLE_TL_MAP: Record<SupportedLanguage, string> = {
  en: 'en',
  ne: 'ne',
  ja: 'ja',
  hi: 'hi',
  'zh-TW': 'zh-TW',
  'zh-CN': 'zh-CN',
  ko: 'ko',
  th: 'th',
  vi: 'vi',
  fr: 'fr',
  es: 'es',
  de: 'de',
};

interface DictionaryTerm {
  jaPatterns: string[];
  en: string;
  allergen?: string;
  dietaryWarning?: string;
  otc?: boolean;
}

const JP_PACKAGING_DICTIONARY: DictionaryTerm[] = [
  { jaPatterns: ['小麦', '小麦粉'], en: 'Wheat / Wheat Flour', allergen: 'Wheat (Gluten)' },
  { jaPatterns: ['乳成分', '全粉乳', '脱脂粉乳', '牛乳', '乳糖', 'クリーム', 'バター'], en: 'Milk / Dairy', allergen: 'Milk / Dairy' },
  { jaPatterns: ['卵', '鶏卵', '卵白'], en: 'Egg', allergen: 'Egg' },
  { jaPatterns: ['大豆', '大豆由来', 'レシチン'], en: 'Soy / Soy Lecithin', allergen: 'Soy' },
  { jaPatterns: ['落花生', 'ピーナッツ'], en: 'Peanut', allergen: 'Peanut' },
  { jaPatterns: ['そば', '蕎麦'], en: 'Buckwheat', allergen: 'Buckwheat' },
  { jaPatterns: ['えび', 'エビ', '海老'], en: 'Shrimp / Shellfish', allergen: 'Shellfish' },
  { jaPatterns: ['かに', 'カニ', '蟹'], en: 'Crab / Shellfish', allergen: 'Shellfish' },
  { jaPatterns: ['ごま', 'ゴマ', '胡麻'], en: 'Sesame', allergen: 'Sesame' },
  { jaPatterns: ['くるみ', 'アーモンド', 'カシューナッツ'], en: 'Tree Nuts', allergen: 'Tree Nuts' },
  { jaPatterns: ['豚肉', '豚由来', 'ポーク', 'ラード'], en: 'Pork-derived ingredient', dietaryWarning: 'Contains Pork (Not Halal / Not Vegetarian)' },
  { jaPatterns: ['ゼラチン'], en: 'Gelatin (often pork/beef derived)', dietaryWarning: 'Contains Gelatin (Verify Halal/Vegetarian status)' },
  { jaPatterns: ['牛肉', 'ビーフ'], en: 'Beef', dietaryWarning: 'Contains Beef' },
  { jaPatterns: ['鶏肉', 'チキン'], en: 'Chicken', dietaryWarning: 'Contains Chicken' },
  { jaPatterns: ['酒精', '洋酒', 'アルコール', 'エタノール'], en: 'Alcohol / Ethanol', dietaryWarning: 'Contains Alcohol / Ethanol' },
  { jaPatterns: ['砂糖', '糖類'], en: 'Sugar' },
  { jaPatterns: ['植物油脂', '植物油'], en: 'Vegetable Oil' },
  { jaPatterns: ['ココアバター', 'カカオマス'], en: 'Cocoa Butter / Cacao Mass' },
  { jaPatterns: ['抹茶', '緑茶'], en: 'Matcha / Green Tea' },
  { jaPatterns: ['食塩', '塩'], en: 'Salt' },
  { jaPatterns: ['ビタミンC', '酸化防止剤(V.C)'], en: 'Vitamin C (Antioxidant)' },
  { jaPatterns: ['水', '精製水'], en: 'Water (Aqua)' },
  { jaPatterns: ['グリセリン'], en: 'Glycerin' },
  { jaPatterns: ['ヒアルロン酸', 'ヒアルロン酸Na'], en: 'Hyaluronic Acid (Sodium Hyaluronate)' },
  { jaPatterns: ['セラミド'], en: 'Ceramide' },
  { jaPatterns: ['コラーゲン'], en: 'Collagen' },
  { jaPatterns: ['スクワラン'], en: 'Squalane' },
  { jaPatterns: ['香料'], en: 'Fragrance (Parfum)' },
  { jaPatterns: ['無香料'], en: 'Fragrance-Free' },
  { jaPatterns: ['無着色'], en: 'Colorant-Free' },
  { jaPatterns: ['イブプロフェン'], en: 'Ibuprofen (Analgesic)', otc: true },
  { jaPatterns: ['アセトアミノフェン'], en: 'Acetaminophen / Paracetamol', otc: true },
  { jaPatterns: ['無水カフェイン'], en: 'Anhydrous Caffeine', otc: true },
  { jaPatterns: ['酸化マグネシウム'], en: 'Magnesium Oxide (Stomach buffer)', otc: true },
  { jaPatterns: ['第1類医薬品', '第2類医薬品', '指定第2類医薬品', '第3類医薬品'], en: 'Japanese OTC Pharmaceutical Classification', otc: true },
  { jaPatterns: ['15才以上', '15歳以上'], en: 'Adults 15 years and older', otc: true },
  { jaPatterns: ['15才未満', '15歳未満'], en: 'Not for children under 15', otc: true },
];

export function loadLocalEnv(rootDir: string): void {
  const envPath = path.join(rootDir, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

export class TranslationService {
  get isGeminiEnabled(): boolean {
    return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
  }

  private get geminiModel(): string {
    return process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  }

  private async callGeminiJson<T>(
    parts: Array<Record<string, unknown>>,
    overrideApiKey?: string
  ): Promise<T | null> {
    const apiKey = (overrideApiKey || process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey.length < 10) return null;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.geminiModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);

    try {
      const res = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) return null;
      return JSON.parse(text) as T;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  private async translateViaGoogleFree(text: string, targetLanguage: SupportedLanguage): Promise<string | null> {
    const clean = text.trim();
    if (!clean || targetLanguage === 'en') return null;
    const tl = GOOGLE_TL_MAP[targetLanguage] || 'en';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(clean.slice(0, 800))}`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const data = (await res.json()) as unknown[];
      if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
      const translated = (data[0] as unknown[][])
        .map((chunk) => (Array.isArray(chunk) ? String(chunk[0] || '') : ''))
        .join('')
        .trim();
      return translated || null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async translateProduct(
    product: Product,
    targetLanguage: SupportedLanguage,
    overrideApiKey?: string
  ): Promise<ProductLocalizedContent> {
    const existing = product.translations[targetLanguage];
    if (existing) return existing;

    const baseContent =
      product.translations.en ||
      product.translations.ja ||
      Object.values(product.translations)[0] || {
        title: product.originalNameJa || product.romajiName,
        categoryName: product.category,
        description: `${product.brand} ${product.originalNameJa}`,
        keyFeatures: [],
        ingredients: [],
        instructions: '',
        warnings: [],
      };

    if (this.isGeminiEnabled || (overrideApiKey && overrideApiKey.trim().length > 10)) {
      const langName = LANGUAGE_FULL_NAMES[targetLanguage];
      const prompt = `You are AI Pharma's global pharmacy & Japanese retail localization specialist.
Translate and localize this product into natural ${langName} (${targetLanguage}) for international travelers.
Return ONLY valid JSON matching this exact schema:
{
  "title": "string",
  "categoryName": "string",
  "description": "string (2-3 helpful sentences)",
  "keyFeatures": ["string", "string", "string"],
  "ingredients": ["string"],
  "instructions": "string",
  "warnings": ["string"]
}

Source product:
- Original Name: ${product.originalNameJa}
- Origin Country: ${product.originCountry}
- Brand: ${product.brand}
- Category: ${product.category}
- Allergens: ${product.allergens.join(', ') || 'None known'}
- Base Content JSON: ${JSON.stringify(baseContent)}`;

      const aiResult = await this.callGeminiJson<ProductLocalizedContent>([{ text: prompt }], overrideApiKey);
      if (aiResult && aiResult.title) {
        return {
          title: aiResult.title,
          categoryName: aiResult.categoryName || baseContent.categoryName,
          description: aiResult.description || baseContent.description,
          keyFeatures: Array.isArray(aiResult.keyFeatures) ? aiResult.keyFeatures : baseContent.keyFeatures,
          ingredients: Array.isArray(aiResult.ingredients) ? aiResult.ingredients : baseContent.ingredients,
          instructions: aiResult.instructions || baseContent.instructions,
          warnings: Array.isArray(aiResult.warnings) ? aiResult.warnings : baseContent.warnings,
          translationSource: 'gemini',
        };
      }
    }

    // Zero-key Google Translate fallback (ported from PharmaGlobe) when online
    const enableLiveTranslate = process.env.DISABLE_LIVE_TRANSLATE !== '1';
    if (enableLiveTranslate && targetLanguage !== 'en') {
      const [gTitle, gDesc, gInst] = await Promise.all([
        this.translateViaGoogleFree(baseContent.title, targetLanguage),
        this.translateViaGoogleFree(baseContent.description, targetLanguage),
        baseContent.instructions ? this.translateViaGoogleFree(baseContent.instructions, targetLanguage) : Promise.resolve(null),
      ]);
      if (gDesc) {
        return {
          title: gTitle || baseContent.title,
          categoryName: baseContent.categoryName,
          description: gDesc,
          keyFeatures: baseContent.keyFeatures,
          ingredients: baseContent.ingredients.map((ing) => this.translateIngredientTerm(ing)),
          instructions: gInst || baseContent.instructions,
          warnings: baseContent.warnings,
          translationSource: 'fallback',
        };
      }
    }

    // Structured offline fallback when GEMINI_API_KEY is not configured and offline
    const langTag = LANGUAGE_FULL_NAMES[targetLanguage];
    return {
      title: baseContent.title,
      categoryName: baseContent.categoryName,
      description:
        targetLanguage === 'en'
          ? baseContent.description
          : `[${langTag} Auto-Preview] ${baseContent.description}`,
      keyFeatures: baseContent.keyFeatures,
      ingredients: baseContent.ingredients.map((ing) => this.translateIngredientTerm(ing)),
      instructions: baseContent.instructions,
      warnings: baseContent.warnings,
      translationSource: 'fallback',
    };
  }

  async analyzeLabelOcr(input: {
    imageBase64?: string;
    mimeType?: string;
    labelTextJa?: string;
    targetLanguage: SupportedLanguage;
  }): Promise<OcrTranslationResult> {
    const targetLanguage = input.targetLanguage || 'en';
    const langName = LANGUAGE_FULL_NAMES[targetLanguage];

    // 1. If Gemini API key is present, perform real multimodal Vision OCR + structured localization
    if (this.isGeminiEnabled && (input.imageBase64 || input.labelTextJa)) {
      const parts: Array<Record<string, unknown>> = [
        {
          text: `You are Payke's Japanese product label OCR & translation engine.
Inspect the provided Japanese product label image and/or text. Extract the Japanese text and translate all details cleanly into ${langName} (${targetLanguage}).
Pay special attention to Japanese allergens (Wheat/Gluten, Milk/Dairy, Egg, Soy, Peanut, Tree Nuts, Buckwheat, Sesame, Shellfish), Pork/Gelatin, Alcohol, and OTC medicine dosage/age warnings.
Return ONLY valid JSON matching:
{
  "detectedTextJa": "raw extracted Japanese text",
  "productName": "localized product name",
  "brand": "brand name if visible",
  "category": "cosmetics" | "snacks" | "medicine" | "beverages" | "daily",
  "description": "helpful summary for a shopper",
  "ingredients": ["translated ingredient 1", "translated ingredient 2"],
  "detectedAllergens": ["Milk / Dairy", "Wheat (Gluten)", ...],
  "dietaryNotes": ["Pork-Free", "Contains Alcohol", ...],
  "instructions": "translated usage or dosage instructions",
  "warnings": ["important safety or allergen warnings"],
  "confidence": 0.92
}`,
        },
      ];

      if (input.labelTextJa) {
        parts.push({ text: `Label text:\n${input.labelTextJa}` });
      }
      if (input.imageBase64) {
        const cleanBase64 = input.imageBase64.replace(/^data:[^;]+;base64,/, '');
        parts.push({
          inlineData: {
            mimeType: input.mimeType || 'image/jpeg',
            data: cleanBase64,
          },
        });
      }

      const aiResult = await this.callGeminiJson<Omit<OcrTranslationResult, 'targetLanguage' | 'engine'>>(parts);
      if (aiResult && aiResult.productName) {
        return {
          detectedTextJa: aiResult.detectedTextJa || input.labelTextJa || '',
          productName: aiResult.productName,
          brand: aiResult.brand,
          category: (['cosmetics', 'snacks', 'medicine', 'beverages', 'daily'].includes(aiResult.category)
            ? aiResult.category
            : 'daily') as ProductCategory,
          description: aiResult.description || '',
          ingredients: Array.isArray(aiResult.ingredients) ? aiResult.ingredients : [],
          detectedAllergens: Array.isArray(aiResult.detectedAllergens) ? aiResult.detectedAllergens : [],
          dietaryNotes: Array.isArray(aiResult.dietaryNotes) ? aiResult.dietaryNotes : [],
          instructions: aiResult.instructions || '',
          warnings: Array.isArray(aiResult.warnings) ? aiResult.warnings : [],
          targetLanguage,
          engine: 'gemini',
          confidence: typeof aiResult.confidence === 'number' ? aiResult.confidence : 0.9,
        };
      }
    }

    // 2. Smart Japanese Packaging Dictionary Fallback (works offline / without API key)
    const rawText = (input.labelTextJa || '').trim();
    const effectiveText =
      rawText ||
      '原材料名：砂糖、小麦粉、全粉乳、抹茶、ココアバター、植物油脂、大豆由来レシチン、香料（写真OCRをフル活用するには .env に GEMINI_API_KEY を設定してください）';

    const detectedAllergens = new Set<string>();
    const dietaryNotes = new Set<string>();
    const translatedIngredients: string[] = [];
    let isMedicine = false;
    let isCosmetics = false;

    for (const term of JP_PACKAGING_DICTIONARY) {
      const matched = term.jaPatterns.some((pat) => effectiveText.includes(pat));
      if (matched) {
        translatedIngredients.push(`${term.en} (${term.jaPatterns[0]})`);
        if (term.allergen) detectedAllergens.add(term.allergen);
        if (term.dietaryWarning) dietaryNotes.add(term.dietaryWarning);
        if (term.otc) isMedicine = true;
        if (['ヒアルロン酸', 'グリセリン', 'セラミド', 'スクワラン', '洗顔'].some((k) => term.jaPatterns.includes(k))) {
          isCosmetics = true;
        }
      }
    }

    if (!dietaryNotes.size) {
      dietaryNotes.add('No pork, gelatin, or alcohol keywords detected in supplied text');
    }

    let category: ProductCategory = 'snacks';
    if (isMedicine) category = 'medicine';
    else if (isCosmetics) category = 'cosmetics';
    else if (effectiveText.includes('緑茶') || effectiveText.includes('飲料')) category = 'beverages';

    const firstLine = effectiveText.split(/\r?\n/)[0].slice(0, 60);
    const warnings: string[] = [];
    if (detectedAllergens.size > 0) {
      warnings.push(`Detected Allergens: ${Array.from(detectedAllergens).join(', ')}.`);
    }
    if (isMedicine) {
      warnings.push('Japanese OTC Medicine detected — check age cutoff (often 15+) and dosage carefully.');
    }
    if (input.imageBase64 && !this.isGeminiEnabled) {
      warnings.push(
        'Image received! To enable full multimodal camera OCR on arbitrary photos, add GEMINI_API_KEY in .env and restart the backend.'
      );
    }

    return {
      detectedTextJa: effectiveText,
      productName: rawText ? `Label Scan (${firstLine})` : 'Sample Japanese Label Analysis (No GEMINI_API_KEY set)',
      category,
      description: `Analyzed Japanese label using built-in Payke ingredient & allergen parser (${LANGUAGE_FULL_NAMES[targetLanguage]} view). Found ${translatedIngredients.length} recognized Japanese label terms.`,
      ingredients:
        translatedIngredients.length > 0
          ? translatedIngredients
          : ['No standard Japanese ingredient keywords matched — paste the 原材料名 (ingredients) block or configure GEMINI_API_KEY for full AI translation.'],
      detectedAllergens: Array.from(detectedAllergens),
      dietaryNotes: Array.from(dietaryNotes),
      instructions: isMedicine
        ? 'Follow Japanese OTC dosage intervals strictly (typically after meals with water).'
        : 'Store in a cool, dry place away from direct sunlight.',
      warnings,
      targetLanguage,
      engine: 'dictionary-fallback',
      confidence: rawText ? 0.78 : 0.55,
    };
  }

  private translateIngredientTerm(raw: string): string {
    for (const term of JP_PACKAGING_DICTIONARY) {
      if (term.jaPatterns.some((p) => raw.includes(p))) {
        return `${term.en} (${raw})`;
      }
    }
    return raw;
  }
}
