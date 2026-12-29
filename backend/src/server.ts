import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { PaykeDatabase } from './db/database.ts';
import { TtlLruCache } from './db/cache.ts';
import { lookupExternalBarcode } from './services/externalBarcode.ts';
import {
  buildLoyaltyVoucherProduct,
  fetchWikipediaMedicineSummary,
  searchOpenFdaByName,
} from './services/globalMedResolvers.ts';
import { TranslationService } from './services/translationService.ts';
import { PretranslateWorker } from './services/pretranslateWorker.ts';
import { PharmaAdvisorService } from './services/pharmaAdvisor.ts';
import { compareProductForCountry, SUPPORTED_COUNTRIES } from './services/countryCompareService.ts';
import { findNearbyStoresForProduct, JAPAN_CITY_CENTERS } from './services/nearbyStoresService.ts';
import { SlidingWindowRateLimiter } from './middleware/rateLimiter.ts';
import { SUPPORTED_LANGUAGES } from './types.ts';
import type {
  Product,
  ProductCategory,
  ProxyOrderItem,
  SupportedLanguage,
  UserProfile,
} from './types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PRODUCTS_MEDIA_DIR = path.resolve(__dirname, '../public/products');

export interface PaykeServerOptions {
  dbPath?: string;
  enableExternalLookup?: boolean;
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
}

export interface PaykeServerContext {
  server: http.Server;
  db: PaykeDatabase;
  cache: TtlLruCache<Product>;
  translator: TranslationService;
  worker: PretranslateWorker;
  close: () => Promise<void>;
}

const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10MB for base64 label photos

function sendJson(res: ServerResponse, status: number, payload: unknown, extraHeaders?: Record<string, string>): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Gemini-Api-Key',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

async function parseJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw.trim() ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function getBearerToken(req: IncomingMessage): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function normalizeLanguage(raw: unknown): SupportedLanguage {
  const s = String(raw || 'en') as SupportedLanguage;
  return SUPPORTED_LANGUAGES.includes(s) ? s : 'en';
}

