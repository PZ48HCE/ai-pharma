import type { CountryCode, CountryComparisonResult, Product } from '../types.ts';

interface CountryMeta {
  code: CountryCode;
  name: string;
  flag: string;
  currency: string;
  symbol: string;
  ratePerJpy: number;
}

export const SUPPORTED_COUNTRIES: Record<CountryCode, CountryMeta> = {
  NP: { code: 'NP', name: 'Nepal', flag: '🇳🇵', currency: 'NPR', symbol: 'रू', ratePerJpy: 0.9 },
  US: { code: 'US', name: 'United States', flag: '🇺🇸', currency: 'USD', symbol: '$', ratePerJpy: 0.0067 },
  IN: { code: 'IN', name: 'India', flag: '🇮🇳', currency: 'INR', symbol: '₹', ratePerJpy: 0.56 },
  GB: { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', currency: 'GBP', symbol: '£', ratePerJpy: 0.0052 },
  AU: { code: 'AU', name: 'Australia', flag: '🇦🇺', currency: 'AUD', symbol: 'A$', ratePerJpy: 0.0102 },
  TW: { code: 'TW', name: 'Taiwan', flag: '🇹🇼', currency: 'TWD', symbol: 'NT$', ratePerJpy: 0.215 },
  KR: { code: 'KR', name: 'South Korea', flag: '🇰🇷', currency: 'KRW', symbol: '₩', ratePerJpy: 9.2 },
  TH: { code: 'TH', name: 'Thailand', flag: '🇹🇭', currency: 'THB', symbol: '฿', ratePerJpy: 0.23 },
  VN: { code: 'VN', name: 'Vietnam', flag: '🇻🇳', currency: 'VND', symbol: '₫', ratePerJpy: 170 },
  SG: { code: 'SG', name: 'Singapore', flag: '🇸🇬', currency: 'SGD', symbol: 'S$', ratePerJpy: 0.009 },
  MY: { code: 'MY', name: 'Malaysia', flag: '🇲🇾', currency: 'MYR', symbol: 'RM', ratePerJpy: 0.03 },
};

interface ProductEquivalentSpec {
  byCountry: Partial<
    Record<
      CountryCode,
      {
        brandsEn: string[];
        brandsLocal?: string[];
        homePrice: string;
        matchLevel?: CountryComparisonResult['matchLevel'];
      }
    >
  >;
  defaultBrandsEn: string[];
  summaryEn: string;
  summaryNe: string;
  ingredientComparisonEn: string;
  ingredientComparisonNe: string;
  keyDifferencesEn: string[];
  keyDifferencesNe: string[];
  travelerTipEn: string;
  travelerTipNe: string;
}

const PRODUCT_EQUIVALENTS: Record<string, ProductEquivalentSpec> = {
  '4987188100578': {
    // Salonpas Ae
    byCountry: {
      NP: { brandsEn: ['Moov Pain Relief Cream / Spray', 'Volini Gel', 'Salonpas Patch (Imported)'], brandsLocal: ['मुभ (Moov)', 'भोलिनी (Volini)', 'सलोनपास'], homePrice: 'रू 320–650', matchLevel: 'Close Equivalent' },
      IN: { brandsEn: ['Volini Pain Relief Gel / Spray', 'Moov Balm', 'Hansaplast Pain Patch'], homePrice: '₹190–390', matchLevel: 'Close Equivalent' },
      US: { brandsEn: ['Salonpas Pain Relieving Patch (US)', 'Icy Hot Medicated Patch', 'Bengay'], homePrice: '$9.50–$14.00', matchLevel: 'Exact Match' },
      GB: { brandsEn: ['Deep Heat Pain Relief Patch', 'Voltarol Gel'], homePrice: '£6.50–£10.00', matchLevel: 'Close Equivalent' },
      AU: { brandsEn: ['Deep Heat Patch', 'Dencorub / Voltaren Gel'], homePrice: 'A$12–A$18', matchLevel: 'Close Equivalent' },
      TH: { brandsEn: ['Tiger Balm Medicated Plaster', 'Counterpain Cool/Hot'], homePrice: '฿120–฿220', matchLevel: 'Close Equivalent' },
      KR: { brandsEn: ['Jeil Cool Pap / Sinsin Pas (신신파스)'], homePrice: '₩5,000–₩8,000', matchLevel: 'Exact Match' },
      TW: { brandsEn: ['Hisamitsu Salonpas TW (撒隆巴斯)'], homePrice: 'NT$280–NT$350', matchLevel: 'Exact Match' },
      VN: { brandsEn: ['Salonpas Patch VN', 'Cao dán Tiger Balm'], homePrice: '₫65,000–₫140,000', matchLevel: 'Exact Match' },
    },
    defaultBrandsEn: ['Salonpas Patch', 'Tiger Balm Plaster', 'Icy Hot / Volini'],
    summaryEn: 'Same methyl salicylate + menthol topical NSAID class as Moov, Volini, and Icy Hot, but delivered as a clean, breathable Japanese dry plaster enriched with Vitamin E.',
    summaryNe: 'नेपालको मुभ (Moov) र भोलिनी (Volini) जस्तै मिथाइल स्यालिसिलेट + मेन्थोल दुखाइ कम गर्ने औषधि हो, तर जापानी सलोनपास कपडामा नलाग्ने सफा प्याच र भिटामिन ई सहित आउँछ।',
    ingredientComparisonEn: 'Japan Salonpas Ae = Methyl Salicylate 6.29% + l-Menthol 5.71% + Vitamin E 2.0% + Camphor 1.24% (vs. Diclofenac in Volini or Turpentine/Wintergreen cream in Moov).',
    ingredientComparisonNe: 'जापानी सलोनपासमा मिथाइल स्यालिसिलेट ६.२९% + मेन्थोल ५.७१% + भिटामिन ई २% छ (नेपालको भोलिनीमा डाइक्लोफेनाक र मुभमा विन्टरग्रीन क्रिम हुन्छ)।',
    keyDifferencesEn: [
      'Japan’s 140-patch box offers huge per-patch value compared to small overseas packs.',
      'Adds Vitamin E Acetate to boost local circulation — gentler odor and zero greasy hands compared to rubs/balms.',
      'Remove 30+ minutes before hot baths or Japanese onsen to prevent stinging.',
    ],
    keyDifferencesNe: [
      '१४० पिसको जापानी प्याक विदेशको तुलनामा निकै सस्तो पर्छ।',
      'हातमा चिल्लो नलाग्ने र भिटामिन ई ले रक्तसञ्चार बढाउने विशेषता छ।',
      'तातो पानीले नुहाउनु वा ओन्सेन जानुभन्दा ३० मिनेटअघि निकाल्नुहोस्।',
    ],
    travelerTipEn: 'Ideal after walking 20,000+ steps in Tokyo/Kyoto. Look for it at Matsumoto Kiyoshi or Sundrug with an extra 5–7% coupon.',
    travelerTipNe: 'जापान घुम्दा खुट्टा वा काँध दुखेमा राति टाँस्न उत्कृष्ट छ। मात्सुमोतो कियोशी वा सन्ड्रगमा कुपन प्रयोग गरेर किन्नुहोस्।',
  },
  '4987033409060': {
    // Ohta's Isan
    byCountry: {
      NP: { brandsEn: ['ENO Fruit Salt', 'Digene Gel / Tablets', 'Pudin Hara / Hajmola'], brandsLocal: ['इनो (ENO)', 'डाइजिन (Digene)', 'पुदिन हरा'], homePrice: 'रू 120–280', matchLevel: 'Close Equivalent' },
      IN: { brandsEn: ['ENO Fruit Salt', 'Digene Antacid', 'Gelusil / Kayam Churna'], homePrice: '₹80–₹190', matchLevel: 'Close Equivalent' },
      US: { brandsEn: ['Tums / Pepto-Bismol / Alka-Seltzer'], homePrice: '$8.00–$13.00', matchLevel: 'Close Equivalent' },
      GB: { brandsEn: ['Gaviscon / Rennie Antacid'], homePrice: '£6.00–£10.00', matchLevel: 'Close Equivalent' },
      AU: { brandsEn: ['Gaviscon / Mylanta / Eno'], homePrice: 'A$10–A$16', matchLevel: 'Close Equivalent' },
      TH: { brandsEn: ['Air-X / Eno / Ya That Nam Khao'], homePrice: '฿90–฿180', matchLevel: 'Close Equivalent' },
      KR: { brandsEn: ['Cabagin / Hwalmyungsu (까스활명수)'], homePrice: '₩8,000–₩15,000', matchLevel: 'Close Equivalent' },
      TW: { brandsEn: ['Ohta Isan TW (太田胃散) / Wakamoto'], homePrice: 'NT$320–NT$420', matchLevel: 'Exact Match' },
    },
    defaultBrandsEn: ['ENO Fruit Salt', 'Digene / Gaviscon', 'Tums Antacid'],
    summaryEn: 'Combines the fast acid-neutralizing power of ENO/Digene with 7 traditional warming stomachic herbs (cinnamon, fennel, clove, nutmeg) plus digestive enzymes.',
    summaryNe: 'यो नेपालको इनो (ENO) र डाइजिन (Digene) को संयुक्त काम गर्ने जापानी औषधि हो — यसमा ४ एन्टासिडका साथै दालचिनी, सुकमेल र ल्वाङ जस्ता ७ जडीबुटी र पाचन इन्जाइम छन्।',
    ingredientComparisonEn: 'Sodium Bicarbonate 625mg (like ENO) + Calcium/Magnesium/Aluminum Antacids (like Digene) + 7 Digestive Herbs + Biodiastase Enzyme.',
    ingredientComparisonNe: 'सोडियम बाइकार्बोनेट ६२५mg (इनो जस्तै) + क्याल्सियम/म्याग्नेसियम/एल्युमिनियम एन्टासिड (डाइजिन जस्तै) + ७ जडीबुटी + पाचन इन्जाइम।',
    keyDifferencesEn: [
      'Swallow dry powder with plain water (does NOT fizz in a glass like ENO).',
      'More sustained acid protection than single-ingredient sodium bicarbonate antacids.',
      'Avoid if on kidney dialysis due to synthetic aluminum silicate.',
    ],
    keyDifferencesNe: [
      'इनो जस्तो पानीमा घोलेर फिँज निकाल्नु पर्दैन — सिधै मुखमा राखेर पानीले निल्ने हो।',
      'इनोभन्दा लामो समयसम्म ग्यास्ट्रिक र छाती पोल्नेबाट राहत दिन्छ।',
      'मिर्गौला डायलासिस गरिरहेका व्यक्तिले प्रयोग गर्नु हुँदैन।',
    ],
    travelerTipEn: 'A lifesaver after rich Japanese ramen, yakiniku, or izakaya nights — comes in both home tins and travel stick sachets!',
    travelerTipNe: 'जापानी रामेन, याकिनिकु वा भारी खानापछि ग्यास्ट्रिक भएमा तुरुन्त राहत दिन्छ। यात्राको लागि साना प्याकेट पनि पाइन्छ।',
  },
  '4987110001614': {
    // Taiko Seirogan
    byCountry: {
      NP: { brandsEn: ['Loperamide (Imodium)', 'Metronidazole (Rx)', 'Jeevan Jal ORS (Hydration)'], brandsLocal: ['इमोडियम / लोपेरामाइड', 'जीवनजल (सहायक)'], homePrice: 'रू 60–180', matchLevel: 'Similar Category' },
      IN: { brandsEn: ['Eldoper / Imodium (Loperamide)', 'Norflox-TZ (Rx)', 'Electral ORS'], homePrice: '₹45–₹150', matchLevel: 'Similar Category' },
      US: { brandsEn: ['Imodium A-D (Loperamide)', 'Pepto-Bismol'], homePrice: '$9.00–$14.00', matchLevel: 'Similar Category' },
      GB: { brandsEn: ['Imodium Instant Melts', 'Dioralyte'], homePrice: '£6.50–£11.00', matchLevel: 'Similar Category' },
      TH: { brandsEn: ['Imodium / Carbon Activated Charcoal'], homePrice: '฿80–฿160', matchLevel: 'Similar Category' },
      TW: { brandsEn: ['Taiko Seirogan TW (正露丸)'], homePrice: 'NT$240–NT$320', matchLevel: 'Exact Match' },
    },
    defaultBrandsEn: ['Imodium (Loperamide)', 'Pepto-Bismol', 'Activated Charcoal'],
    summaryEn: 'Unlike Loperamide (Imodium) which freezes bowel contractions, Japan’s Seirogan uses botanical Wood Creosote to calm excess intestinal fluid while allowing gentle clearance.',
    summaryNe: 'नेपालमा पाइने लोपेरामाइड (Imodium) ले आन्द्राको चाल रोक्छ, तर जापानी सेइरोगानको प्राकृतिक वुड क्रियोसोटले आन्द्रा नरोकीकन पानीको सन्तुलन मिलाएर पखाला निको पार्छ।',
    ingredientComparisonEn: 'JP Botanical Wood Creosote 400mg + Phellodendron + Gambir + Licorice + Citrus Peel (zero synthetic opioids like Loperamide).',
    ingredientComparisonNe: 'प्राकृतिक वुड क्रियोसोट ४००mg + जडीबुटी मिश्रण (कुनै सिन्थेटिक लोपेरामाइड छैन र निद्रा लाग्दैन)।',
    keyDifferencesEn: [
      'Non-drowsy herbal formula with a distinctive smoky-wood aroma (keep bottle tightly closed).',
      'Always pair with oral hydration like Pocari Sweat (Japan’s equivalent of Jeevan Jal / Electral).',
      'Do NOT self-treat if you have high fever or bloody stools — visit a clinic immediately.',
    ],
    keyDifferencesNe: [
      'जडीबुटीको कडा धूवाँ जस्तो गन्ध हुन्छ — बिर्को राम्ररी कसेर राख्नुहोस्।',
      'झाडापखाला लाग्दा जीवनजल जस्तै जापानको पोकारी स्वेट (Pocari Sweat) सँगै पिउनुहोस्।',
      'उच्च ज्वरो वा दिसामा रगत देखिए तुरुन्त अस्पताल जानुहोस्।',
    ],
    travelerTipEn: 'Japan also sells odorless sugar-coated "Seirogan Toi A" (white box) if you dislike the herbal scent.',
    travelerTipNe: 'गन्ध मन नपरे जापानका औषधि पसलमा गन्धरहित सेतो बट्टा "Seirogan Toi A" पनि पाइन्छ।',
  },
  '4987351200425': {
    // Oronine H
    byCountry: {
      NP: { brandsEn: ['Savlon Antiseptic Cream', 'Boroline', 'Betadine / Dettol Cream'], brandsLocal: ['साभ्लोन क्रिम', 'बोरोलिन', 'बेटाडिन'], homePrice: 'रू 90–220', matchLevel: 'Close Equivalent' },
      IN: { brandsEn: ['Savlon Antiseptic Cream', 'Boroline', 'Soframycin'], homePrice: '₹60–₹150', matchLevel: 'Close Equivalent' },
      US: { brandsEn: ['Neosporin / Polysporin', 'Hibiclens (Chlorhexidine)'], homePrice: '$7.50–$12.00', matchLevel: 'Close Equivalent' },
      GB: { brandsEn: ['Savlon Antiseptic Cream', 'Sudocrem', 'Germolene'], homePrice: '£3.50–£7.00', matchLevel: 'Exact Match' },
      AU: { brandsEn: ['Savlon / Bepanthen Antiseptic Cream'], homePrice: 'A$8–A$13', matchLevel: 'Exact Match' },
    },
    defaultBrandsEn: ['Savlon Antiseptic Cream', 'Boroline', 'Neosporin'],
    summaryEn: 'Uses Chlorhexidine Gluconate — the exact same trusted steroid-free antibacterial antiseptic found in Savlon Cream — inside a rich olive-oil and beeswax soothing balm.',
    summaryNe: 'नेपालको साभ्लोन (Savlon) एन्टिसेप्टिक क्रिममा हुने क्लोरहेक्सिडिन नै यसमा मुख्य तत्त्व हो — स्टेरोइड बिना नै घाउ, डन्डीफोर, पोलेको र छाला फाटेकोमा बोरोलिन/साभ्लोन जस्तै काम गर्छ।',
    ingredientComparisonEn: 'Chlorhexidine Gluconate 20% sol. (10mg/g) in Olive Oil & Beeswax base — steroid-free and antibiotic-free (avoids antibiotic resistance).',
    ingredientComparisonNe: 'क्लोरहेक्सिडिन ग्लुकोनेट (१०mg/g) + जैतुनको तेल र मौरीको मैन — स्टेरोइड र एन्टिबायोटिक रहित।',
    keyDifferencesEn: [
      'Safe for acne spots, minor kitchen burns, cuts, and cracked winter knuckles.',
      'Unlike Neosporin (triple antibiotic), uses antiseptic Chlorhexidine which rarely triggers skin sensitization.',
      'Not for wet oozing eczema or insect bites (use Kinkan for mosquito bites instead).',
    ],
    keyDifferencesNe: [
      'डन्डीफोर, सानो पोलेको, काटेको र जाडोमा फाटेको हातखुट्टामा बहुउपयोगी छ।',
      'कीराको टोकाइ वा रसाउने एक्जिमामा चाहिँ नलगाउनुहोस्।',
    ],
    travelerTipEn: 'The 11g and 30g travel tubes fit easily in airplane carry-on liquids bags.',
    travelerTipNe: 'हवाई यात्रामा ह्यान्ड ब्यागमा राख्न ११ ग्राम वा ३० ग्रामको ट्युब किन्नुहोस्।',
  },
  '4987123145428': {
    // Alinamin A
    byCountry: {
      NP: { brandsEn: ['Neurobion Forte', 'Becosules Capsules', 'Revital H'], brandsLocal: ['न्युरोबियोन फोर्ट (Neurobion)', 'बेकोसुल्स (Becosules)'], homePrice: 'रू 160–450', matchLevel: 'Close Equivalent' },
      IN: { brandsEn: ['Neurobion Forte', 'Becosules Z', 'Supradyn'], homePrice: '₹120–₹290', matchLevel: 'Close Equivalent' },
      US: { brandsEn: ['Nature Made Super B-Complex', 'Benfotiamine B1'], homePrice: '$14–$24', matchLevel: 'Close Equivalent' },
      GB: { brandsEn: ['Berocca / Boots Vitamin B Complex'], homePrice: '£8–£16', matchLevel: 'Close Equivalent' },
      TW: { brandsEn: ['Alinamin EX Plus / A (合利他命)'], homePrice: 'NT$1,100–NT$1,500', matchLevel: 'Exact Match' },
    },
    defaultBrandsEn: ['Neurobion Forte', 'B-Complex High Potency', 'Berocca'],
    summaryEn: 'Upgraded Japanese pharmaceutical Vitamin B-complex (similar role to Neurobion Forte / Becosules), powered by high-absorption Fursultiamine (lipophilic B1) for muscle & nerve fatigue.',
    summaryNe: 'नेपालको न्युरोबियोन फोर्ट (Neurobion Forte) र बेकोसुल्स जस्तै भिटामिन B कम्प्लेक्स औषधि हो, तर जापानी अलिनामिनमा शरीरले छिटो सोस्ने विशेष भिटामिन B1 (Fursultiamine) हुन्छ।',
    ingredientComparisonEn: 'Fursultiamine (Active B1) 100mg + B6 20mg + B12 60µg + B2 12mg + Pantothenate 15mg (vs. regular water-soluble Thiamine in standard B-complex).',
    ingredientComparisonNe: 'सक्रिय भिटामिन B1 (१००mg) + B6 (२०mg) + B12 (६०µg) + B2 (१२mg) — साधारण B1 भन्दा मांसपेशी र नसामा राम्रोसँग पुग्छ।',
    keyDifferencesEn: [
      'Once-daily dosing (1–3 tablets immediately after a meal) with zero caffeine.',
      'Specifically indicated in Japan for stiff shoulders, lower back ache, and eye strain.',
      'Bright yellow urine afterward is completely normal (from Vitamin B2 Riboflavin).',
    ],
    keyDifferencesNe: [
      'दिनमा १ पटक खानापछि खान मिल्ने र क्याफिन-रहित छ।',
      'काँध कक्रिएको, कम्मर दुखाइ र आँखाको थकानका लागि अत्यन्त लोकप्रिय।',
      'भिटामिन B2 को कारण पिसाब पहेँलो आउनु सामान्य हो।',
    ],
    travelerTipEn: 'Much cheaper inside Japanese drugstores (especially with a 10% Tax-Free + 5–7% coupon) than buying imported overseas!',
    travelerTipNe: 'जापानका औषधि पसलमा कर-मुक्त + कुपन प्रयोग गर्दा विदेशभन्दा धेरै सस्तो पर्छ।',
  },
  '4987306003026': {
    // Lipovitan D
    byCountry: {
      NP: { brandsEn: ['Red Bull Energy Drink', 'Sting / Glucon-D'], brandsLocal: ['रेड बुल (Red Bull)', 'स्टिङ'], homePrice: 'रू 130–260', matchLevel: 'Close Equivalent' },
      IN: { brandsEn: ['Red Bull', 'Revital Liquid'], homePrice: '₹125', matchLevel: 'Close Equivalent' },
      US: { brandsEn: ['Red Bull / 5-Hour Energy'], homePrice: '$3.00–$4.00', matchLevel: 'Close Equivalent' },
      TH: { brandsEn: ['M-150 / Krating Daeng (Red Bull)'], homePrice: '฿12–฿15', matchLevel: 'Exact Match' },
      KR: { brandsEn: ['Bacchus-D (박카스D)'], homePrice: '₩900–₩1,200', matchLevel: 'Exact Match' },
    },
    defaultBrandsEn: ['Red Bull', 'Bacchus-D', 'M-150 Energy Tonic'],
    summaryEn: 'The 1962 original Japanese inspiration behind Red Bull & Bacchus-D — regulated as a Designated Quasi-Drug with 1,000mg Taurine and gentler 50mg caffeine.',
    summaryNe: 'रेड बुल (Red Bull) को मूल जापानी प्रेरणा! प्रति बोतल १०००mg टौरिन र भिटामिन B समूह भएको यो पेयमा कफीभन्दा कम (५०mg) क्याफिन हुन्छ।',
    ingredientComparisonEn: 'Taurine 1000mg + Vitamins B1/B2/B6 (5mg each) + 50mg Caffeine per 100mL (vs. ~80mg caffeine + high carbonation in a 250mL Red Bull).',
    ingredientComparisonNe: 'टौरिन १०००mg + भिटामिन B1/B2/B6 + ५०mg क्याफिन (रेड बुलभन्दा कम ग्यास र सन्तुलित क्याफिन)।',
    keyDifferencesEn: [
      'Non-carbonated medicinal glass shot — strictly 1 bottle/day for ages 15+.',
      'Half the cost (~¥161) of Western energy cans and chilled at every Japanese drugstore.',
    ],
    keyDifferencesNe: [
      'ग्यास नभएको १००mL सानो बोतल — १५ वर्ष माथिकाले दिनमा १ बोतल मात्र पिउने।',
    ],
    travelerTipEn: 'Drink chilled after lunch to beat jet lag without late-night jitters.',
    travelerTipNe: 'जेट-ल्याग वा दिउँसोको थकान हटाउन चिसो पारेर पिउनुहोस्।',
  },
  '4987241100521': {
    // Rohto Namida Dry-Eye Drops
    byCountry: {
      NP: { brandsEn: ['Refresh Tears', 'Systane Ultra', 'iTone Eye Drops'], brandsLocal: ['रिफ्रेस टियर्स (Refresh Tears)', 'सिस्टेन'], homePrice: 'रू 220–550', matchLevel: 'Exact Match' },
      IN: { brandsEn: ['Refresh Tears', 'Tear Drops / Systane'], homePrice: '₹150–₹420', matchLevel: 'Exact Match' },
      US: { brandsEn: ['Refresh Tears / Systane Lubricant Eye Drops'], homePrice: '$10–$15', matchLevel: 'Exact Match' },
      GB: { brandsEn: ['Optrex ActiMist / Hycosan / Systane'], homePrice: '£7–£12', matchLevel: 'Exact Match' },
    },
    defaultBrandsEn: ['Refresh Tears', 'Systane Ultra', 'Optrex Dry Eye'],
    summaryEn: 'Direct Japanese equivalent to Refresh Tears & Systane — zero-menthol artificial tears fortified with corneal-protecting Chondroitin Sulfate.',
    summaryNe: 'नेपालको रिफ्रेस टियर्स (Refresh Tears) जस्तै आँखा नपोल्ने कृत्रिम आँसु थोपा, जसमा कोर्निया जोगाउने कन्ड्रोइटिन सल्फेट थपिएको छ।',
    ingredientComparisonEn: 'Sodium Chondroitin Sulfate 0.5% + Hypromellose 0.21% + Tear Electrolytes (vs. Carboxymethylcellulose in Refresh Tears).',
    ingredientComparisonNe: 'सोडियम कन्ड्रोइटिन सल्फेट ०.५% + हाइप्रोमेलोज ०.२१% + आँसुका खनिज तत्त्व।',
    keyDifferencesEn: [
      'Cooling level 0 (no menthol sting — unlike icy blue Rohto Z! drops).',
      'Safe to instill directly over soft or hard contact lenses.',
    ],
    keyDifferencesNe: [
      'पिरो वा चिसो नपोल्ने (कुलिङ लेभल ०) र कन्ट्याक्ट लेन्स लगाउँदा पनि सुरक्षित छ।',
    ],
    travelerTipEn: 'Check the cooling scale (0 to 8) on Japanese eye drop boxes — 0 means gentle like Refresh Tears!',
    travelerTipNe: 'जापानी आँखा थोपाको बट्टामा ० देखि ८ सम्म कुलिङ लेभल लेखिएको हुन्छ — ० ले नपोल्ने जनाउँछ।',
  },
  '4987084310200': {
    // Epinastine Allergy Eye Drops
    byCountry: {
      NP: { brandsEn: ['Olopatadine Eye Drops (Pataday / Winolap)', 'Ketotifen Drops'], brandsLocal: ['ओलोपाटाडिन (Winolap/Pataday)'], homePrice: 'रू 250–600', matchLevel: 'Close Equivalent' },
      IN: { brandsEn: ['Winolap (Olopatadine)', 'Pataday'], homePrice: '₹160–₹380', matchLevel: 'Close Equivalent' },
      US: { brandsEn: ['Pataday (Olopatadine)', 'Zaditor / Alaway (Ketotifen)'], homePrice: '$15–$22', matchLevel: 'Close Equivalent' },
      GB: { brandsEn: ['Opticrom Allergy / Otrivine Antistin'], homePrice: '£7–£12', matchLevel: 'Close Equivalent' },
    },
    defaultBrandsEn: ['Pataday (Olopatadine)', 'Zaditor (Ketotifen)'],
    summaryEn: 'Prescription-strength Japanese Switch-OTC antihistamine eye drops comparable to Olopatadine (Pataday / Winolap) for spring pollen and dust allergies.',
    summaryNe: 'नेपालको ओलोपाटाडिन (Winolap / Pataday) जस्तै शक्तिशाली एन्टिहिस्टामिन आँखा थोपा — जापानको वसन्त परागकण (पोलन) एलर्जीमा तुरुन्त चिलाइ रोक्छ।',
    ingredientComparisonEn: 'Epinastine HCl 0.05% dual H1-blocker & mast-cell stabilizer (same clinical class as Olopatadine & Ketotifen; steroid-free).',
    ingredientComparisonNe: 'एपिनास्टिन ०.०५% (ओलोपाटाडिन जस्तै एन्टिहिस्टामिन वर्ग, स्टेरोइड-रहित)।',
    keyDifferencesEn: [
      'Available OTC at Japanese drugstores without a doctor’s prescription (ages 15+).',
      'Remove contact lenses before instilling and wait 15 minutes before re-inserting.',
    ],
    keyDifferencesNe: [
      'जापानमा डाक्टरको पुर्जी बिना नै फार्मेसीमा किन्न पाइन्छ (१५+ वर्ष)।',
      'कन्ट्याक्ट लेन्स निकालेर हाल्नुहोस् र १५ मिनेटपछि मात्र पुनः लगाउनुहोस्।',
    ],
    travelerTipEn: 'Essential if visiting Japan between February and May (cedar/cypress pollen season).',
    travelerTipNe: 'फेब्रुअरीदेखि मे महिनासम्म जापान घुम्दा परागकण एलर्जीबाट बच्न अत्यन्त उपयोगी।',
  },
  '4987062411007': {
    // Kinkan
    byCountry: {
      NP: { brandsEn: ['Tiger Balm', 'Zandu Balm / Amrutanjan', 'Calamine Lotion'], brandsLocal: ['टाइगर बाम', 'झन्डु बाम / अमृतान्जन'], homePrice: 'रू 120–300', matchLevel: 'Close Equivalent' },
      IN: { brandsEn: ['Zandu Balm / Amrutanjan', 'Tiger Balm / Caladryl'], homePrice: '₹80–₹200', matchLevel: 'Close Equivalent' },
      US: { brandsEn: ['After Bite (Ammonia Pen)', 'Tiger Balm / Benadryl Itch Stick'], homePrice: '$6–$11', matchLevel: 'Exact Match' },
      TH: { brandsEn: ['Siang Pure Oil / Tiger Balm / Zam-Buk'], homePrice: '฿55–฿120', matchLevel: 'Close Equivalent' },
    },
    defaultBrandsEn: ['After Bite', 'Tiger Balm', 'Zandu Balm'],
    summaryEn: 'Unites the fast mosquito-bite ammonia neutralization of After Bite with the cooling camphor-menthol muscle comfort of Tiger Balm / Zandu Balm in a mess-free sponge bottle.',
    summaryNe: 'लामखुट्टे टोकाइको चिलाइ रोक्ने अमोनिया र टाइगर/झन्डु बामको कपूर-मेन्थोल एउटै स्पन्ज बोतलमा — हात नलागी तुरुन्त राहत दिन्छ।',
    ingredientComparisonEn: 'Dilute Ammonia 21.3% + Camphor + Menthol + Salicylic Acid + Capsicum Tincture (steroid-free liquid).',
    ingredientComparisonNe: 'अमोनिया + कपूर + मेन्थोल + स्यालिसिलिक एसिड — स्टेरोइड बिना चिलाइ र काँध दुखाइ दुवैमा काम गर्छ।',
    keyDifferencesEn: [
      'Liquid sponge dabber dries rapidly without greasy balm residue.',
      'Strong ammonia + mint scent — never apply to broken scratched skin or eyes.',
    ],
    keyDifferencesNe: [
      'चिल्लो नहुने झोल स्पन्ज — घाउ भएको छाला वा आँखा वरपर नलगाउनुहोस्।',
    ],
    travelerTipEn: 'Contains ethanol/ammonia — pack tightly sealed in checked luggage.',
    travelerTipNe: 'यसमा इथानोल र अमोनिया भएकाले चेक-इन ब्यागमा कसेर प्याक गर्नुहोस्।',
  },
  '4987241108015': {
    // Mentholatum Ointment
    byCountry: {
      NP: { brandsEn: ['Vicks VapoRub', 'Tiger Balm White', 'Vaseline Balm'], brandsLocal: ['भिक्स भ्यापोरब (Vicks VapoRub)', 'टाइगर बाम'], homePrice: 'रू 150–320', matchLevel: 'Exact Match' },
      IN: { brandsEn: ['Vicks VapoRub', 'Tiger Balm'], homePrice: '₹110–₹220', matchLevel: 'Exact Match' },
      US: { brandsEn: ['Vicks VapoRub', 'Mentholatum Original Ointment'], homePrice: '$6.50–$9.50', matchLevel: 'Exact Match' },
      GB: { brandsEn: ['Vicks VapoRub', 'Mentholatum Balm'], homePrice: '£4.50–£7.00', matchLevel: 'Exact Match' },
    },
    defaultBrandsEn: ['Vicks VapoRub', 'Mentholatum Original', 'Tiger Balm White'],
    summaryEn: 'Japan’s iconic green-jar counterpart to Vicks VapoRub — combines Camphor, Menthol, and Eucalyptus Oil in a rich petrolatum skin protectant.',
    summaryNe: 'नेपालको भिक्स भ्यापोरब (Vicks VapoRub) जस्तै कपूर, मेन्थोल र युकलिप्टस तेलयुक्त प्रसिद्ध हरियो बट्टाको जापानी मलम।',
    ingredientComparisonEn: 'dl-Camphor 9.6% + l-Menthol 1.35% + Eucalyptus Oil 1.3% in Petrolatum (higher Camphor & milder Menthol than Vicks VapoRub, formulated for chapped skin too).',
    ingredientComparisonNe: 'कपूर ९.६% + मेन्थोल १.३५% + युकलिप्टस तेल १.३% — चिसोमा मात्र होइन, फाटेको हातखुट्टाको छालामा पनि सुरक्षित छ।',
    keyDifferencesEn: [
      'Approved in Japan as a Class 3 OTC skin protectant for chapped hands, chilblains, and mild itching.',
      '75g travel jar fits carry-on 100mL liquid/gel bags.',
    ],
    keyDifferencesNe: [
      'जाडोमा हातखुट्टा फाटेको र चिसोको एलर्जीमा पनि प्रयोग गर्न मिल्छ।',
    ],
    travelerTipEn: 'Look for the iconic green "Little Nurse" lid at any Japanese drugstore.',
    travelerTipNe: 'जापानका हरेक ड्रगस्टोरमा हरियो नर्स चित्र भएको बट्टा सजिलै चिनिन्छ।',
  },
  '4987072011195': {
    // Netsusama Fever Sheet
    byCountry: {
      NP: { brandsEn: ['Kool’n’Soothe Cooling Gel Patch', 'Cold Wet Cloth Compress'], brandsLocal: ['कुलिङ जेल प्याच / चिसो पट्टी'], homePrice: 'रू 350–650', matchLevel: 'Exact Match' },
      IN: { brandsEn: ['Kool’n’Soothe / Be Koool Fever Patch'], homePrice: '₹250–₹450', matchLevel: 'Exact Match' },
      US: { brandsEn: ['Be Koool Soft Gel Sheets (same Kobayashi maker!)'], homePrice: '$7–$10', matchLevel: 'Exact Match' },
      GB: { brandsEn: ['Kool ’n’ Soothe Migraine / Fever Strips'], homePrice: '£4–£7', matchLevel: 'Exact Match' },
    },
    defaultBrandsEn: ['Be Koool Gel Sheets', 'Kool ’n’ Soothe'],
    summaryEn: 'Made by Kobayashi — the exact Japanese inventor behind Be Koool / Kool’n’Soothe cooling fever patches — replacing dripping wet forehead cloths for 8 hours.',
    summaryNe: 'ज्वरो वा टाउको दुखाइमा चिसो कपडाको सट्टा निधारमा टाँसिने ८-घण्टा शीतल हाइड्रोजेल प्याच (Be Koool को मूल जापानी निर्माता)।',
    ingredientComparisonEn: 'Drug-free >80% water hydrogel + cooling menthol beads — 100% compatible with Paracetamol/Cetamol or Ibuprofen.',
    ingredientComparisonNe: 'कुनै औषधि मिसाइएको छैन — सिटामोल (Paracetamol) सँगै सुरक्षित रूपमा प्रयोग गर्न सकिन्छ।',
    keyDifferencesEn: [
      '16-sheet Japanese box costs roughly half as much per sheet as imported 4-sheet packs abroad.',
      'Chill in hotel refrigerator (not freezer) for summer heat relief.',
    ],
    keyDifferencesNe: [
      '१६ पिसको जापानी बट्टा विदेशको ४ पिसको प्याकभन्दा धेरै सस्तो पर्छ।',
    ],
    travelerTipEn: 'Never leave unattended on infants under 2 years old.',
    travelerTipNe: '२ वर्ष मुनिका शिशुलाई एक्लै नछोड्नुहोस्।',
  },
  '4909978204440': {
    // Shiseido Moilip N
    byCountry: {
      NP: { brandsEn: ['Vaseline Lip Therapy', 'Blistex Medicated Lip Balm', 'Boroline (for lips)'], brandsLocal: ['भ्यासलिन लिप थेरापी', 'ब्लिस्टेक्स मेडिकेटेड'], homePrice: 'रू 350–750', matchLevel: 'Close Equivalent' },
      IN: { brandsEn: ['Blistex Medicated', 'Sebamed / Vaseline Lip Therapy'], homePrice: '₹280–₹600', matchLevel: 'Close Equivalent' },
      US: { brandsEn: ['Blistex Medicated Lip Ointment', 'Carmex / Aquaphor Lip'], homePrice: '$5–$9', matchLevel: 'Close Equivalent' },
      GB: { brandsEn: ['Blistex Intensive Moisturiser', 'Carmex'], homePrice: '£4–£7', matchLevel: 'Close Equivalent' },
    },
    defaultBrandsEn: ['Blistex Medicated Lip Ointment', 'Aquaphor Lip Repair'],
    summaryEn: 'Stronger than ordinary cosmetic lip balms — regulated in Japan as Class 3 OTC medicine with 5 healing actives (Allantoin, Glycyrrhetinic Acid, Vitamins B6, E & Panthenol).',
    summaryNe: 'सामान्य लिप बामभन्दा शक्तिशाली — जापानी श्रेणी ३ औषधियुक्त लिप क्रिम, जसले भ्यासलिन वा ब्लिस्टेक्सभन्दा छिटो चिरिएको ओठ निको पार्छ।',
    ingredientComparisonEn: 'Allantoin 5mg + Glycyrrhetinic Acid 3mg + Panthenol 5mg + Vitamin E 2mg + Vitamin B6 1mg per gram (fragrance-free).',
    ingredientComparisonNe: 'एलान्टोइन + भिटामिन B6 + भिटामिन E + प्यान्थेनोल (बास्ना र रङ रहित)।',
    keyDifferencesEn: [
      'Treats painful angular cheilitis (mouth-corner cracks) overnight.',
      'Zero perfume, zero tingling phenol irritation.',
    ],
    keyDifferencesNe: [
      'मुखको कुना फाट्ने र जाडोमा ओठ चिरिने समस्या रातारात कम गर्छ।',
    ],
    travelerTipEn: 'Japan’s #1 winter souvenir from Matsumoto Kiyoshi — fits any pocket!',
    travelerTipNe: 'जाडोमा जापान घुम्ने यात्रुहरूको सर्वाधिक लोकप्रिय ओठको औषधि।',
  },
  '4987035332510': {
    // Pocari Sweat
    byCountry: {
      NP: { brandsEn: ['Jeevan Jal (ORS)', 'Electral Powder', 'Gatorade'], brandsLocal: ['जीवनजल (Jeevan Jal)', 'इलेक्ट्रल', 'गेटोरेड'], homePrice: 'रू 20–160', matchLevel: 'Exact Match' },
      IN: { brandsEn: ['Electral / ORSL Ready-to-Drink', 'Gatorade'], homePrice: '₹40–₹90', matchLevel: 'Exact Match' },
      US: { brandsEn: ['Pedialyte / Gatorade / Liquid I.V.'], homePrice: '$2.50–$4.50', matchLevel: 'Close Equivalent' },
      GB: { brandsEn: ['Dioralyte / Lucozade Sport'], homePrice: '£1.80–£3.50', matchLevel: 'Close Equivalent' },
    },
    defaultBrandsEn: ['Gatorade', 'Pedialyte / ORS', 'ORSL'],
    summaryEn: 'Japan’s ready-to-drink pharmaceutical-grade electrolyte drink — tastes like light refreshing grapefruit instead of salty ORS packets (Jeevan Jal), with balanced body-fluid ions.',
    summaryNe: 'नेपालको जीवनजल (Jeevan Jal) वा इलेक्ट्रल जस्तै नुन-पानी सन्तुलन गर्ने जापानी पेय, तर नुनिलो नभई हल्का कागती-ग्रेपफ्रुट स्वादमा चिसो पिउन मिल्ने!',
    ingredientComparisonEn: 'Isotonic Sodium + Potassium + Calcium + Magnesium + Vitamin C — 0 caffeine, 0 artificial dye, free of all 28 allergens.',
    ingredientComparisonNe: 'सोडियम, पोटासियम, क्याल्सियम, म्याग्नेसियम र भिटामिन C — क्याफिन, रङ र २८ एलर्जीबाट पूर्ण मुक्त।',
    keyDifferencesEn: [
      'Far less sugary and dye-free compared to Gatorade; much better tasting than medical ORS powder.',
      'Sold chilled in nearly every Japanese vending machine & convenience store (~¥162).',
    ],
    keyDifferencesNe: [
      'गेटोरेडभन्दा कम चिनी र रङ-रहित; जीवनजलभन्दा धेरै स्वादिलो।',
    ],
    travelerTipEn: 'Grab a 500mL bottle whenever walking in humid summer weather or recovering from stomach upset.',
    travelerTipNe: 'गर्मीमा हिँड्दा वा पखालापछिको कमजोरीमा हरेक भेन्डिङ मेसिनमा पाइन्छ।',
  },
  '4902105003374': {
    // Nissin Cup Noodle Seafood
    byCountry: {
      NP: { brandsEn: ['Wai Wai / Current Cup Noodles', 'Rara Instant Noodles'], brandsLocal: ['वाइवाइ (Wai Wai)', 'करेन्ट कप चाउचाउ'], homePrice: 'रू 60–140', matchLevel: 'Similar Category' },
      IN: { brandsEn: ['Maggi Cuppa Noodles', 'Nissin Cup Noodles India'], homePrice: '₹50–₹80', matchLevel: 'Close Equivalent' },
      US: { brandsEn: ['Nissin Cup Noodles US', 'Maruchan Instant Lunch'], homePrice: '$1.50–$2.50', matchLevel: 'Close Equivalent' },
      KR: { brandsEn: ['Nongshim Saewookang / Shin Cup'], homePrice: '₩1,400–₩1,800', matchLevel: 'Similar Category' },
    },
    defaultBrandsEn: ['Nissin Cup Noodles', 'Wai Wai Cup', 'Maggi Cuppa'],
    summaryEn: 'Far creamier and packed with real squid/egg toppings than overseas cup noodles — CRITICAL ALERT: Japanese Seafood flavor contains PORK & CHICKEN broth extract!',
    summaryNe: 'नेपालको वाइवाइ वा म्यागी कपभन्दा धेरै क्रीमी र वास्तविक स्क्विड/अण्डा भएको चाउचाउ — तर ध्यान दिनुहोस्: जापानी सीफुड स्वादमा सुँगुर र कुखुराको सुप तत्त्व हुन्छ!',
    ingredientComparisonEn: 'Wheat Noodles + Pork/Chicken/Clam/Squid Creamy Broth + Egg + Fish Cake (NOT Vegetarian & NOT Halal, unlike Indian/Nepali Veg Cup Noodles).',
    ingredientComparisonNe: 'गहुँको चाउचाउ + सुँगुर/कुखुरा/सीफुड सुप (नेपालको भेज वाइवाइ जस्तो शाकाहारी वा हलाल होइन)।',
    keyDifferencesEn: [
      'Do NOT assume "Seafood" means meat-free in Japan — always check AI Pharma’s Pork/Beef/Chicken icon grid!',
      'Try Nissin Donbei Kitsune Udon or Calbee Jagariko if you need a Pork-Free option.',
    ],
    keyDifferencesNe: [
      'जापानमा "Seafood" लेखिए पनि सुँगुरको सुप तत्त्व हुन सक्छ — सधैँ AI Pharma को एलर्जी ग्रिड जाँच्नुहोस्।',
      'सुँगुर-रहित विकल्पको लागि Donbei Udon वा Jagariko छान्नुहोस्।',
    ],
    travelerTipEn: 'Boiling water dispensers are free at most Japanese 7-Eleven, Lawson, and FamilyMart counters.',
    travelerTipNe: 'जापानका ७-इलेभेन र लसन पसलमा तातो पानी निःशुल्क पाइन्छ।',
  },
  '4956758001020': {
    // Shiroi Koibito
    byCountry: {
      NP: { brandsEn: ['Pepperidge Farm Milano / Butter Cookies (Imported)', 'Bakery White Choco Sandwich'], brandsLocal: ['ह्वाइट चकलेट बटर कुकी / मिलानो'], homePrice: 'रू 650–1,400', matchLevel: 'Similar Category' },
      US: { brandsEn: ['Pepperidge Farm Milano White Chocolate'], homePrice: '$5.50–$8.00', matchLevel: 'Close Equivalent' },
      IN: { brandsEn: ['Hide & Seek Milano / Imported Butter Cookies'], homePrice: '₹350–₹900', matchLevel: 'Similar Category' },
    },
    defaultBrandsEn: ['Pepperidge Farm Milano', 'French Langue de Chat White Chocolate'],
    summaryEn: 'Crisper, thinner, and richer in Hokkaido butter & milk than standard sandwich cookies — Japan’s undisputed #1 airport gift box.',
    summaryNe: 'सामान्य चकलेट बिस्कुटभन्दा पातलो, क्रिस्पी र होक्काइडो दूधको स्वादिलो सेतो चकलेट भएको जापानको नम्बर १ उपहार बिस्कुट।',
    ingredientComparisonEn: 'Hokkaido Butter & Cream + Egg White Langue de Chat + White Chocolate — Pork-Free & Alcohol-Free (Vegetarian with Egg/Dairy).',
    ingredientComparisonNe: 'होक्काइडो बटर, अण्डाको सेतो भाग र सेतो चकलेट — सुँगुर र मदिरा-रहित।',
    keyDifferencesEn: [
      'Individually foil-wrapped (12 pcs) with long shelf life (~4 months) — great to bring home as family gifts.',
    ],
    keyDifferencesNe: [
      '१२ वटा अलग प्याकेटमा र करिब ४ महिना टिक्ने भएकाले नेपाल/विदेश कोसेली लान उत्कृष्ट छ।',
    ],
    travelerTipEn: 'Buy Tax-Free right inside Haneda/Narita/Kansai departure duty-free shops so you don’t crush the box in luggage.',
    travelerTipNe: 'बट्टा नकुच्चियोस् भनेर विमानस्थलको ड्युटी-फ्री पसलमा कर-मुक्त किन्नुहोस्।',
  },
  '4534315000015': {
    // Tokyo Banana
    byCountry: {
      NP: { brandsEn: ['Custard Cream Sponge Roll / Lotte Choco Pie (Banana)'], brandsLocal: ['कस्टर्ड स्पन्ज केक / बनाना क्रिम केक'], homePrice: 'रू 450–900', matchLevel: 'Similar Category' },
      US: { brandsEn: ['Hostess Twinkies (Banana Custard) — much softer & fresh!'], homePrice: '$5–$8', matchLevel: 'Similar Category' },
      IN: { brandsEn: ['Britannia Gobbles / Cream Filled Sponge Cake'], homePrice: '₹200–₹500', matchLevel: 'Similar Category' },
    },
    defaultBrandsEn: ['Custard Filled Sponge Cake', 'Banana Cream Twinkies'],
    summaryEn: 'Cloud-soft steamed Japanese banana sponge with real strained banana custard — far fresher than packaged snack cakes (7-day shelf life), with trace liquor & gelatin.',
    summaryNe: 'अत्यन्त नरम वाफमा पकाएको केरा केक र कस्टर्ड क्रिम — तर मात्र ७ दिन टिक्ने र यसमा जेलाटिन र थोरै मदिरा फ्लेभर मिसाइएको हुन्छ।',
    ingredientComparisonEn: 'Real Banana Purée Custard + Egg Sponge + Gelatin + Trace Western Liquor (洋酒).',
    ingredientComparisonNe: 'वास्तविक केरा कस्टर्ड + अण्डा स्पन्ज + जेलाटिन + थोरै मदिरा फ्लेभर (शाकाहारी/हलाल होइन)।',
    keyDifferencesEn: [
      'Only lasts ~7 days — buy on your final day at Tokyo Station or airport!',
      'Contains Gelatin & trace liquor (unlike Shiroi Koibito which is gelatin- & alcohol-free).',
    ],
    keyDifferencesNe: [
      'मात्र ७ दिन टिक्ने भएकाले फर्कने दिन टोकियो स्टेसन वा एयरपोर्टमा किन्नुहोस्।',
      'यसमा जेलाटिन र थोरै मदिरा छ (शाकाहारी साथीलाई शिरोई कोइबितो दिनुहोस्)।',
    ],
    travelerTipEn: 'Pop one in the freezer for 2 hours for banana custard ice cream!',
    travelerTipNe: 'फ्रिजरमा २ घण्टा राख्दा केरा आइसक्रिम जस्तै मिठो हुन्छ।',
  },
  '4987241167012': {
    // Hada Labo Gold
    byCountry: {
      NP: { brandsEn: ['The Ordinary Hyaluronic Acid 2%', 'Neutrogena Hydro Boost', 'Cetaphil Toner'], brandsLocal: ['द अर्डिनरी हायलुरोनिक एसिड', 'न्युट्रोजिना हाइड्रो बुस्ट'], homePrice: 'रू 1,600–2,400', matchLevel: 'Close Equivalent' },
      IN: { brandsEn: ['The Ordinary HA 2% + B5', 'Minimalist Hyaluronic 2%', 'Neutrogena Hydro Boost'], homePrice: '₹700–₹1,250', matchLevel: 'Close Equivalent' },
      US: { brandsEn: ['The Ordinary Hyaluronic Acid 2% (30mL)', 'Neutrogena Hydro Boost'], homePrice: '$10–$22', matchLevel: 'Close Equivalent' },
    },
    defaultBrandsEn: ['The Ordinary Hyaluronic Acid 2%', 'Neutrogena Hydro Boost'],
    summaryEn: 'Delivers 7 molecular weights of Hyaluronic Acid in a massive 170mL bottle (~5.5x larger than a 30mL Ordinary serum!) for under ¥1,000.',
    summaryNe: 'द अर्डिनरी (The Ordinary) को ३०mL सेरमभन्दा झन्डै ६ गुणा ठूलो १७०mL बोतलमा ७ प्रकारको हायलुरोनिक एसिड — त्यो पनि ¥९९० मै!',
    ingredientComparisonEn: '7 types of Hyaluronic Acid (including fermented & 3D HA) — zero fragrance, zero ethanol, zero parabens.',
    ingredientComparisonNe: '७ प्रकारको हायलुरोनिक एसिड — बास्ना, मदिरा र प्याराबेन पूर्ण रहित।',
    keyDifferencesEn: [
      'Huge value: 170mL in Japan costs ~रू 890 NPR vs. रू 1,800+ for 30mL serums back home.',
    ],
    keyDifferencesNe: [
      'नेपाल वा विदेशमा ३०mL सेरमको मूल्यभन्दा आधा मूल्यमा १७०mL पाइन्छ।',
    ],
    travelerTipEn: 'Refill pouches are even lighter for packing in checked suitcases!',
    travelerTipNe: 'सुटकेसमा बोक्न सजिलो र सस्तो रिफिल प्याक पनि पाइन्छ।',
  },
  '4987241169658': {
    // Melano CC
    byCountry: {
      NP: { brandsEn: ['Garnier Vitamin C Serum', 'Minimalist / The Ordinary Vitamin C'], brandsLocal: ['गार्नियर भिटामिन C सेरम', 'मिनिमलिस्ट भिटामिन C'], homePrice: 'रू 1,100–1,900', matchLevel: 'Close Equivalent' },
      IN: { brandsEn: ['Minimalist Vitamin C 10%', 'Garnier Bright Complete Vitamin C'], homePrice: '₹599–₹799', matchLevel: 'Close Equivalent' },
      US: { brandsEn: ['La Roche-Posay Vitamin C10', 'TruSkin Vitamin C Serum'], homePrice: '$20–$45', matchLevel: 'Close Equivalent' },
    },
    defaultBrandsEn: ['Garnier Vitamin C Serum', 'La Roche-Posay Vitamin C'],
    summaryEn: 'Stabilized pure L-Ascorbic Acid + Vitamin E in an airtight Japanese aluminum drop tube that never oxidizes brown like glass dropper serums.',
    summaryNe: 'गार्नियर वा मिनिमलिस्ट भिटामिन C सेरम जस्तै तर हावा नपस्ने जापानी एल्युमिनियम ट्युबमा भएकाले शुद्ध भिटामिन C कहिल्यै बिग्रँदैन।',
    ingredientComparisonEn: 'Pure Active Vitamin C (L-Ascorbic Acid) + Vitamin E + Dipotassium Glycyrrhizate + Isopropyl Methylphenol (acne care).',
    ingredientComparisonNe: 'शुद्ध भिटामिन C + भिटामिन E + डन्डीफोर प्रतिरोधी तत्त्व।',
    keyDifferencesEn: [
      'Airtight 1-drop nozzle keeps pure Vitamin C fresh for 5–6 months without refrigeration.',
    ],
    keyDifferencesNe: [
      'एक-एक थोपा आउने सिल ट्युब भएकाले ५–६ महिनासम्म ताजा रहन्छ।',
    ],
    travelerTipEn: 'Always follow with sunscreen if applied in the morning.',
    travelerTipNe: 'बिहान लगाउँदा सधैँ सनस्क्रिन सँगै लगाउनुहोस्।',
  },
};

function formatHomePrice(priceJpy: number, meta: CountryMeta): string {
  const converted = priceJpy * meta.ratePerJpy;
  if (meta.code === 'KR' || meta.code === 'VN' || meta.code === 'NP' || meta.code === 'IN' || meta.code === 'TW') {
    return `${meta.symbol}${Math.round(converted).toLocaleString()} ${meta.currency}`;
  }
  return `${meta.symbol}${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${meta.currency}`;
}

export function compareProductForCountry(
  product: Product,
  countryCodeRaw: string
): CountryComparisonResult {
  const code = (countryCodeRaw.toUpperCase() in SUPPORTED_COUNTRIES
    ? countryCodeRaw.toUpperCase()
    : 'NP') as CountryCode;
  const meta = SUPPORTED_COUNTRIES[code];
  const japanPriceInHomeCurrency = formatHomePrice(product.priceJpy || 500, meta);

  const spec = PRODUCT_EQUIVALENTS[product.barcode];
  if (spec) {
    const localMatch = spec.byCountry[code];
    return {
      barcode: product.barcode,
      countryCode: code,
      countryName: meta.name,
      countryFlag: meta.flag,
      currencyCode: meta.currency,
      currencySymbol: meta.symbol,
      estimatedHomePriceText: localMatch?.homePrice || japanPriceInHomeCurrency,
      japanPriceJpy: product.priceJpy,
      japanPriceInHomeCurrency,
      equivalentBrandsEn: localMatch?.brandsEn || spec.defaultBrandsEn,
      equivalentBrandsLocal: localMatch?.brandsLocal,
      matchLevel: localMatch?.matchLevel || 'Close Equivalent',
      summaryEn: spec.summaryEn,
      summaryNe: spec.summaryNe,
      ingredientComparisonEn: spec.ingredientComparisonEn,
      ingredientComparisonNe: spec.ingredientComparisonNe,
      keyDifferencesEn: spec.keyDifferencesEn,
      keyDifferencesNe: spec.keyDifferencesNe,
      travelerTipEn: spec.travelerTipEn,
      travelerTipNe: spec.travelerTipNe,
    };
  }

  // Intelligent category & active-ingredient based home-country comparator for all remaining catalog items
  const enTr = product.translations.en;
  const categoryEquivalents: Record<
    Product['category'],
    {
      np: string[];
      us: string[];
      in: string[];
      other: string[];
      summaryEn: string;
      summaryNe: string;
      tipEn: string;
      tipNe: string;
    }
  > = {
    medicine: {
      np: ['Local Pharmacy OTC Equivalent (Nepal/India)', 'Himalaya / Cipla Topical Care'],
      us: ['CVS / Walgreens OTC Pharmacy Equivalent'],
      in: ['Apollo Pharmacy / Cipla OTC Equivalent'],
      other: ['Local Pharmacy OTC Care'],
      summaryEn: `Japanese ${product.otcClass || 'OTC'} formula (${product.originalNameJa}) regulated under Japan’s strict MHLW pharmacy standards with clearly labeled active dosages.`,
      summaryNe: `जापानको स्वास्थ्य मन्त्रालय (MHLW) द्वारा प्रमाणित ${product.otcClass || 'OTC'} औषधि — स्पष्ट सक्रिय तत्त्व र उमेर अनुसारको मात्रा सहित।`,
      tipEn: 'Keep the original Japanese box & ingredient leaflet when returning through customs.',
      tipNe: 'स्वदेश फर्कँदा भन्सारको लागि मूल जापानी बट्टा र पर्चा सुरक्षित राख्नुहोस्।',
    },
    snacks: {
      np: ['Local Supermarket Biscuits / Chips / Instant Noodles (Wai Wai / Britannia)'],
      us: ['US Supermarket Snacks / Chocolate / Cup Noodles'],
      in: ['Britannia / Lay’s / Maggi Local Equivalent'],
      other: ['Local Supermarket Confectionery & Snacks'],
      summaryEn: `Japanese domestic recipe of ${enTr?.title || product.originalNameJa} — typically less overly sweet, crisper texture, and individually wrapped for sharing.`,
      summaryNe: `जापानी घरेलु स्वादमा बनाइएको ${product.brand} खाजा — सामान्यतया कम गुलियो, बढी क्रिस्पी र कोसेली दिन मिल्ने सफा प्याकिङमा आउँछ।`,
      tipEn: 'Check AI Pharma’s 28-Allergen Matrix for hidden Pork, Gelatin, Alcohol, or Fish dashi.',
      tipNe: 'सुँगुर, जेलाटिन, मदिरा वा माछाको तत्त्व थाहा पाउन AI Pharma को एलर्जी ग्रिड जाँच्नुहोस्।',
    },
    beverages: {
      np: ['Local Bottled Beverage / Probiotic / Soda (Yakult / Sprite / Cold Coffee)'],
      us: ['US Bottled Coffee / Probiotic / Craft Soda'],
      in: ['Yakult India / Paper Boat / Iced Coffee'],
      other: ['Local Ready-to-Drink Beverage'],
      summaryEn: `Japanese domestic bottled drink crafted for clean, crisp taste with lower sugar than most international versions.`,
      summaryNe: `विदेशी पेय पदार्थको तुलनामा कम चिनी र स्वच्छ स्वादमा बनाइएको जापानी पेय पदार्थ।`,
      tipEn: 'Available chilled at Japanese vending machines, 7-Eleven, Lawson, and FamilyMart.',
      tipNe: 'जापानका भेन्डिङ मेसिन र ७-इलेभेन/लसन पसलमा चिसो पाइन्छ।',
    },
    cosmetics: {
      np: ['Cetaphil / Neutrogena / CeraVe / Garnier (Imported)'],
      us: ['CeraVe / La Roche-Posay / Neutrogena / Supergoop'],
      in: ['Minimalist / Cetaphil / Neutrogena / La Roche-Posay'],
      other: ['International Dermatological Skincare'],
      summaryEn: `Japanese drugstore skincare renowned for feather-light non-sticky textures, high UV protection (PA++++), and fragrance-free value.`,
      summaryNe: `चिपचिप नहुने हल्का बनावट र उच्च गुणस्तरको जापानी छाला/कपाल हेरचाह उत्पादन — विदेशभन्दा जापानमा निकै सस्तो पाइन्छ।`,
      tipEn: 'Combine 10% Tax-Free with Matsumoto Kiyoshi, Sundrug, or Don Quijote coupons.',
      tipNe: 'मात्सुमोतो कियोशी, सन्ड्रग वा डोन किहोतेमा १०% कर-मुक्त + अतिरिक्त कुपन प्रयोग गर्नुहोस्।',
    },
    daily: {
      np: ['Dettol / Colgate / Febreze Household Goods'],
      us: ['Colgate / Dial / Febreze / Pokémon TCG'],
      in: ['Dettol / Colgate / Ambi Pur'],
      other: ['Everyday Household & Hobby Goods'],
      summaryEn: `Japanese daily care & lifestyle product engineered with high-precision formulas (e.g., 1450ppm fluoride or ultra-fine non-aerosol mists).`,
      summaryNe: `उच्च जापानी प्रविधिमा बनेको दैनिक प्रयोगको सामग्री।`,
      tipEn: 'Eligible for Tax-Free shopping when your store basket reaches ¥5,000 pre-tax.',
      tipNe: 'पसलको कुल बिल ¥५,००० (कर बाहेक) पुगेमा १०% कर-मुक्त छुट पाइन्छ।',
    },
  };

  const cat = categoryEquivalents[product.category];
  const brands = code === 'NP' ? cat.np : code === 'US' ? cat.us : code === 'IN' ? cat.in : cat.other;
  const allergenTextEn =
    product.allergens.length > 0
      ? `Japanese label declares: ${product.allergens.join(', ')}.`
      : 'Free of Japan’s major listed allergens.';
  const allergenTextNe =
    product.allergens.length > 0
      ? `जापानी लेबलमा उल्लेखित एलर्जी: ${product.allergens.join(', ')}।`
      : 'जापानका मुख्य एलर्जी तत्त्वहरू उल्लेख छैनन्।';

  return {
    barcode: product.barcode,
    countryCode: code,
    countryName: meta.name,
    countryFlag: meta.flag,
    currencyCode: meta.currency,
    currencySymbol: meta.symbol,
    estimatedHomePriceText: `~${formatHomePrice(Math.round((product.priceJpy || 500) * 1.25), meta)} (imported est.)`,
    japanPriceJpy: product.priceJpy,
    japanPriceInHomeCurrency,
    equivalentBrandsEn: brands,
    matchLevel: 'Similar Category',
    summaryEn: cat.summaryEn,
    summaryNe: cat.summaryNe,
    ingredientComparisonEn: product.medicineDetails
      ? `Key actives: ${product.medicineDetails.activeIngredients.map((a) => `${a.nameEn} (${a.amount})`).join(', ')}.`
      : allergenTextEn,
    ingredientComparisonNe: product.medicineDetails
      ? `मुख्य सक्रिय तत्त्व: ${product.medicineDetails.activeIngredients.map((a) => `${a.nameEn} (${a.amount})`).join(', ')}।`
      : allergenTextNe,
    keyDifferencesEn: [
      `Japan shelf price ¥${product.priceJpy.toLocaleString()} (≈ ${japanPriceInHomeCurrency}) — often 25–45% cheaper than importing into ${meta.name}.`,
      allergenTextEn,
    ],
    keyDifferencesNe: [
      `जापानको पसल मूल्य ¥${product.priceJpy.toLocaleString()} (करिब ${japanPriceInHomeCurrency}) — ${meta.name} मा आयात गरिएकोभन्दा सस्तो पर्छ।`,
      allergenTextNe,
    ],
    travelerTipEn: cat.tipEn,
    travelerTipNe: cat.tipNe,
  };
}
