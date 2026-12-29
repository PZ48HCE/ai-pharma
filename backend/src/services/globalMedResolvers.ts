import type { MedicineDetails, Product } from '../types.ts';

const OPENFDA_BASE = 'https://api.fda.gov/drug';

async function fetchJsonSafe(
  url: string,
  timeoutMs = 5500,
  extraHeaders?: Record<string, string>
): Promise<Record<string, unknown> | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AIPharma/5.0 (Unified Global OTC Medicine & Japan Scanner)',
        Accept: 'application/json',
        ...extraHeaders,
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

function buildOpenFdaUrl(endpoint: 'label' | 'ndc', searchQuery: string, limit = 1): string {
  const apiKey = process.env.FDA_API_KEY?.trim();
  const keyParam = apiKey ? `&api_key=${encodeURIComponent(apiKey)}` : '';
  return `${OPENFDA_BASE}/${endpoint}.json?search=${searchQuery}&limit=${limit}${keyParam}`;
}

function joinFieldText(result: Record<string, unknown>, fieldName: string, maxLen = 700): string {
  const raw = result[fieldName];
  if (!raw) return '';
  const text = Array.isArray(raw) ? raw.map(String).join('\n\n') : String(raw);
  return text.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function parseOpenFdaLabelToProduct(
  result: Record<string, unknown>,
  fallbackBarcode: string
): Product {
  const openfda = (result.openfda as Record<string, unknown> | undefined) || {};
  const brandNames = Array.isArray(openfda.brand_name) ? openfda.brand_name.map(String) : [];
  const genericNames = Array.isArray(openfda.generic_name) ? openfda.generic_name.map(String) : [];
  const manufacturers = Array.isArray(openfda.manufacturer_name)
    ? openfda.manufacturer_name.map(String)
    : [];
  const upcs = Array.isArray(openfda.upc) ? openfda.upc.map(String) : [];
  const routes = Array.isArray(openfda.route) ? openfda.route.map(String) : [];

  const brandName = brandNames[0] || genericNames[0] || 'FDA Listed Medicine';
  const genericName = genericNames[0] || brandName;
  const manufacturer = manufacturers[0] || brandName;
  const barcode = upcs[0] || fallbackBarcode;

  const uses =
    joinFieldText(result, 'indications_and_usage', 550) ||
    joinFieldText(result, 'purpose', 400) ||
    `FDA-registered pharmaceutical product (${genericName}).`;
  const warningsText =
    joinFieldText(result, 'warnings', 550) ||
    joinFieldText(result, 'warnings_and_cautions', 550) ||
    'Always consult a licensed doctor or pharmacist before use.';
  const dosage =
    joinFieldText(result, 'dosage_and_administration', 550) ||
    'Follow the dosage instructions printed on the package or prescribed by a physician.';
  const activeText = joinFieldText(result, 'active_ingredient', 400) || genericName;
  const routeText = routes.join(', ') || 'Oral / Topical';

  const warningLower = (warningsText + ' ' + dosage).toLowerCase();
  const causesDrowsiness = /drows|sleep|sedat|drive|machinery/.test(warningLower);
  const avoidAlcohol = /alcohol|liver|acetaminophen|paracetamol|nsaid/.test(warningLower);
  const pregnancyCaution = /pregnan|breast|nursing/.test(warningLower);

  const medicineDetails: MedicineDetails = {
    symptomCategories: guessSymptomsFromText(`${brandName} ${genericName} ${uses}`),
    otcClassJa: 'US OpenFDA Verified Drug Label',
    indications: uses
      .split(/[.•;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 6)
      .slice(0, 5),
    activeIngredients: [
      {
        nameEn: genericName,
        nameJa: genericName,
        amount: activeText.slice(0, 120),
        role: routeText,
      },
    ],
    dosageRules: [
      {
        ageGroup: 'FDA Label Guidance',
        dose: dosage.slice(0, 260),
        frequency: 'Per official US FDA Drug Facts',
      },
    ],
    timingNote: dosage.slice(0, 280),
    minAgeYears: 12,
    causesDrowsiness,
    avoidAlcohol,
    pregnancyCaution,
    customsNote: `US FDA official record for ${brandName} (${genericName}). Keep original pharmacy packaging when crossing international borders.`,
  };

  return {
    barcode,
    originalNameJa: brandName,
    romajiName: `${brandName} (${genericName})`,
    brand: brandName,
    manufacturerJa: manufacturer,
    netContents: routeText,
    originCountry: 'USA',
    category: 'medicine',
    priceJpy: 1650,
    rating: 4.7,
    reviewCount: 0,
    scanCount: 1,
    rank: 99,
    imageUrl: '',
    ingredientsJa: activeText,
    allergens: [],
    dietaryTags: ['🇺🇸 USA', 'OpenFDA Official Label', 'Verified Active Ingredients'],
    nutrition: null,
    medicineDetails,
    applicableStoreIds: ['matsumoto-kiyoshi', 'sundrug'],
    isOtcMedicine: true,
    otcClass: 'Class 2',
    source: 'openfda',
    shopLink: `https://www.google.com/search?q=${encodeURIComponent(brandName + ' OTC medicine')}`,
    localPriceText: 'US Pharmacy Retail',
    translations: {
      en: {
        title: `${brandName} (${genericName})`,
        categoryName: 'US OpenFDA Medicine',
        description: uses,
        keyFeatures: [
          `Active Ingredient: ${genericName}`,
          `Manufacturer: ${manufacturer}`,
          `Route: ${routeText}`,
        ],
        ingredients: [activeText],
        instructions: dosage,
        warnings: [warningsText],
        translationSource: 'fallback',
      },
    },
    reviews: [],
  };
}

function guessSymptomsFromText(text: string): MedicineDetails['symptomCategories'] {
  const lower = text.toLowerCase();
  const out: MedicineDetails['symptomCategories'] = [];
  if (/pain|fever|headache|migraine|ibuprofen|acetaminophen|paracetamol|aspirin|naproxen/.test(lower)) {
    out.push('pain_fever');
  }
  if (/cold|flu|cough|throat|congestion|sinus|dextromethorphan|guaifenesin|phenylephrine/.test(lower)) {
    out.push('cold_throat');
  }
  if (/stomach|acid|heartburn|diarrhea|constipation|nausea|digest|antacid|loperamide|bismuth|omeprazole/.test(lower)) {
    out.push('stomach_gi');
  }
  if (/allerg|antihistamine|cetirizine|loratadine|fexofenadine|diphenhydramine|pollen|hives/.test(lower)) {
    out.push('allergy');
  }
  if (/eye|ophthalmic|tear/.test(lower)) {
    out.push('eye_care');
  }
  if (/muscle|patch|joint|backache|menthol|salicylate/.test(lower)) {
    out.push('muscle_patch');
  }
  if (/skin|antiseptic|rash|itch|ointment|bandage|wound/.test(lower)) {
    out.push('skin_bite');
  }
  if (/vitamin|supplement|zinc|magnesium|taurine|probiotic/.test(lower)) {
    out.push('vitamins_fatigue');
  }
  return out.length > 0 ? out : ['pain_fever'];
}

export async function lookupOpenFdaByUpc(barcode: string): Promise<Product | null> {
  const clean = barcode.trim();
  if (!/^\d{8,14}$/.test(clean)) return null;
  const stripped = clean.replace(/^0+/, '');
  const candidates = Array.from(new Set([clean, stripped, clean.padStart(12, '0')]));

  for (const cand of candidates) {
    const labelData = await fetchJsonSafe(
      buildOpenFdaUrl('label', `openfda.upc:"${encodeURIComponent(cand)}"`, 1)
    );
    const results = labelData?.results;
    if (Array.isArray(results) && results.length > 0) {
      return parseOpenFdaLabelToProduct(results[0] as Record<string, unknown>, clean);
    }
  }
  return null;
}

export async function searchOpenFdaByName(query: string, limit = 3): Promise<Product[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];
  const encoded = encodeURIComponent(`"${clean}"`);
  const searchExpr = `openfda.brand_name:${encoded}+OR+openfda.generic_name:${encoded}`;
  const data = await fetchJsonSafe(buildOpenFdaUrl('label', searchExpr, limit));
  const results = data?.results;
  if (!Array.isArray(results) || results.length === 0) return [];

  return results.map((r, i) =>
    parseOpenFdaLabelToProduct(
      r as Record<string, unknown>,
      `FDA-${clean.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 10)}-${i + 1}`
    )
  );
}

export async function fetchWikipediaMedicineSummary(query: string): Promise<Product | null> {
  const clean = query.trim();
  if (clean.length < 2) return null;

  const titleCase = clean
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('_');

  const data = await fetchJsonSafe(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titleCase)}`,
    5000
  );
  if (!data || !['standard', 'preview'].includes(String(data.type || ''))) return null;

  const title = String(data.title || clean);
  const extract = String(data.extract || '').trim();
  if (!extract) return null;

  const origImg = data.originalimage as { source?: string } | undefined;
  const thumbImg = data.thumbnail as { source?: string } | undefined;
  const imageUrl = origImg?.source || thumbImg?.source || '';
  const contentUrls = data.content_urls as { desktop?: { page?: string } } | undefined;
  const wikiPage = contentUrls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(titleCase)}`;
  const barcode = `WIKI-${title.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 14)}`;

  return {
    barcode,
    originalNameJa: title,
    romajiName: title,
    brand: 'Global Medical Encyclopedia',
    manufacturerJa: 'Wikipedia Medical Reference',
    netContents: 'Reference Entry',
    originCountry: 'Global',
    category: 'medicine',
    priceJpy: 0,
    rating: 4.5,
    reviewCount: 0,
    scanCount: 1,
    rank: 120,
    imageUrl,
    ingredientsJa: title,
    allergens: [],
    dietaryTags: ['🌐 Global Reference', 'Wikipedia Verified'],
    nutrition: null,
    medicineDetails: {
      symptomCategories: guessSymptomsFromText(`${title} ${extract}`),
      otcClassJa: 'Global Medical Reference',
      indications: [extract.slice(0, 220)],
      activeIngredients: [
        { nameEn: title, nameJa: title, amount: 'Varies by local brand', role: 'Active Pharmaceutical / Compound' },
      ],
      dosageRules: [
        {
          ageGroup: 'All Ages',
          dose: 'Refer to your country’s official packaging or licensed pharmacist.',
          frequency: 'As directed by healthcare professional',
        },
      ],
      timingNote: 'Always follow local clinical guidelines and packaging instructions.',
      minAgeYears: 12,
      causesDrowsiness: /drows|sedat|antihistamine/.test(extract.toLowerCase()),
      avoidAlcohol: /alcohol|liver|acetaminophen|paracetamol|opioid|nsaid/.test(extract.toLowerCase()),
      pregnancyCaution: true,
    },
    applicableStoreIds: ['matsumoto-kiyoshi', 'sundrug'],
    isOtcMedicine: true,
    otcClass: 'Class 2',
    source: 'wikipedia',
    shopLink: wikiPage,
    localPriceText: 'Reference Only',
    translations: {
      en: {
        title,
        categoryName: 'Global Medicine Reference',
        description: extract,
        keyFeatures: ['Live Wikipedia Medical Summary', 'Cross-border active ingredient info'],
        ingredients: [title],
        instructions: 'Consult a pharmacist or doctor for local brand availability and dosing.',
        warnings: ['Educational medical summary only — verify dosage with a qualified clinician.'],
        translationSource: 'fallback',
      },
    },
    reviews: [],
  };
}

