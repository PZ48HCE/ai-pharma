import type { Product, SupportedLanguage } from '../types.ts';

const LANG_NAMES: Record<SupportedLanguage, string> = {
  en: 'English',
  ne: 'Nepali (नेपाली)',
  ja: 'Japanese',
  hi: 'Hindi (हिन्दी)',
  'zh-TW': 'Traditional Chinese',
  'zh-CN': 'Simplified Chinese',
  ko: 'Korean',
  th: 'Thai',
  vi: 'Vietnamese',
  fr: 'French',
  es: 'Spanish',
  de: 'German',
};

export interface PharmaAnswer {
  answer: string;
  safetyHighlights: string[];
  suggestedBarcodes?: string[];
  disclaimer: string;
  engine: 'gemini' | 'pharma-rules';
}

export class PharmaAdvisorService {
  private resolveApiKey(overrideKey?: string): string | undefined {
    const k = (overrideKey || process.env.GEMINI_API_KEY || '').trim();
    return k && k.length > 10 ? k : undefined;
  }

  private get model(): string {
    return process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  }

  async answerQuestion(input: {
    product: Product;
    question: string;
    targetLanguage: SupportedLanguage;
    userAllergens?: string[];
    overrideApiKey?: string;
  }): Promise<PharmaAnswer> {
    const { product, question, targetLanguage, userAllergens = [], overrideApiKey } = input;
    const disclaimer =
      'AI Pharma educational guidance based on verified retail packaging — always consult a licensed pharmacist (薬剤師) or physician for personal medical advice.';
    const apiKey = this.resolveApiKey(overrideApiKey);

    if (apiKey) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 14000);
        try {
          const prompt = `You are AI Pharma, a cautious global OTC pharmacy and Japanese food allergen assistant.
Answer the shopper's question accurately in ${LANG_NAMES[targetLanguage]} (${targetLanguage}) based ONLY on the product's verified packaging data below. Never hallucinate dosages or minimum age limits. Be concise, clear, and safety-first.
Return ONLY valid JSON:
{
  "answer": "clear 2-4 sentence answer",
  "safetyHighlights": ["short safety bullet 1", "short safety bullet 2"]
}

Product: ${product.originalNameJa} (${product.brand}, Origin: ${product.originCountry})
Category: ${product.category}
OTC Class: ${product.otcClass || 'Non-medicine'}
Ingredients: ${product.ingredientsJa}
Allergens: ${product.allergens.join(', ') || 'None'}
User Allergen Shield: ${userAllergens.join(', ') || 'None'}
Medicine Details: ${JSON.stringify(product.medicineDetails || null)}
Shopper Question: ${question}`;

          const res = await fetch(url, {
            method: 'POST',
            signal: controller.signal,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
            };
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              const parsed = JSON.parse(text) as { answer?: string; safetyHighlights?: string[] };
              if (parsed.answer) {
                return {
                  answer: parsed.answer,
                  safetyHighlights: Array.isArray(parsed.safetyHighlights) ? parsed.safetyHighlights : [],
                  disclaimer,
                  engine: 'gemini',
                };
              }
            }
          }
        } finally {
          clearTimeout(timer);
        }
      } catch {
        // Fall through to deterministic AI Pharma clinical rule engine
      }
    }

    // Deterministic AI Pharma Clinical & Allergen Knowledge Engine
    const q = question.toLowerCase();
    const med = product.medicineDetails;
    const tr = product.translations[targetLanguage] || product.translations.en;
    const highlights: string[] = [];
    const parts: string[] = [];

    const personalMatches = product.allergens.filter((al) =>
      userAllergens.some((ua) => al.toLowerCase().includes(ua.toLowerCase()) || ua.toLowerCase().includes(al.toLowerCase()))
    );
    if (personalMatches.length > 0) {
      highlights.push(`⚠️ Personal Allergy Conflict: Contains ${personalMatches.join(', ')}`);
    }

    if (med) {
      highlights.push(`OTC Classification: ${med.otcClassJa} (${product.otcClass || 'OTC'})`);
      if (med.minAgeYears > 0) highlights.push(`Minimum Age: ${med.minAgeYears}+ years`);
      if (med.causesDrowsiness) highlights.push('🚗 May cause drowsiness — do NOT drive');
      if (med.avoidAlcohol) highlights.push('🍷 Avoid alcohol while using');

      if (/child|kid|age|year|baby|old|小児|子供|歲|岁|어린이|เด็ก|trẻ|बच्चा|उमेर/.test(q)) {
        const ageSummary = med.dosageRules.map((r) => `${r.ageGroup}: ${r.dose} (${r.frequency})`).join(' | ');
        parts.push(
          med.minAgeYears > 0
            ? `Minimum labeled age for ${product.originalNameJa} is ${med.minAgeYears} years old. Verified dosage breakdown — ${ageSummary}.`
            : `This product may be used across age groups according to the package schedule: ${ageSummary}.`
        );
      } else if (/drows|sleep|drive|car|運転|眠気|嗜睡|졸음|ง่วง|buồn ngủ|निद्रा/.test(q)) {
        parts.push(
          med.causesDrowsiness
            ? `YES — ${product.originalNameJa} can cause drowsiness. Do NOT drive vehicles or operate machinery after taking it.`
            : `No sedating antihistamine or drowsy sleep agent is listed among the primary active ingredients of ${product.originalNameJa}. Still monitor how you feel.`
        );
      } else if (/alcohol|drink|empty|stomach|meal|food|食後|空腹|飲酒|酒|मदिरा|खाली पेट/.test(q)) {
        parts.push(
          `Timing guidance: ${med.timingNote}. ${
            med.avoidAlcohol
              ? 'Avoid consuming alcoholic beverages before or after taking this medication.'
              : 'No direct alcohol prohibition is listed, though taking medicines with plain water is always recommended.'
          }`
        );
      } else if (/custom|airport|bring|flight|country|korea|usa|nepal|税関|海關|반입/.test(q)) {
        parts.push(
          med.customsNote ||
            `Keep ${product.originalNameJa} in its original sealed retail box with the ingredient sheet intact when traveling through international customs.`
        );
      } else if (/pregnan|breast|nursing|妊娠|授乳|懷孕|임신|गर्भवती/.test(q)) {
        parts.push(
          med.pregnancyCaution
            ? `Caution advised during pregnancy or breastfeeding. Consult a physician or licensed pharmacist before using ${product.originalNameJa}.`
            : `No specific pregnancy contraindication is highlighted, though pregnant or nursing travelers should always confirm with a pharmacist before taking any OTC product.`
        );
      } else {
        const actives = med.activeIngredients.map((a) => `${a.nameEn} (${a.amount} — ${a.role})`).join('; ');
        parts.push(
          `${product.originalNameJa} (${med.otcClassJa}) is indicated for: ${med.indications.join(', ')}. Active ingredients: ${actives}. Dosage timing: ${med.timingNote}.`
        );
      }
    } else {
      const hasAlcohol = /アルコール|エタノール|洋酒|酒精/i.test(product.ingredientsJa || '');
      const hasPork = product.allergens.some((a) => /pork/i.test(a)) || /豚|ポーク|ラード/i.test(product.ingredientsJa || '');
      const hasGelatin = /ゼラチン/i.test(product.ingredientsJa || '');

      if (hasPork) highlights.push('🐖 Contains Pork-derived ingredients');
      if (hasAlcohol) highlights.push('🍷 Contains Alcohol / Ethanol');
      if (hasGelatin) highlights.push('🍮 Contains Gelatin');
      if (product.allergens.length > 0) {
        highlights.push(`Allergens: ${product.allergens.join(', ')}`);
      } else {
        highlights.push('✅ Free of Japan’s listed major allergens');
      }

      if (/halal|pork|muslim|alcohol|vegan|vegetarian|豚|アルコール/.test(q)) {
        parts.push(
          `Dietary check for ${product.originalNameJa}: Pork-derived ingredients = ${hasPork ? 'YES (Detected)' : 'Not listed'}; Gelatin = ${hasGelatin ? 'YES (Detected)' : 'Not listed'}; Alcohol/Ethanol = ${hasAlcohol ? 'YES (Listed)' : 'Not listed'}. Allergens: ${product.allergens.join(', ') || 'None listed'}.`
        );
      } else if (/allerg|milk|wheat|gluten|soy|nut|egg|shrimp|peanut/.test(q)) {
        parts.push(
          product.allergens.length > 0
            ? `${product.originalNameJa} contains these labeled allergens: ${product.allergens.join(', ')}. Original ingredient label: ${product.ingredientsJa.slice(0, 140)}...`
            : `No major Japanese statutory allergens are listed on ${product.originalNameJa}.`
        );
      } else {
        parts.push(
          `${tr?.title || product.originalNameJa} by ${product.manufacturerJa}. ${tr?.description || ''} Usage/storage: ${tr?.instructions || 'Follow package directions.'}`
        );
      }
    }

    return {
      answer: parts.join(' '),
      safetyHighlights: highlights,
      disclaimer,
      engine: 'pharma-rules',
    };
  }

  /**
   * Full-screen Global AI Health Consultant (ported & upgraded from PharmaGlobe ai_helper.py).
   * Matches symptoms or medicine names against our verified 110-product global database,
   * grounds Gemini 2.5 Flash prompts with exact dosage/age facts, and provides a smart offline rule engine.
   */
  async consultHealth(input: {
    question: string;
    targetLanguage: SupportedLanguage;
    allProducts: Product[];
    focusProduct?: Product | null;
    userAllergens?: string[];
    overrideApiKey?: string;
    homeCountry?: string;
  }): Promise<PharmaAnswer> {
    const {
      question,
      targetLanguage,
      allProducts,
      focusProduct,
      userAllergens = [],
      overrideApiKey,
      homeCountry = 'Nepal',
    } = input;

    const disclaimer =
      'AI Pharma Global Health Consultant provides educational OTC guidance only — not a substitute for professional medical diagnosis or treatment.';
    const q = question.toLowerCase();

    // Find top matching verified medicines from our 110-product catalog
    const meds = allProducts.filter((p) => p.isOtcMedicine || p.category === 'medicine');
    const scored = meds
      .map((m) => {
        let score = 0;
        const blob = `${m.originalNameJa} ${m.romajiName} ${m.brand} ${m.originCountry} ${m.ingredientsJa} ${m.translations.en?.title || ''} ${m.translations.en?.description || ''} ${(m.medicineDetails?.indications || []).join(' ')}`.toLowerCase();
        if (focusProduct && m.barcode === focusProduct.barcode) score += 20;

        // Direct brand / active ingredient hit
        for (const token of q.split(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff\u0900-\u097f]+/).filter((t) => t.length >= 3)) {
          if (blob.includes(token)) score += 4;
        }

        // Clinical symptom scoring
        const syms = m.medicineDetails?.symptomCategories || [];
        if (/headache|migraine|fever|pain|toothache|cramp|body ache|टाउको|ज्वरो|दुखाइ|頭痛|発熱/.test(q) && syms.includes('pain_fever')) score += 6;
        if (/cold|flu|cough|sore throat|runny nose|congestion|रुघा|खोकी|घाँटी|風邪|のど/.test(q) && syms.includes('cold_throat')) score += 6;
        if (/stomach|acid|heartburn|diarrhea|constipat|indigestion|bloat|gas|पेट|ग्यास्ट्रिक|पखाला|胃|下痢/.test(q) && syms.includes('stomach_gi')) score += 6;
        if (/allerg|pollen|hay fever|sneeze|hives|itch|antihistamine|एलर्जी|花粉|アレルギー/.test(q) && syms.includes('allergy')) score += 6;
        if (/eye|dry eye|red eye|आँखा|目薬/.test(q) && syms.includes('eye_care')) score += 7;
        if (/muscle|shoulder|back|neck|patch|sprain|joint|ढाड|मांसपेशी|肩こり/.test(q) && syms.includes('muscle_patch')) score += 7;
        if (/bite|mosquito|cut|burn|wound|skin|rash|bandage|घाउ|चिलाउने|虫刺|皮膚/.test(q) && syms.includes('skin_bite')) score += 6;
        if (/tired|fatigue|vitamin|energy|exhaust|थकान|भिटामिन|疲労/.test(q) && syms.includes('vitamins_fatigue')) score += 6;
        if (/non[- ]?drowsy|not sleepy|drive|driving/.test(q) && m.medicineDetails && !m.medicineDetails.causesDrowsiness) score += 3;

        if (m.originCountry === 'Japan') score += 0.5; // slight priority for travelers shopping in Japan
        return { m, score };
      })
      .filter((x) => x.score > 1)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    const matchedMeds = scored.map((s) => s.m);
    const suggestedBarcodes = matchedMeds.map((m) => m.barcode);

    const groundedFacts = matchedMeds
      .map((m) => {
        const md = m.medicineDetails;
        return `- ${m.translations.en?.title || m.originalNameJa} [${m.originCountry}, Barcode ${m.barcode}]: Active=${m.ingredientsJa}; MinAge=${md?.minAgeYears ?? 'N/A'}+; Drowsy=${md?.causesDrowsiness ? 'YES' : 'No'}; AvoidAlcohol=${md?.avoidAlcohol ? 'YES' : 'No'}; Dosage=${md?.timingNote || m.translations.en?.instructions || 'See label'}`;
      })
      .join('\n');

    const apiKey = this.resolveApiKey(overrideApiKey);
    if (apiKey) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 16000);
        try {
          const prompt = `You are AI Pharma Global Health Consultant, helping an international traveler (Home country: ${homeCountry}) understand OTC medicines across Japan, USA, India, UK, France, Germany, Spain, and South Korea.
Reply in ${LANG_NAMES[targetLanguage]} (${targetLanguage}).
CRITICAL SAFETY RULE: Use ONLY the verified dosing, active ingredients, and age limits from the Verified Catalog below. Never invent age limits or prescription advice. Recommend seeing a doctor/pharmacist for severe or persistent symptoms.
Return ONLY valid JSON:
{
  "answer": "helpful, clear 3-5 sentence guidance referencing matching OTC options by name and active ingredient",
  "safetyHighlights": ["short safety bullet 1", "short safety bullet 2", "short safety bullet 3"]
}

User Allergen Shield: ${userAllergens.join(', ') || 'None'}
Focused Product: ${focusProduct ? `${focusProduct.originalNameJa} (${focusProduct.ingredientsJa})` : 'None'}
Verified Catalog Matches:
${groundedFacts || 'No direct local match — provide safe general OTC active ingredient guidance.'}

Traveler Question: ${question}`;

          const res = await fetch(url, {
            method: 'POST',
            signal: controller.signal,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.25 },
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
            };
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              const parsed = JSON.parse(text) as { answer?: string; safetyHighlights?: string[] };
              if (parsed.answer) {
                return {
                  answer: parsed.answer,
                  safetyHighlights: Array.isArray(parsed.safetyHighlights) ? parsed.safetyHighlights : [],
                  suggestedBarcodes,
                  disclaimer,
                  engine: 'gemini',
                };
              }
            }
          }
        } finally {
          clearTimeout(timer);
        }
      } catch {
        // Fall through to deterministic symptom matching engine
      }
    }

    // Offline Grounded Clinical Symptom Engine (works 100% without API key!)
    const highlights: string[] = [];
    if (userAllergens.length > 0) {
      highlights.push(`🛡️ Allergen Shield Active: ${userAllergens.join(', ')}`);
    }

    if (matchedMeds.length > 0) {
      const top = matchedMeds[0];
      const namesList = matchedMeds
        .map((m) => `${m.translations.en?.title || m.originalNameJa} (${m.originCountry} — ${m.ingredientsJa.split('+')[0].trim()})`)
        .join(' • ');

      if (top.medicineDetails) {
        if (top.medicineDetails.minAgeYears > 0) {
          highlights.push(`Minimum age (${top.brand}): ${top.medicineDetails.minAgeYears}+ years`);
        }
        if (top.medicineDetails.causesDrowsiness) {
          highlights.push(`🚗 ${top.brand} may cause drowsiness — avoid driving`);
        } else {
          highlights.push(`✅ ${top.brand} is non-sedating / low-drowsiness`);
        }
        if (top.medicineDetails.avoidAlcohol) {
          highlights.push('🍷 Avoid alcohol while using pain/fever or multi-symptom OTC meds');
        }
      }
      highlights.push(`💊 Tap any suggested product card below for full dosage & ${homeCountry} comparison`);

      const answer =
        targetLanguage === 'ne'
          ? `तपाईंको प्रश्नको आधारमा हाम्रो प्रमाणित ग्लोबल र जापानी OTC सूचीबाट मिल्ने औषधिहरू: ${namesList}। मुख्य विकल्प ${top.brand} (${top.originCountry}) को प्रयोग विधि: ${top.medicineDetails?.timingNote || top.translations.en?.instructions || 'प्याकेजमा लेखिए अनुसार प्रयोग गर्नुहोस्'}। विस्तृत तुलना र सुरक्षित डोज हेर्न तलको कार्डमा थिच्नुहोस्।`
          : `Based on our verified Japan + Global OTC database, top matching options are: ${namesList}. Top match: ${top.translations.en?.title || top.originalNameJa} (${top.originCountry}) — Dosage note: ${top.medicineDetails?.timingNote || top.translations.en?.instructions || 'Follow package directions.'} Tap any matched product below to inspect active ingredients, age rules, and ${homeCountry} equivalents.`;

      return {
        answer,
        safetyHighlights: highlights,
        suggestedBarcodes,
        disclaimer,
        engine: 'pharma-rules',
      };
    }

    return {
      answer:
        targetLanguage === 'ne'
          ? 'म तपाईंलाई जापानी र विश्वका OTC औषधिहरू (टाउको दुखाइ, ज्वरो, रुघाखोकी, पेट दुखाइ, एलर्जी, मांसपेशी दुखाइ) र तिनको नेपाली/विदेशी समकक्षी पत्ता लगाउन मद्दत गर्न सक्छु। कृपया आफ्नो लक्षण वा औषधिको नाम लेख्नुहोस् (जस्तै: "ज्वरोको जापानी औषधि" वा "Dolo 650 equivalent in Japan")।'
          : 'I can help you match OTC medicines across Japan, USA, India, UK, France, Germany, Spain, and South Korea — plus compare active ingredients and check food allergens. Try asking about a symptom (e.g., "non-drowsy allergy medicine", "stomach acid relief", "fever & headache in Tokyo") or name a home medicine (e.g., "Japanese equivalent to Tylenol or Dolo 650").',
      safetyHighlights: [
        '💊 110 verified Japan & Global OTC products in offline database',
        '🌐 OpenFDA + Wikipedia live lookup available in Search',
        '🩺 Always verify OTC Class 1 medicines directly with a Japanese pharmacist (薬剤師)',
      ],
      suggestedBarcodes: ['4987107610867', '4987306054233', '4987033409060', '4987188166055'],
      disclaimer,
      engine: 'pharma-rules',
    };
  }
}
