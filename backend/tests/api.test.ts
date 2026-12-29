import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createPaykeServer } from '../src/server.ts';
import type { PaykeServerContext } from '../src/server.ts';

describe('AI Pharma Unified Backend API v5 (110 Japan + Global OTC Medicines, 12 Languages, OpenFDA & AI Consultant)', () => {
  let ctx: PaykeServerContext;
  let baseUrl: string;
  let authToken: string;

  before(async () => {
    ctx = createPaykeServer({
      dbPath: ':memory:',
      enableExternalLookup: false,
      rateLimitMax: 200,
    });
    await new Promise<void>((resolve) => {
      ctx.server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = ctx.server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await ctx.close();
  });

  it('GET /api/health returns 110 unified Japan + Global products, 12 languages (incl. Nepali & Hindi), and 10 store coupons', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      status: string;
      service: string;
      version: string;
      supportedLanguages: string[];
      openFdaEnabled: boolean;
      wikipediaEnabled: boolean;
      database: { totalProducts: number; totalTranslations: number; totalCoupons: number };
    };
    assert.equal(data.status, 'ok');
    assert.equal(data.service, 'ai-pharma-unified-api');
    assert.equal(data.version, '5.0.0');
    assert.equal(data.supportedLanguages.length, 12);
    assert.ok(data.supportedLanguages.includes('ne'));
    assert.ok(data.supportedLanguages.includes('hi'));
    assert.ok(data.supportedLanguages.includes('fr'));
    assert.equal(data.openFdaEnabled, true);
    assert.equal(data.wikipediaEnabled, true);
    assert.equal(data.database.totalProducts, 110);
    assert.ok(data.database.totalTranslations >= 800);
    assert.equal(data.database.totalCoupons, 10);
  });

  it('GET /api/products?country=India and barcode aliases / loyalty vouchers work seamlessly', async () => {
    const indiaRes = await fetch(`${baseUrl}/api/products?country=India`);
    assert.equal(indiaRes.status, 200);
    const indiaData = (await indiaRes.json()) as { products: Array<{ brand: string; originCountry: string; imageUrl: string }> };
    assert.ok(indiaData.products.length >= 8);
    assert.ok(indiaData.products.some((p) => /Dolo 650/i.test(p.brand)));
    assert.ok(indiaData.products.every((p) => p.originCountry === 'India'));

    // Barcode alias (Tylenol check-digit variant 300450449107 -> 300450449108)
    const aliasRes = await fetch(`${baseUrl}/api/products/300450449107?lang=ne`);
    assert.equal(aliasRes.status, 200);
    const aliasData = (await aliasRes.json()) as { product: { barcode: string; brand: string; originCountry: string } };
    assert.equal(aliasData.product.barcode, '300450449108');
    assert.equal(aliasData.product.originCountry, 'USA');

    // Loyalty voucher scanning (PAYKE* / AIPHARMA*)
    const vchRes = await fetch(`${baseUrl}/api/products/AIPHARMA10-TEST99?lang=en`);
    assert.equal(vchRes.status, 200);
    const vchData = (await vchRes.json()) as { product: { source: string; barcode: string } };
    assert.equal(vchData.product.source, 'loyalty_voucher');
    assert.equal(vchData.product.barcode, 'AIPHARMA10-TEST99');

    // Local PharmaGlobe PNG media serving
    const pgImgRes = await fetch(`${baseUrl}/media/products/pg_med_0.png`);
    assert.equal(pgImgRes.status, 200);
    assert.equal(pgImgRes.headers.get('content-type'), 'image/png');
  });

  it('GET /api/global/search and POST /api/pharma/consult match global medicines & return grounded recommendations', async () => {
    const searchRes = await fetch(`${baseUrl}/api/global/search?q=Paracetamol&live=0`);
    assert.equal(searchRes.status, 200);
    const searchData = (await searchRes.json()) as { localCount: number; products: Array<{ brand: string }> };
    assert.ok(searchData.localCount >= 5);

    const consultRes = await fetch(`${baseUrl}/api/pharma/consult`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: 'I have a severe headache and fever in Tokyo, what OTC medicine works?',
        targetLanguage: 'en',
        homeCountry: 'Nepal',
      }),
    });
    assert.equal(consultRes.status, 200);
    const consultData = (await consultRes.json()) as {
      answer: string;
      suggestedBarcodes: string[];
      safetyHighlights: string[];
    };
    assert.ok(consultData.answer.length > 40);
    assert.ok(consultData.suggestedBarcodes.length >= 2);
    assert.ok(consultData.safetyHighlights.length >= 1);
  });

  it('GET /api/products/:barcode/compare returns Nepal & US product equivalents in both English and Nepali', async () => {
    const res = await fetch(`${baseUrl}/api/products/4987188100578/compare?country=NP`);
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      comparison: {
        countryCode: string;
        currencyCode: string;
        equivalentBrandsEn: string[];
        summaryEn: string;
        summaryNe: string;
      };
    };
    assert.equal(data.comparison.countryCode, 'NP');
    assert.equal(data.comparison.currencyCode, 'NPR');
    assert.ok(data.comparison.equivalentBrandsEn.some((b) => /Moov|Volini/i.test(b)));
    assert.ok(data.comparison.summaryEn.length > 20);
    assert.ok(data.comparison.summaryNe.includes('मुभ'));
  });

  it('GET /api/stores/nearby ranks closest Japanese stores carrying the product by GPS coordinates', async () => {
    const res = await fetch(`${baseUrl}/api/stores/nearby?lat=35.6595&lng=139.7004&barcode=4987188100578`);
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      usingLiveJapanGps: boolean;
      stores: Array<{ chainNameEn: string; distanceKm: number; googleMapsUrl: string }>;
    };
    assert.equal(data.usingLiveJapanGps, true);
    assert.ok(data.stores.length >= 3);
    assert.ok(data.stores[0].distanceKm < 1.0);
    assert.ok(data.stores[0].googleMapsUrl.includes('google.com/maps'));

    // Also verifies outside-Japan fallback (e.g. Kathmandu GPS -> shows Tokyo Shibuya reference branches)
    const outsideRes = await fetch(`${baseUrl}/api/stores/nearby?lat=27.7172&lng=85.3240&city=osaka&barcode=4987033409060`);
    assert.equal(outsideRes.status, 200);
    const outsideData = (await outsideRes.json()) as { outsideJapanNotice: boolean; referenceArea: string };
    assert.equal(outsideData.outsideJapanNotice, true);
    assert.ok(outsideData.referenceArea.includes('Osaka'));
  });

  it('GET /media/products/:filename serves real locally cached Japanese product JPEG photos', async () => {
    const res = await fetch(`${baseUrl}/media/products/4987188100578.jpg`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'image/jpeg');
    const buf = await res.arrayBuffer();
    assert.ok(buf.byteLength > 10000);
  });

  it('GET /api/products?category=medicine&symptom=stomach_gi returns Ohta Isan & Seirogan with clinical medicineDetails', async () => {
    const res = await fetch(`${baseUrl}/api/products?category=medicine&symptom=stomach_gi`);
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      products: Array<{
        barcode: string;
        medicineDetails: { otcClassJa: string; activeIngredients: unknown[]; dosageRules: unknown[] };
      }>;
    };
    assert.ok(data.products.length >= 2);
    const ohta = data.products.find((p) => p.barcode === '4987033409060');
    assert.ok(ohta);
    assert.equal(ohta.medicineDetails.otcClassJa, '第2類医薬品');
    assert.ok(ohta.medicineDetails.activeIngredients.length >= 3);
    assert.ok(ohta.medicineDetails.dosageRules.length >= 3);
  });

  it('POST /api/pharma/ask answers age/dosage medicine questions and personal food allergen conflicts', async () => {
    const medRes = await fetch(`${baseUrl}/api/pharma/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        barcode: '4987033409060',
        question: 'Is this safe for a 6 year old child?',
        targetLanguage: 'en',
      }),
    });
    assert.equal(medRes.status, 200);
    const medData = (await medRes.json()) as { answer: string; safetyHighlights: string[] };
    assert.ok(medData.answer.includes('8'));
    assert.ok(medData.safetyHighlights.some((h) => h.includes('第2類医薬品')));

    const foodRes = await fetch(`${baseUrl}/api/pharma/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        barcode: '4534315000015',
        question: 'Is Tokyo Banana halal and gelatin free?',
        targetLanguage: 'en',
        userAllergens: ['Milk / Dairy'],
      }),
    });
    assert.equal(foodRes.status, 200);
    const foodData = (await foodRes.json()) as { answer: string; safetyHighlights: string[] };
    assert.ok(foodData.answer.includes('Gelatin = YES'));
    assert.ok(foodData.safetyHighlights.some((h) => h.includes('Personal Allergy Conflict')));
  });

  it('GET /api/products/:barcode resolves real JAN product with Japanese ingredients, nutrition & coupons', async () => {
    const res = await fetch(`${baseUrl}/api/products/4902105003374?lang=vi`);
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      product: {
        ingredientsJa: string;
        allergens: string[];
        nutrition: { energyKcal: number };
        applicableStoreIds: string[];
        translations: Record<string, { title: string }>;
      };
    };
    assert.ok(data.product.ingredientsJa.includes('ポーク調味料'));
    assert.ok(data.product.allergens.includes('Pork'));
    assert.equal(data.product.nutrition.energyKcal, 340);
    assert.ok(data.product.applicableStoreIds.includes('don-quijote'));
    assert.ok(data.product.translations.vi.title.includes('Nissin'));
  });

  it('GET /api/coupons and POST /api/coupons/:id/redeem work with Don Quijote & Matsumoto Kiyoshi', async () => {
    const listRes = await fetch(`${baseUrl}/api/coupons`);
    assert.equal(listRes.status, 200);
    const listData = (await listRes.json()) as { coupons: Array<{ id: string; storeNameEn: string; redemptionCount: number }> };
    const donki = listData.coupons.find((c) => c.id === 'cpn-donki');
    assert.ok(donki);
    assert.equal(donki.storeNameEn, 'Don Quijote');

    const redeemRes = await fetch(`${baseUrl}/api/coupons/cpn-donki/redeem`, { method: 'POST' });
    assert.equal(redeemRes.status, 200);
    const redeemData = (await redeemRes.json()) as { coupon: { redemptionCount: number } };
    assert.equal(redeemData.coupon.redemptionCount, donki.redemptionCount + 1);
  });

  it('GET /api/products filters out Pork & Milk allergens cleanly', async () => {
    const res = await fetch(`${baseUrl}/api/products?category=snacks&excludeAllergens=Pork,Milk`);
    assert.equal(res.status, 200);
    const data = (await res.json()) as { products: Array<{ barcode: string; allergens: string[] }> };
    assert.ok(data.products.length >= 1);
    for (const p of data.products) {
      assert.ok(!p.allergens.some((a) => /pork|milk/i.test(a)));
    }
  });

  it('Auth, Payke Points, Allergen Shield, History, and Favorites sync cleanly', async () => {
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'hana@example.com',
        password: 'password123',
        displayName: 'Hana',
        country: 'Taiwan',
        countryFlag: '🇹🇼',
        preferredLanguage: 'zh-TW',
      }),
    });
    assert.equal(regRes.status, 201);
    const regData = (await regRes.json()) as { token: string; user: { paykePoints: number; referralCode: string } };
    assert.equal(regData.user.paykePoints, 100);
    assert.ok(regData.user.referralCode.startsWith('AP-'));
    authToken = regData.token;

    // Scanning awards +10 points
    await fetch(`${baseUrl}/api/products/4550516493583?lang=zh-TW`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const meData = (await meRes.json()) as { user: { paykePoints: number } };
    assert.equal(meData.user.paykePoints, 110);

    const patchRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ allergenProfile: ['Pork', 'Shellfish'] }),
    });
    assert.equal(patchRes.status, 200);
  });

  it('POST /api/products/:barcode/reviews updates rating and awards points', async () => {
    const revRes = await fetch(`${baseUrl}/api/products/4987241169658/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ rating: 5, comment: 'Melano CC faded my acne marks in 3 weeks!' }),
    });
    assert.equal(revRes.status, 201);
    const revData = (await revRes.json()) as { product: { reviewCount: number } };
    assert.equal(revData.product.reviewCount, 3);
  });

  it('POST /api/ocr/translate extracts Japanese allergens, pork/gelatin, and alcohol warnings', async () => {
    const ocrRes = await fetch(`${baseUrl}/api/ocr/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        labelTextJa: '原材料名：小麦粉、全粉乳、豚肉エキス、ゼラチン、洋酒、大豆由来レシチン',
        targetLanguage: 'en',
      }),
    });
    assert.equal(ocrRes.status, 200);
    const ocrData = (await ocrRes.json()) as {
      result: { detectedAllergens: string[]; dietaryNotes: string[] };
    };
    assert.ok(ocrData.result.detectedAllergens.includes('Wheat (Gluten)'));
    assert.ok(ocrData.result.detectedAllergens.includes('Milk / Dairy'));
    assert.ok(ocrData.result.dietaryNotes.some((n) => n.includes('Pork')));
    assert.ok(ocrData.result.dietaryNotes.some((n) => n.includes('Alcohol')));
  });

  it('Payke Chat Proxy order creation and concierge chat work end-to-end', async () => {
    const orderRes = await fetch(`${baseUrl}/api/proxy-orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({
        items: [{ barcode: '4550516493583', title: 'Fino Hair Mask', priceJpy: 980, quantity: 2 }],
        destinationCountry: 'Taiwan',
        shippingAddress: 'Taipei 101',
      }),
    });
    assert.equal(orderRes.status, 201);
    const { order } = (await orderRes.json()) as { order: { id: string; subtotalJpy: number } };
    assert.equal(order.subtotalJpy, 1960);

    const msgRes = await fetch(`${baseUrl}/api/proxy-orders/${order.id}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ text: 'Please confirm DHL express shipping' }),
    });
    assert.equal(msgRes.status, 201);
    const msgData = (await msgRes.json()) as { order: { chatMessages: unknown[] } };
    assert.equal(msgData.order.chatMessages.length, 3);
  });

  it('Rate limiter enforces 429 when limit exceeded', async () => {
    const tightServer = createPaykeServer({
      dbPath: ':memory:',
      enableExternalLookup: false,
      rateLimitMax: 2,
      rateLimitWindowMs: 60_000,
    });
    await new Promise<void>((resolve) => tightServer.server.listen(0, '127.0.0.1', () => resolve()));
    const addr = tightServer.server.address() as AddressInfo;
    const url = `http://127.0.0.1:${addr.port}/api/health`;
    try {
      assert.equal((await fetch(url)).status, 200);
      assert.equal((await fetch(url)).status, 200);
      assert.equal((await fetch(url)).status, 429);
    } finally {
      await tightServer.close();
    }
  });
});