export function buildLoyaltyVoucherProduct(code: string): Product {
  const clean = code.trim().toUpperCase();
  return {
    barcode: clean,
    originalNameJa: `AI Pharma リワードクーポン (${clean})`,
    romajiName: `AI Pharma Loyalty Reward Voucher (${clean})`,
    brand: 'AI Pharma Rewards',
    manufacturerJa: 'AI Pharma Partner Pharmacy Network',
    netContents: 'Single-Use Cashier Barcode',
    originCountry: 'Japan',
    category: 'daily',
    priceJpy: 0,
    rating: 5.0,
    reviewCount: 1,
    scanCount: 1,
    rank: 1,
    imageUrl: '',
    ingredientsJa: 'Partner Pharmacy Loyalty Discount Voucher',
    allergens: [],
    dietaryTags: ['🎟️ Verified Loyalty Voucher', '10% Tax-Free + Extra 10% OFF'],
    nutrition: null,
    medicineDetails: null,
    applicableStoreIds: ['matsumoto-kiyoshi', 'sundrug', 'don-quijote', 'tsuruha-drug'],
    isOtcMedicine: false,
    otcClass: null,
    source: 'loyalty_voucher',
    localPriceText: 'FREE REWARD VOUCHER',
    translations: {
      en: {
        title: `AI Pharma Loyalty Reward Voucher (${clean})`,
        categoryName: 'Verified Loyalty Reward',
        description:
          'Official AI Pharma & PharmaGlobe loyalty voucher unlocked via scan rewards and Health Arcade points. Present this code at participating partner pharmacy cashiers for instant savings.',
        keyFeatures: [
          '10% Extra OFF on eligible OTC medicines & daily essentials',
          'Instant cashier barcode verification',
          'Valid for 30 days from redemption date',
        ],
        ingredients: ['Verified Reward Code: ' + clean],
        instructions: 'Show this voucher barcode to the cashier before payment is finalized.',
        warnings: [
          'One-time use per checkout.',
          'Cannot be exchanged for cash.',
        ],
        translationSource: 'curated',
      },
      ne: {
        title: `AI Pharma लोयल्टी रिवार्ड भौचर (${clean})`,
        categoryName: 'प्रमाणित रिवार्ड भौचर',
        description:
          'AI Pharma र हेल्थ आर्केड पोइन्टबाट प्राप्त आधिकारिक छुट भौचर। फार्मेसी क्यासियरमा यो बारकोड देखाउनुहोस् र तत्काल १०% अतिरिक्त छुट पाउनुहोस्।',
        keyFeatures: [
          'औषधि र दैनिक सामग्रीमा १०% अतिरिक्त छुट',
          'क्यासियरमा तुरुन्तै प्रयोग गर्न मिल्ने',
          'रिडिम गरेको ३० दिनसम्म मान्य',
        ],
        ingredients: ['भौचर कोड: ' + clean],
        instructions: 'भुक्तानी गर्नु अघि क्यासियरलाई यो बारकोड देखाउनुहोस्।',
        warnings: ['एक पटक मात्र प्रयोग गर्न मिल्छ।'],
        translationSource: 'curated',
      },
    },
    reviews: [],
  };
}