export function createPaykeServer(options: PaykeServerOptions = {}): PaykeServerContext {
  const dbPath = options.dbPath || 'backend/data/aipharma.db';
  const enableExternalLookup = options.enableExternalLookup ?? true;
  const db = new PaykeDatabase(dbPath);
  const cache = new TtlLruCache<Product>(500, 5 * 60 * 1000);
  const translator = new TranslationService();
  const pharmaAdvisor = new PharmaAdvisorService();
  const worker = new PretranslateWorker(db, cache, translator);
  const rateLimiter = new SlidingWindowRateLimiter(
    options.rateLimitMax ?? 180,
    options.rateLimitWindowMs ?? 60_000
  );

  // Pre-warm cache with top scanned products on boot
  worker.warmPopularCache(30);

  const server = http.createServer(async (req, res) => {
    const method = req.method || 'GET';
    if (method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Gemini-Api-Key',
      });
      res.end();
      return;
    }

    // Serve local verified Japanese medicine & food product photos directly without eating API rate limit
    const reqUrlStr = req.url || '/';
    if (method === 'GET' && reqUrlStr.startsWith('/media/products/')) {
      const rawFile = decodeURIComponent(reqUrlStr.split('?')[0].slice('/media/products/'.length));
      if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(rawFile)) {
        res.writeHead(400, { 'Access-Control-Allow-Origin': '*' });
        res.end('Invalid filename');
        return;
      }
      const fullPath = path.join(PRODUCTS_MEDIA_DIR, rawFile);
      if (!fs.existsSync(fullPath)) {
        res.writeHead(404, { 'Access-Control-Allow-Origin': '*' });
        res.end('Not found');
        return;
      }
      const ext = path.extname(rawFile).toLowerCase();
      const contentType =
        ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      const bytes = fs.readFileSync(fullPath);
      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': String(bytes.length),
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=300',
      });
      res.end(bytes);
      return;
    }

    const clientIp = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local');
    const rateDecision = rateLimiter.check(clientIp);
    const rateHeaders: Record<string, string> = {
      'X-RateLimit-Limit': String(rateDecision.limit),
      'X-RateLimit-Remaining': String(rateDecision.remaining),
    };

    if (!rateDecision.allowed) {
      sendJson(
        res,
        429,
        { error: 'Too many requests. Please slow down.', retryAfterSeconds: rateDecision.retryAfterSeconds },
        { ...rateHeaders, 'Retry-After': String(rateDecision.retryAfterSeconds) }
      );
      return;
    }

    try {
      const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';
      const currentUser: UserProfile | null = db.getUserByToken(getBearerToken(req));

      // ---- HEALTH & ANALYTICS ----
      if (method === 'GET' && (pathname === '/' || pathname === '/api/health')) {
        sendJson(
          res,
          200,
          {
            status: 'ok',
            service: 'ai-pharma-unified-api',
            version: '5.0.0',
            geminiEnabled: translator.isGeminiEnabled,
            openFdaEnabled: true,
            wikipediaEnabled: true,
            yahooJanEnabled: Boolean(process.env.YAHOO_JAPAN_CLIENT_ID),
            rakutenJanEnabled: Boolean(process.env.RAKUTEN_APP_ID),
            supportedLanguages: SUPPORTED_LANGUAGES,
            cache: cache.stats(),
            worker: worker.stats(),
            database: db.getStatsSummary(),
          },
          rateHeaders
        );
        return;
      }

      // ---- STORE COUPONS ----
      if (method === 'GET' && pathname === '/api/coupons') {
        const storeCategory = parsedUrl.searchParams.get('category') || 'all';
        const coupons = db.listCoupons(storeCategory);
        sendJson(res, 200, { count: coupons.length, coupons }, rateHeaders);
        return;
      }

      const couponRedeemMatch = pathname.match(/^\/api\/coupons\/([^/]+)\/redeem$/);
      if (method === 'POST' && couponRedeemMatch) {
        const couponId = decodeURIComponent(couponRedeemMatch[1]);
        const coupon = db.redeemCoupon(couponId, currentUser?.id ?? null);
        if (!coupon) {
          sendJson(res, 404, { error: 'Coupon not found.' }, rateHeaders);
          return;
        }
        sendJson(
          res,
          200,
          { coupon, pointsAwarded: currentUser ? 20 : 0 },
          rateHeaders
        );
        return;
      }

      if (method === 'GET' && pathname === '/api/analytics/summary') {
        sendJson(
          res,
          200,
          {
            ...db.getStatsSummary(),
            cache: cache.stats(),
            geminiEnabled: translator.isGeminiEnabled,
          },
          rateHeaders
        );
        return;
      }

      // ---- AUTH & USER PROFILE ----
      if (method === 'POST' && pathname === '/api/auth/register') {
        const body = await parseJsonBody(req);
        const email = String(body.email || '').trim();
        const password = String(body.password || '');
        const displayName = String(body.displayName || '').trim();

        if (!email || !email.includes('@') || password.length < 6) {
          sendJson(res, 400, { error: 'Valid email and password (min 6 characters) are required.' }, rateHeaders);
          return;
        }
        try {
          const result = db.registerUser({
            email,
            password,
            displayName: displayName || email.split('@')[0],
            country: body.country ? String(body.country) : undefined,
            countryFlag: body.countryFlag ? String(body.countryFlag) : undefined,
            preferredLanguage: normalizeLanguage(body.preferredLanguage),
          });
          sendJson(res, 201, result, rateHeaders);
        } catch (err) {
          if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
            sendJson(res, 409, { error: 'An account with this email already exists.' }, rateHeaders);
            return;
          }
          throw err;
        }
        return;
      }

      if (method === 'POST' && pathname === '/api/auth/login') {
        const body = await parseJsonBody(req);
        const result = db.loginUser(String(body.email || ''), String(body.password || ''));
        if (!result) {
          sendJson(res, 401, { error: 'Invalid email or password.' }, rateHeaders);
          return;
        }
        sendJson(res, 200, result, rateHeaders);
        return;
      }

      if (method === 'GET' && pathname === '/api/auth/me') {
        if (!currentUser) {
          sendJson(res, 401, { error: 'Authentication required.' }, rateHeaders);
          return;
        }
        sendJson(res, 200, { user: currentUser }, rateHeaders);
        return;
      }

      if (method === 'PATCH' && pathname === '/api/auth/profile') {
        if (!currentUser) {
          sendJson(res, 401, { error: 'Authentication required.' }, rateHeaders);
          return;
        }
        const body = await parseJsonBody(req);
        const updated = db.updateUserProfile(currentUser.id, {
          displayName: body.displayName !== undefined ? String(body.displayName) : undefined,
          country: body.country !== undefined ? String(body.country) : undefined,
          countryFlag: body.countryFlag !== undefined ? String(body.countryFlag) : undefined,
          preferredLanguage: body.preferredLanguage !== undefined ? normalizeLanguage(body.preferredLanguage) : undefined,
          allergenProfile: Array.isArray(body.allergenProfile) ? body.allergenProfile.map(String) : undefined,
          dietaryPreferences: Array.isArray(body.dietaryPreferences) ? body.dietaryPreferences.map(String) : undefined,
        });
        sendJson(res, 200, { user: updated }, rateHeaders);
        return;
      }

      // ---- PRODUCTS & BARCODE LOOKUP ----
      if (method === 'GET' && pathname === '/api/products') {
        const category = parsedUrl.searchParams.get('category') || 'all';
        const symptom = parsedUrl.searchParams.get('symptom') || 'all';
        const country = parsedUrl.searchParams.get('country') || 'all';
        const query = parsedUrl.searchParams.get('q') || '';
        const sort = (parsedUrl.searchParams.get('sort') || 'rank') as
          | 'rank'
          | 'rating'
          | 'scans'
          | 'price_asc'
          | 'price_desc';
        const excludeRaw = parsedUrl.searchParams.get('excludeAllergens') || '';
        const excludeAllergens = excludeRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        const products = db.listProducts({ category, symptom, country, query, sort, excludeAllergens });
        sendJson(res, 200, { count: products.length, products }, rateHeaders);
        return;
      }

      // ---- GLOBAL LIVE MEDICINE SEARCH (Local 110 DB -> OpenFDA -> Wikipedia REST API) ----
      if (method === 'GET' && pathname === '/api/global/search') {
        const query = (parsedUrl.searchParams.get('q') || '').trim();
        const includeLive = parsedUrl.searchParams.get('live') !== '0' && enableExternalLookup;
        if (query.length < 2) {
          sendJson(res, 400, { error: 'Query parameter q (min 2 chars) is required.' }, rateHeaders);
          return;
        }
        const localMatches = db.listProducts({ query, sort: 'rank' });
        let fdaMatches: Product[] = [];
        let wikiMatch: Product | null = null;
        if (includeLive && localMatches.length < 3) {
          const [fdaRes, wikiRes] = await Promise.all([
            searchOpenFdaByName(query, 2),
            fetchWikipediaMedicineSummary(query),
          ]);
          fdaMatches = fdaRes;
          wikiMatch = wikiRes;
        }
        const combined: Product[] = [...localMatches, ...fdaMatches, ...(wikiMatch ? [wikiMatch] : [])];
        sendJson(
          res,
          200,
          {
            query,
            localCount: localMatches.length,
            openFdaCount: fdaMatches.length,
            wikipediaCount: wikiMatch ? 1 : 0,
            count: combined.length,
            products: combined,
          },
          rateHeaders
        );
        return;
      }

      if (method === 'GET' && pathname === '/api/rankings') {
        const category = parsedUrl.searchParams.get('category') || 'all';
        const symptom = parsedUrl.searchParams.get('symptom') || 'all';
        const country = parsedUrl.searchParams.get('country') || 'all';
        const excludeRaw = parsedUrl.searchParams.get('excludeAllergens') || '';
        const excludeAllergens = excludeRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        const products = db.listProducts({ category, symptom, country, sort: 'rank', excludeAllergens });
        sendJson(res, 200, { category, symptom, country, count: products.length, products }, rateHeaders);
        return;
      }

      // ---- AI PHARMACIST CLINICAL & ALLERGEN Q&A ----
      if (method === 'POST' && pathname === '/api/pharma/ask') {
        const body = await parseJsonBody(req);
        const barcode = String(body.barcode || '').trim();
        const question = String(body.question || '').trim();
        const targetLanguage = normalizeLanguage(body.targetLanguage || body.lang || 'en');
        const overrideApiKey = String(req.headers['x-gemini-api-key'] || '').trim() || undefined;
        const userAllergens = Array.isArray(body.userAllergens)
          ? body.userAllergens.map(String)
          : currentUser?.allergenProfile || [];

        if (!barcode || !question) {
          sendJson(res, 400, { error: 'barcode and question are required.' }, rateHeaders);
          return;
        }

        const product = cache.get(`product:${barcode}`) || db.getProductByBarcode(barcode);
        if (!product) {
          sendJson(res, 404, { error: 'Product not found for AI Pharmacist lookup.' }, rateHeaders);
          return;
        }

        const reply = await pharmaAdvisor.answerQuestion({
          product,
          question,
          targetLanguage,
          userAllergens,
          overrideApiKey,
        });
        sendJson(res, 200, { barcode, ...reply }, rateHeaders);
        return;
      }

      // ---- GLOBAL AI HEALTH CONSULTANT CHAT (Standalone + Product Handoff) ----
      if (method === 'POST' && pathname === '/api/pharma/consult') {
        const body = await parseJsonBody(req);
        const question = String(body.question || '').trim();
        const targetLanguage = normalizeLanguage(body.targetLanguage || body.lang || 'en');
        const focusBarcode = body.barcode ? String(body.barcode).trim() : '';
        const homeCountry = body.homeCountry ? String(body.homeCountry).trim() : 'Nepal';
        const overrideApiKey = String(req.headers['x-gemini-api-key'] || '').trim() || undefined;
        const userAllergens = Array.isArray(body.userAllergens)
          ? body.userAllergens.map(String)
          : currentUser?.allergenProfile || [];

        if (!question) {
          sendJson(res, 400, { error: 'question is required.' }, rateHeaders);
          return;
        }

        const focusProduct = focusBarcode
          ? cache.get(`product:${focusBarcode}`) || db.getProductByBarcode(focusBarcode)
          : null;
        const allProducts = db.listProducts({ sort: 'rank' });
        const reply = await pharmaAdvisor.consultHealth({
          question,
          targetLanguage,
          allProducts,
          focusProduct,
          userAllergens,
          overrideApiKey,
          homeCountry,
        });
        sendJson(res, 200, reply, rateHeaders);
        return;
      }

      // ---- HOME-COUNTRY PRODUCT COMPARISON ----
      const compareMatch = pathname.match(/^\/api\/products\/([^/]+)\/compare$/);
      if (method === 'GET' && compareMatch) {
        const barcode = decodeURIComponent(compareMatch[1]).trim();
        const country = parsedUrl.searchParams.get('country') || 'NP';
        const product = cache.get(`product:${barcode}`) || db.getProductByBarcode(barcode);
        if (!product) {
          sendJson(res, 404, { error: 'Product not found for country comparison.' }, rateHeaders);
          return;
        }
        const comparison = compareProductForCountry(product, country);
        sendJson(
          res,
          200,
          { comparison, supportedCountries: Object.values(SUPPORTED_COUNTRIES) },
          rateHeaders
        );
        return;
      }

      // ---- NEARBY JAPANESE STORES BY GPS / CITY ----
      if (method === 'GET' && pathname === '/api/stores/nearby') {
        const latParam = parsedUrl.searchParams.get('lat');
        const lngParam = parsedUrl.searchParams.get('lng');
        const cityKey = parsedUrl.searchParams.get('city') || undefined;
        const barcode = parsedUrl.searchParams.get('barcode') || undefined;
        const limit = Math.min(12, Math.max(1, Number(parsedUrl.searchParams.get('limit') || 6)));

        const lat = latParam !== null && latParam !== '' ? Number(latParam) : undefined;
        const lng = lngParam !== null && lngParam !== '' ? Number(lngParam) : undefined;
        const product = barcode
          ? cache.get(`product:${barcode}`) || db.getProductByBarcode(barcode)
          : null;

        const result = findNearbyStoresForProduct({
          lat: Number.isFinite(lat) ? lat : undefined,
          lng: Number.isFinite(lng) ? lng : undefined,
          cityKey,
          product,
          limit,
        });

        sendJson(
          res,
          200,
          {
            ...result,
            cities: Object.values(JAPAN_CITY_CENTERS),
          },
          rateHeaders
        );
        return;
      }

      if (method === 'POST' && pathname === '/api/products') {
        const body = await parseJsonBody(req);
        const barcode = String(body.barcode || '').trim();
        const originalNameJa = String(body.originalNameJa || body.title || '').trim();
        if (!barcode || !originalNameJa) {
          sendJson(res, 400, { error: 'barcode and originalNameJa (or title) are required.' }, rateHeaders);
          return;
        }

        const lang = normalizeLanguage(body.language || 'en');
        const category = (['cosmetics', 'snacks', 'medicine', 'beverages', 'daily'].includes(String(body.category))
          ? String(body.category)
          : 'daily') as ProductCategory;

        const title = String(body.title || originalNameJa).trim();
        const ingredients = Array.isArray(body.ingredients)
          ? body.ingredients.map(String)
          : String(body.ingredientsText || '')
              .split(/[,、\n]/)
              .map((s) => s.trim())
              .filter(Boolean);

        db.upsertProduct({
          barcode,
          originalNameJa,
          romajiName: String(body.romajiName || title),
          brand: String(body.brand || 'Community Contribution'),
          manufacturerJa: String(body.manufacturerJa || body.brand || 'Japanese Brand'),
          netContents: String(body.netContents || ''),
          originCountry: String(body.originCountry || 'Japan'),
          category,
          priceJpy: Number(body.priceJpy) || 0,
          imageUrl: String(body.imageUrl || '').trim(),
          ingredientsJa: String(body.ingredientsJa || body.ingredientsText || ''),
          allergens: Array.isArray(body.allergens) ? body.allergens.map(String) : [],
          dietaryTags: Array.isArray(body.dietaryTags) ? body.dietaryTags.map(String) : ['Community Added'],
          nutrition: null,
          applicableStoreIds: ['don-quijote', 'matsumoto-kiyoshi'],
          isOtcMedicine: Boolean(body.isOtcMedicine || category === 'medicine'),
          otcClass: body.otcClass ? (String(body.otcClass) as 'Class 1' | 'Class 2' | 'Class 3' | 'Quasi-Drug') : null,
          source: 'community',
          scanCount: 1,
          translations: {
            [lang]: {
              title,
              categoryName: category,
              description: String(body.description || `Community-contributed Japanese product (${originalNameJa}).`),
              keyFeatures: Array.isArray(body.keyFeatures) ? body.keyFeatures.map(String) : ['Community contributed'],
              ingredients,
              instructions: String(body.instructions || 'Refer to product label for directions.'),
              warnings: Array.isArray(body.warnings) ? body.warnings.map(String) : [],
              translationSource: 'curated',
            },
          },
        });

        cache.delete(`product:${barcode}`);
        worker.enqueueBarcode(barcode);
        const saved = db.getProductByBarcode(barcode);
        sendJson(res, 201, { product: saved }, rateHeaders);
        return;
      }

      // POST /api/products/:barcode/translate
      const translateMatch = pathname.match(/^\/api\/products\/([^/]+)\/translate$/);
      if (method === 'POST' && translateMatch) {
        const barcode = decodeURIComponent(translateMatch[1]);
        const body = await parseJsonBody(req);
        const targetLanguage = normalizeLanguage(body.targetLanguage || body.lang || 'en');
        const overrideApiKey = String(req.headers['x-gemini-api-key'] || '').trim() || undefined;
        const product = db.getProductByBarcode(barcode);
        if (!product) {
          sendJson(res, 404, { error: 'Product not found.' }, rateHeaders);
          return;
        }
        const translation = await translator.translateProduct(product, targetLanguage, overrideApiKey);
        db.upsertTranslation(barcode, targetLanguage, translation);
        cache.delete(`product:${barcode}`);
        const updated = db.getProductByBarcode(barcode)!;
        cache.set(`product:${barcode}`, updated);
        sendJson(res, 200, { barcode, language: targetLanguage, translation, product: updated }, rateHeaders);
        return;
      }

      // POST /api/products/:barcode/reviews
      const reviewMatch = pathname.match(/^\/api\/products\/([^/]+)\/reviews$/);
      if (method === 'POST' && reviewMatch) {
        const barcode = decodeURIComponent(reviewMatch[1]);
        const product = db.getProductByBarcode(barcode);
        if (!product) {
          sendJson(res, 404, { error: 'Product not found.' }, rateHeaders);
          return;
        }
        const body = await parseJsonBody(req);
        const comment = String(body.comment || '').trim();
        const rating = Number(body.rating);
        if (!comment || !Number.isFinite(rating) || rating < 1 || rating > 5) {
          sendJson(res, 400, { error: 'Valid rating (1-5) and non-empty comment are required.' }, rateHeaders);
          return;
        }
        const review = db.addReview({
          barcode,
          userId: currentUser?.id ?? null,
          author: String(body.author || currentUser?.displayName || 'Traveler'),
          country: String(body.country || currentUser?.country || 'International'),
          countryFlag: String(body.countryFlag || currentUser?.countryFlag || '🌏'),
          rating,
          comment,
        });
        cache.delete(`product:${barcode}`);
        const updatedProduct = db.getProductByBarcode(barcode);
        sendJson(res, 201, { review, product: updatedProduct }, rateHeaders);
        return;
      }

      // GET /api/products/:barcode
      const productMatch = pathname.match(/^\/api\/products\/([^/]+)$/);
      if (method === 'GET' && productMatch) {
        const barcode = decodeURIComponent(productMatch[1]).trim();
        const targetLanguage = normalizeLanguage(parsedUrl.searchParams.get('lang') || 'en');
        const recordScan = parsedUrl.searchParams.get('recordScan') !== '0';
        const overrideApiKey = String(req.headers['x-gemini-api-key'] || '').trim() || undefined;

        // Instant Loyalty Reward Voucher Barcode verification (ported from PharmaGlobe)
        if (/^(PAYKE|AIPHARMA)/i.test(barcode)) {
          const voucherProduct = buildLoyaltyVoucherProduct(barcode);
          sendJson(res, 200, { product: voucherProduct, cacheHit: false }, rateHeaders);
          return;
        }

        let product = cache.get(`product:${barcode}`) || db.getProductByBarcode(barcode);
        let cacheHit = Boolean(cache.get(`product:${barcode}`));

        if (!product && enableExternalLookup) {
          const external = await lookupExternalBarcode(barcode);
          if (external) {
            db.upsertProduct({
              barcode: external.barcode,
              originalNameJa: external.originalNameJa,
              romajiName: external.romajiName,
              brand: external.brand,
              manufacturerJa: external.manufacturerJa,
              netContents: external.netContents,
              originCountry: external.originCountry || 'Japan',
              category: external.category,
              priceJpy: external.priceJpy,
              imageUrl: external.imageUrl,
              ingredientsJa: external.ingredientsJa,
              allergens: external.allergens,
              dietaryTags: external.dietaryTags,
              nutrition: external.nutrition ?? null,
              medicineDetails: external.medicineDetails ?? null,
              applicableStoreIds: external.applicableStoreIds,
              isOtcMedicine: external.isOtcMedicine,
              otcClass: external.otcClass ?? null,
              source: external.source,
              shopLink: external.shopLink,
              localPriceText: external.localPriceText,
              scanCount: 1,
              translations: {
                en: external.baseTranslation,
              },
            });
            product = db.getProductByBarcode(barcode);
            if (product) {
              worker.enqueueBarcode(barcode);
            }
          }
        }

        if (!product) {
          sendJson(
            res,
            404,
            {
              error: 'Product not found in local catalog or external barcode registries.',
              barcode,
              suggestions: ['Use Photo Label OCR to translate the packaging directly', 'Contribute this product to the catalog'],
            },
            rateHeaders
          );
          return;
        }

        // Ensure requested language is translated on demand
        if (!product.translations[targetLanguage]) {
          const translated = await translator.translateProduct(product, targetLanguage, overrideApiKey);
          db.upsertTranslation(product.barcode, targetLanguage, translated);
          product = db.getProductByBarcode(product.barcode)!;
        }

        if (recordScan) {
          db.incrementScanCount(product.barcode);
          if (currentUser) {
            db.recordScanHistory(currentUser.id, product.barcode);
            db.awardPoints(currentUser.id, 10);
          }
          product = db.getProductByBarcode(product.barcode)!;
        }

        cache.set(`product:${barcode}`, product);
        cache.set(`product:${product.barcode}`, product);
        sendJson(res, 200, { product, cacheHit }, rateHeaders);
        return;
      }

      // ---- EDITORIAL COLUMNS / ARTICLES ----
      if (method === 'GET' && pathname === '/api/articles') {
        const articles = db.listArticles();
        sendJson(res, 200, { count: articles.length, articles }, rateHeaders);
        return;
      }

      // ---- PHOTO LABEL OCR & TEXT TRANSLATION ----
      if (method === 'POST' && pathname === '/api/ocr/translate') {
        const body = await parseJsonBody(req);
        const imageBase64 = body.imageBase64 ? String(body.imageBase64) : undefined;
        const mimeType = body.mimeType ? String(body.mimeType) : 'image/jpeg';
        const labelTextJa = body.labelTextJa ? String(body.labelTextJa) : undefined;
        const targetLanguage = normalizeLanguage(body.targetLanguage || body.lang || 'en');

        if (!imageBase64 && !labelTextJa) {
          sendJson(res, 400, { error: 'Provide either imageBase64 or labelTextJa to translate.' }, rateHeaders);
          return;
        }

        const result = await translator.analyzeLabelOcr({
          imageBase64,
          mimeType,
          labelTextJa,
          targetLanguage,
        });
        sendJson(res, 200, { result }, rateHeaders);
        return;
      }

      // ---- USER HISTORY & FAVORITES ----
      if (pathname === '/api/user/history') {
        if (!currentUser) {
          sendJson(res, 401, { error: 'Authentication required.' }, rateHeaders);
          return;
        }
        if (method === 'GET') {
          sendJson(res, 200, { history: db.getUserHistory(currentUser.id) }, rateHeaders);
          return;
        }
        if (method === 'POST') {
          const body = await parseJsonBody(req);
          const barcode = String(body.barcode || '').trim();
          if (!barcode || !db.getProductByBarcode(barcode)) {
            sendJson(res, 404, { error: 'Product not found.' }, rateHeaders);
            return;
          }
          db.recordScanHistory(currentUser.id, barcode);
          sendJson(res, 201, { history: db.getUserHistory(currentUser.id) }, rateHeaders);
          return;
        }
        if (method === 'DELETE') {
          db.clearUserHistory(currentUser.id);
          sendJson(res, 200, { history: [] }, rateHeaders);
          return;
        }
      }

      if (method === 'GET' && pathname === '/api/user/favorites') {
        if (!currentUser) {
          sendJson(res, 401, { error: 'Authentication required.' }, rateHeaders);
          return;
        }
        sendJson(res, 200, { favorites: db.getUserFavorites(currentUser.id) }, rateHeaders);
        return;
      }

      const favMatch = pathname.match(/^\/api\/user\/favorites\/([^/]+)$/);
      if (favMatch && (method === 'POST' || method === 'DELETE')) {
        if (!currentUser) {
          sendJson(res, 401, { error: 'Authentication required.' }, rateHeaders);
          return;
        }
        const barcode = decodeURIComponent(favMatch[1]);
        if (method === 'POST') {
          if (!db.getProductByBarcode(barcode)) {
            sendJson(res, 404, { error: 'Product not found.' }, rateHeaders);
            return;
          }
          db.addFavorite(currentUser.id, barcode);
        } else {
          db.removeFavorite(currentUser.id, barcode);
        }
        sendJson(res, 200, { favorites: db.getUserFavorites(currentUser.id) }, rateHeaders);
        return;
      }

      // ---- PROXY SHOPPING ORDERS & CONCIERGE CHAT ----
      if (pathname === '/api/proxy-orders') {
        if (method === 'GET') {
          const orders = db.listProxyOrders(currentUser?.id ?? null);
          sendJson(res, 200, { count: orders.length, orders }, rateHeaders);
          return;
        }
        if (method === 'POST') {
          const body = await parseJsonBody(req);
          const rawItems = Array.isArray(body.items) ? body.items : [];
          const items: ProxyOrderItem[] = rawItems
            .map((raw) => {
              const item = raw as Record<string, unknown>;
              return {
                barcode: String(item.barcode || ''),
                title: String(item.title || 'Japanese Product'),
                priceJpy: Math.max(0, Number(item.priceJpy) || 0),
                quantity: Math.max(1, Math.round(Number(item.quantity) || 1)),
                imageUrl: item.imageUrl ? String(item.imageUrl) : undefined,
              };
            })
            .filter((i) => i.barcode.length > 0);

          if (items.length === 0) {
            sendJson(res, 400, { error: 'At least one item is required for a proxy order.' }, rateHeaders);
            return;
          }

          const order = db.createProxyOrder({
            userId: currentUser?.id ?? null,
            items,
            destinationCountry: String(body.destinationCountry || currentUser?.country || 'United States'),
            shippingAddress: String(body.shippingAddress || 'International Express Delivery'),
          });
          sendJson(res, 201, { order }, rateHeaders);
          return;
        }
      }

      const orderMsgMatch = pathname.match(/^\/api\/proxy-orders\/([^/]+)\/messages$/);
      if (method === 'POST' && orderMsgMatch) {
        const orderId = decodeURIComponent(orderMsgMatch[1]);
        const body = await parseJsonBody(req);
        const text = String(body.text || '').trim();
        if (!text) {
          sendJson(res, 400, { error: 'Message text is required.' }, rateHeaders);
          return;
        }
        const order = db.addProxyOrderMessage(orderId, text);
        if (!order) {
          sendJson(res, 404, { error: 'Proxy order not found.' }, rateHeaders);
          return;
        }
        sendJson(res, 201, { order }, rateHeaders);
        return;
      }

      sendJson(res, 404, { error: `Route not found: ${method} ${pathname}` }, rateHeaders);
    } catch (err) {
      if (err instanceof Error && err.message === 'INVALID_JSON') {
        sendJson(res, 400, { error: 'Invalid JSON request body.' }, rateHeaders);
        return;
      }
      if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
        sendJson(res, 413, { error: 'Request payload exceeds 10MB limit.' }, rateHeaders);
        return;
      }
      console.error('[AI Pharma API Error]', err);
      sendJson(res, 500, { error: 'Internal server error.' }, rateHeaders);
    }
  });

  return {
    server,
    db,
    cache,
    translator,
    worker,
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      db.close();
    },
  };
}
