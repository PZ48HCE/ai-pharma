import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Article,
  ArticleTranslation,
  MedicineDetails,
  MedicineSymptomCategory,
  NutritionFacts,
  Product,
  ProductCategory,
  ProductLocalizedContent,
  ProductReview,
  ProxyChatMessage,
  ProxyOrder,
  ProxyOrderItem,
  StoreCoupon,
  StoreCouponTier,
  SupportedLanguage,
  UserProfile,
} from '../types.ts';
import { SEED_PRODUCTS } from './seedProducts.ts';
import { BARCODE_ALIAS_MAP } from './seedGlobalMedicines.ts';
import { SEED_ARTICLES } from './seedArticles.ts';
import { SEED_COUPONS } from './seedCoupons.ts';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export class PaykeDatabase {
  public readonly db: DatabaseSync;

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') {
      const dir = path.dirname(dbPath);
      fs.mkdirSync(dir, { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    if (dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }
    this.initSchema();
    this.seedIfEmpty();
  }

  close(): void {
    this.db.close();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        display_name TEXT NOT NULL,
        country TEXT NOT NULL DEFAULT 'United States',
        country_flag TEXT NOT NULL DEFAULT '🇺🇸',
        preferred_language TEXT NOT NULL DEFAULT 'en',
        allergen_profile TEXT NOT NULL DEFAULT '[]',
        dietary_preferences TEXT NOT NULL DEFAULT '[]',
        payke_points INTEGER NOT NULL DEFAULT 100,
        referral_code TEXT NOT NULL DEFAULT 'AIPHARMA-JP',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS products (
        barcode TEXT PRIMARY KEY,
        original_name_ja TEXT NOT NULL,
        romaji_name TEXT NOT NULL DEFAULT '',
        brand TEXT NOT NULL DEFAULT 'Unknown Brand',
        manufacturer_ja TEXT NOT NULL DEFAULT '',
        net_contents TEXT NOT NULL DEFAULT '',
        origin_country TEXT NOT NULL DEFAULT 'Japan',
        category TEXT NOT NULL DEFAULT 'daily',
        price_jpy INTEGER NOT NULL DEFAULT 0,
        image_url TEXT NOT NULL DEFAULT '',
        ingredients_ja TEXT NOT NULL DEFAULT '',
        allergens TEXT NOT NULL DEFAULT '[]',
        dietary_tags TEXT NOT NULL DEFAULT '[]',
        nutrition TEXT,
        medicine_details TEXT,
        applicable_store_ids TEXT NOT NULL DEFAULT '[]',
        is_otc_medicine INTEGER NOT NULL DEFAULT 0,
        otc_class TEXT,
        scan_count INTEGER NOT NULL DEFAULT 0,
        source TEXT NOT NULL DEFAULT 'curated',
        shop_link TEXT NOT NULL DEFAULT '',
        local_price_text TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS product_translations (
        barcode TEXT NOT NULL,
        language TEXT NOT NULL,
        title TEXT NOT NULL,
        category_name TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        key_features TEXT NOT NULL DEFAULT '[]',
        ingredients TEXT NOT NULL DEFAULT '[]',
        instructions TEXT NOT NULL DEFAULT '',
        warnings TEXT NOT NULL DEFAULT '[]',
        translation_source TEXT NOT NULL DEFAULT 'curated',
        updated_at TEXT NOT NULL,
        PRIMARY KEY (barcode, language),
        FOREIGN KEY (barcode) REFERENCES products(barcode) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS reviews (
        id TEXT PRIMARY KEY,
        barcode TEXT NOT NULL,
        user_id TEXT,
        author TEXT NOT NULL,
        country TEXT NOT NULL DEFAULT 'International',
        country_flag TEXT NOT NULL DEFAULT '🌏',
        rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
        comment TEXT NOT NULL,
        helpful_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (barcode) REFERENCES products(barcode) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS user_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        barcode TEXT NOT NULL,
        scanned_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (barcode) REFERENCES products(barcode) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_history_user_time ON user_history(user_id, scanned_at DESC);

      CREATE TABLE IF NOT EXISTS user_favorites (
        user_id TEXT NOT NULL,
        barcode TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (user_id, barcode),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (barcode) REFERENCES products(barcode) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS proxy_orders (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        items TEXT NOT NULL,
        subtotal_jpy INTEGER NOT NULL,
        proxy_fee_jpy INTEGER NOT NULL,
        shipping_jpy INTEGER NOT NULL,
        total_jpy INTEGER NOT NULL,
        destination_country TEXT NOT NULL,
        shipping_address TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'submitted',
        chat_messages TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS articles (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL,
        image_url TEXT NOT NULL,
        featured_barcodes TEXT NOT NULL DEFAULT '[]',
        translations TEXT NOT NULL DEFAULT '{}',
        published_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS coupons (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL UNIQUE,
        store_name_en TEXT NOT NULL,
        store_name_ja TEXT NOT NULL,
        store_category TEXT NOT NULL,
        brand_color TEXT NOT NULL,
        badge_text TEXT NOT NULL,
        headline_discount TEXT NOT NULL,
        tax_free_percent INTEGER NOT NULL DEFAULT 10,
        max_extra_discount_percent INTEGER NOT NULL DEFAULT 7,
        barcode_value TEXT NOT NULL,
        valid_until TEXT NOT NULL,
        redemption_count INTEGER NOT NULL DEFAULT 0,
        tiers TEXT NOT NULL DEFAULT '[]',
        cashier_note_ja TEXT NOT NULL,
        terms TEXT NOT NULL DEFAULT '[]',
        applicable_categories TEXT NOT NULL DEFAULT '[]',
        translations TEXT NOT NULL DEFAULT '{}'
      );
    `);

    // Safe migration if upgrading an older database file
    const cols = this.db.prepare('PRAGMA table_info(products)').all() as Array<{ name: string }>;
    if (!cols.some((c) => c.name === 'medicine_details')) {
      this.db.exec('ALTER TABLE products ADD COLUMN medicine_details TEXT;');
    }
    if (!cols.some((c) => c.name === 'shop_link')) {
      this.db.exec("ALTER TABLE products ADD COLUMN shop_link TEXT NOT NULL DEFAULT '';");
    }
    if (!cols.some((c) => c.name === 'local_price_text')) {
      this.db.exec("ALTER TABLE products ADD COLUMN local_price_text TEXT NOT NULL DEFAULT '';");
    }
  }

  private seedIfEmpty(): void {
    const productCountRow = this.db.prepare('SELECT COUNT(*) as cnt FROM products').get() as { cnt: number };
    if (productCountRow.cnt === 0) {
      for (const product of SEED_PRODUCTS) {
        this.upsertProduct(product);
        for (const rev of product.reviews) {
          this.db
            .prepare(
              `INSERT OR IGNORE INTO reviews (id, barcode, user_id, author, country, country_flag, rating, comment, helpful_count, created_at)
               VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?)`
            )
            .run(
              rev.id,
              product.barcode,
              rev.author,
              rev.country,
              rev.countryFlag,
              rev.rating,
              rev.comment,
              rev.helpfulCount,
              rev.date
            );
        }
      }
    }

    const articleCountRow = this.db.prepare('SELECT COUNT(*) as cnt FROM articles').get() as { cnt: number };
    if (articleCountRow.cnt === 0) {
      for (const article of SEED_ARTICLES) {
        this.db
          .prepare(
            `INSERT OR IGNORE INTO articles (id, slug, category, image_url, featured_barcodes, translations, published_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            article.id,
            article.slug,
            article.category,
            article.imageUrl,
            JSON.stringify(article.featuredBarcodes),
            JSON.stringify(article.translations),
            article.publishedAt
          );
      }
    }

    const couponCountRow = this.db.prepare('SELECT COUNT(*) as cnt FROM coupons').get() as { cnt: number };
    if (couponCountRow.cnt === 0) {
      for (const c of SEED_COUPONS) {
        this.db
          .prepare(
            `INSERT OR IGNORE INTO coupons (
              id, store_id, store_name_en, store_name_ja, store_category, brand_color, badge_text,
              headline_discount, tax_free_percent, max_extra_discount_percent, barcode_value, valid_until,
              redemption_count, tiers, cashier_note_ja, terms, applicable_categories, translations
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            c.id,
            c.storeId,
            c.storeNameEn,
            c.storeNameJa,
            c.storeCategory,
            c.brandColor,
            c.badgeText,
            c.headlineDiscount,
            c.taxFreePercent,
            c.maxExtraDiscountPercent,
            c.barcodeValue,
            c.validUntil,
            c.redemptionCount,
            JSON.stringify(c.tiers),
            c.cashierNoteJa,
            JSON.stringify(c.terms),
            JSON.stringify(c.applicableCategories),
            JSON.stringify(c.translations)
          );
      }
    }

    const demoExists = this.db.prepare('SELECT id FROM users WHERE email = ?').get('demo@aipharma.app');
    if (!demoExists) {
      const demoId = 'user-demo-traveler';
      this.db
        .prepare(
          `INSERT OR IGNORE INTO users (id, email, password_hash, display_name, country, country_flag, preferred_language, allergen_profile, dietary_preferences, payke_points, referral_code, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 350, 'AIPHARMA-JP', ?)`
        )
        .run(
          demoId,
          'demo@aipharma.app',
          hashPassword('aipharma2026'),
          'Alex Traveler',
          'United States',
          '🇺🇸',
          'en',
          JSON.stringify([]),
          JSON.stringify(['Pork-Free']),
          new Date().toISOString()
        );
      const now = Date.now();
      this.recordScanHistory(demoId, '4987188100578', now - 3600000);
      this.recordScanHistory(demoId, '4987033409060', now - 7200000);
      this.recordScanHistory(demoId, '4956758001020', now - 14400000);
      this.addFavorite(demoId, '4987188100578');
      this.addFavorite(demoId, '4987033409060');
      this.addFavorite(demoId, '4956758001020');
    }
  }

  // ---------------- USERS & AUTH ----------------

  registerUser(input: {
    email: string;
    password: string;
    displayName: string;
    country?: string;
    countryFlag?: string;
    preferredLanguage?: SupportedLanguage;
  }): { user: UserProfile; token: string } {
    const email = input.email.trim().toLowerCase();
    const existing = this.db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) throw new Error('EMAIL_EXISTS');
    const id = `usr_${crypto.randomBytes(8).toString('hex')}`;
    const referralCode = `AP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const createdAt = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO users (id, email, password_hash, display_name, country, country_flag, preferred_language, allergen_profile, dietary_preferences, payke_points, referral_code, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, '[]', '[]', 100, ?, ?)`
      )
      .run(
        id,
        email,
        hashPassword(input.password),
        input.displayName.trim() || 'Traveler',
        input.country || 'United States',
        input.countryFlag || '🇺🇸',
        input.preferredLanguage || 'en',
        referralCode,
        createdAt
      );
    const token = this.createSession(id);
    return { user: this.getUserById(id)!, token };
  }

  loginUser(emailRaw: string, password: string): { user: UserProfile; token: string } | null {
    const email = emailRaw.trim().toLowerCase();
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as Record<string, unknown> | undefined;
    if (!row || !verifyPassword(password, String(row.password_hash))) return null;
    const token = this.createSession(String(row.id));
    return { user: this.mapUserRow(row), token };
  }

  private createSession(userId: string): string {
    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
    this.db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, expiresAt);
    return token;
  }

  getUserByToken(token: string | null | undefined): UserProfile | null {
    if (!token) return null;
    const session = this.db
      .prepare('SELECT user_id, expires_at FROM sessions WHERE token = ?')
      .get(token) as { user_id: string; expires_at: number } | undefined;
    if (!session || session.expires_at < Date.now()) {
      if (session) this.db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
      return null;
    }
    return this.getUserById(session.user_id);
  }

  getUserById(id: string): UserProfile | null {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.mapUserRow(row) : null;
  }

  awardPoints(userId: string, delta: number): void {
    this.db.prepare('UPDATE users SET payke_points = payke_points + ? WHERE id = ?').run(delta, userId);
  }

  updateUserProfile(
    userId: string,
    updates: {
      displayName?: string;
      country?: string;
      countryFlag?: string;
      preferredLanguage?: SupportedLanguage;
      allergenProfile?: string[];
      dietaryPreferences?: string[];
    }
  ): UserProfile | null {
    const current = this.getUserById(userId);
    if (!current) return null;
    this.db
      .prepare(
        `UPDATE users
         SET display_name = ?, country = ?, country_flag = ?, preferred_language = ?, allergen_profile = ?, dietary_preferences = ?
         WHERE id = ?`
      )
      .run(
        updates.displayName ?? current.displayName,
        updates.country ?? current.country,
        updates.countryFlag ?? current.countryFlag,
        updates.preferredLanguage ?? current.preferredLanguage,
        JSON.stringify(updates.allergenProfile ?? current.allergenProfile),
        JSON.stringify(updates.dietaryPreferences ?? current.dietaryPreferences),
        userId
      );
    return this.getUserById(userId);
  }

  private mapUserRow(row: Record<string, unknown>): UserProfile {
    return {
      id: String(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
      country: String(row.country),
      countryFlag: String(row.country_flag),
      preferredLanguage: String(row.preferred_language) as SupportedLanguage,
      allergenProfile: safeParseJson<string[]>(row.allergen_profile, []),
      dietaryPreferences: safeParseJson<string[]>(row.dietary_preferences, []),
      paykePoints: Number(row.payke_points || 0),
      referralCode: String(row.referral_code || 'AIPHARMA-JP'),
      createdAt: String(row.created_at),
    };
  }

  // ---------------- PRODUCTS & TRANSLATIONS ----------------

  upsertProduct(
    product: Omit<Product, 'rating' | 'reviewCount' | 'rank' | 'reviews'> & { scanCount?: number }
  ): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO products (
          barcode, original_name_ja, romaji_name, brand, manufacturer_ja, net_contents, origin_country,
          category, price_jpy, image_url, ingredients_ja, allergens, dietary_tags, nutrition, medicine_details,
          applicable_store_ids, is_otc_medicine, otc_class, scan_count, source, shop_link, local_price_text, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(barcode) DO UPDATE SET
          original_name_ja = excluded.original_name_ja,
          romaji_name = excluded.romaji_name,
          brand = excluded.brand,
          manufacturer_ja = excluded.manufacturer_ja,
          net_contents = excluded.net_contents,
          origin_country = excluded.origin_country,
          category = excluded.category,
          price_jpy = excluded.price_jpy,
          image_url = excluded.image_url,
          ingredients_ja = excluded.ingredients_ja,
          allergens = excluded.allergens,
          dietary_tags = excluded.dietary_tags,
          nutrition = excluded.nutrition,
          medicine_details = excluded.medicine_details,
          applicable_store_ids = excluded.applicable_store_ids,
          is_otc_medicine = excluded.is_otc_medicine,
          otc_class = excluded.otc_class,
          shop_link = excluded.shop_link,
          local_price_text = excluded.local_price_text,
          updated_at = excluded.updated_at`
      )
      .run(
        product.barcode,
        product.originalNameJa,
        product.romajiName || '',
        product.brand || 'Japanese Brand',
        product.manufacturerJa || product.brand || '',
        product.netContents || '',
        product.originCountry || 'Japan',
        product.category || 'daily',
        product.priceJpy || 0,
        product.imageUrl || '',
        product.ingredientsJa || '',
        JSON.stringify(product.allergens || []),
        JSON.stringify(product.dietaryTags || []),
        product.nutrition ? JSON.stringify(product.nutrition) : null,
        product.medicineDetails ? JSON.stringify(product.medicineDetails) : null,
        JSON.stringify(product.applicableStoreIds || ['don-quijote', 'matsumoto-kiyoshi']),
        product.isOtcMedicine ? 1 : 0,
        product.otcClass ?? null,
        product.scanCount ?? 0,
        product.source || 'community',
        product.shopLink || '',
        product.localPriceText || '',
        now,
        now
      );

    for (const [lang, content] of Object.entries(product.translations)) {
      if (content) this.upsertTranslation(product.barcode, lang as SupportedLanguage, content);
    }
  }

  upsertTranslation(barcode: string, language: SupportedLanguage, content: ProductLocalizedContent): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO product_translations (
          barcode, language, title, category_name, description, key_features, ingredients, instructions, warnings, translation_source, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(barcode, language) DO UPDATE SET
          title = excluded.title,
          category_name = excluded.category_name,
          description = excluded.description,
          key_features = excluded.key_features,
          ingredients = excluded.ingredients,
          instructions = excluded.instructions,
          warnings = excluded.warnings,
          translation_source = excluded.translation_source,
          updated_at = excluded.updated_at`
      )
      .run(
        barcode,
        language,
        content.title,
        content.categoryName || '',
        content.description || '',
        JSON.stringify(content.keyFeatures || []),
        JSON.stringify(content.ingredients || []),
        content.instructions || '',
        JSON.stringify(content.warnings || []),
        content.translationSource || 'fallback',
        now
      );
  }

  incrementScanCount(barcode: string): void {
    this.db.prepare('UPDATE products SET scan_count = scan_count + 1 WHERE barcode = ?').run(barcode);
  }

  getProductByBarcode(barcode: string): Product | null {
    const trimmed = barcode.trim();
    const cleanNoLeadingZero = trimmed.replace(/^0+/, '');
    const mapped =
      BARCODE_ALIAS_MAP[trimmed] ||
      BARCODE_ALIAS_MAP[cleanNoLeadingZero] ||
      trimmed;
    let row = this.db.prepare('SELECT * FROM products WHERE barcode = ?').get(mapped) as Record<string, unknown> | undefined;
    if (!row && cleanNoLeadingZero && cleanNoLeadingZero !== mapped) {
      row = this.db.prepare('SELECT * FROM products WHERE barcode = ?').get(cleanNoLeadingZero) as Record<string, unknown> | undefined;
    }
    if (!row) return null;
    return this.hydrateProduct(row, this.computeCategoryRankMap());
  }

  listProducts(options?: {
    category?: string;
    symptom?: string;
    country?: string;
    query?: string;
    sort?: 'rank' | 'rating' | 'scans' | 'price_asc' | 'price_desc';
    excludeAllergens?: string[];
  }): Product[] {
    const rows = this.db.prepare('SELECT * FROM products').all() as Record<string, unknown>[];
    const rankMap = this.computeCategoryRankMap();
    let products = rows.map((row) => this.hydrateProduct(row, rankMap));

    if (options?.category && options.category !== 'all') {
      products = products.filter((p) => p.category === options.category);
    }

    if (options?.country && options.country !== 'all') {
      const targetCountry = options.country.toLowerCase();
      products = products.filter((p) => p.originCountry.toLowerCase() === targetCountry);
    }

    if (options?.symptom && options.symptom !== 'all') {
      const targetSymptom = options.symptom as MedicineSymptomCategory;
      products = products.filter((p) => p.medicineDetails?.symptomCategories?.includes(targetSymptom));
    }

    if (options?.excludeAllergens && options.excludeAllergens.length > 0) {
      const excluded = options.excludeAllergens.map((a) => a.toLowerCase());
      products = products.filter(
        (p) => !p.allergens.some((al) => excluded.some((ex) => al.toLowerCase().includes(ex) || ex.includes(al.toLowerCase())))
      );
    }

    if (options?.query && options.query.trim()) {
      const q = options.query.trim().toLowerCase();
      products = products.filter((p) => {
        if (
          p.barcode.includes(q) ||
          p.originalNameJa.toLowerCase().includes(q) ||
          p.romajiName.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.manufacturerJa.toLowerCase().includes(q) ||
          p.originCountry.toLowerCase().includes(q) ||
          p.ingredientsJa.toLowerCase().includes(q)
        ) {
          return true;
        }
        return Object.values(p.translations).some(
          (t) =>
            t &&
            (t.title.toLowerCase().includes(q) ||
              t.description.toLowerCase().includes(q) ||
              t.categoryName.toLowerCase().includes(q))
        );
      });
    }

    switch (options?.sort) {
      case 'rating':
        products.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      case 'scans':
        products.sort((a, b) => b.scanCount - a.scanCount);
        break;
      case 'price_asc':
        products.sort((a, b) => a.priceJpy - b.priceJpy);
        break;
      case 'price_desc':
        products.sort((a, b) => b.priceJpy - a.priceJpy);
        break;
      case 'rank':
      default:
        products.sort((a, b) => a.rank - b.rank || b.scanCount - a.scanCount);
        break;
    }

    return products;
  }

  private computeCategoryRankMap(): Map<string, number> {
    const rows = this.db
      .prepare(
        `SELECT p.barcode, p.category, p.scan_count,
                COALESCE(AVG(r.rating), 4.6) as avg_rating,
                COUNT(r.id) as rev_count
         FROM products p
         LEFT JOIN reviews r ON r.barcode = p.barcode
         GROUP BY p.barcode`
      )
      .all() as { barcode: string; category: string; scan_count: number; avg_rating: number; rev_count: number }[];

    const byCategory = new Map<string, { barcode: string; score: number }[]>();
    for (const row of rows) {
      const score = row.scan_count * 0.5 + row.avg_rating * 120 + row.rev_count * 20;
      const list = byCategory.get(row.category) || [];
      list.push({ barcode: row.barcode, score });
      byCategory.set(row.category, list);
    }

    const rankMap = new Map<string, number>();
    for (const list of byCategory.values()) {
      list.sort((a, b) => b.score - a.score);
      list.forEach((item, idx) => rankMap.set(item.barcode, idx + 1));
    }
    return rankMap;
  }

  private hydrateProduct(row: Record<string, unknown>, rankMap: Map<string, number>): Product {
    const barcode = String(row.barcode);
    const transRows = this.db
      .prepare('SELECT * FROM product_translations WHERE barcode = ?')
      .all(barcode) as Record<string, unknown>[];

    const translations: Partial<Record<SupportedLanguage, ProductLocalizedContent>> = {};
    for (const tr of transRows) {
      const lang = String(tr.language) as SupportedLanguage;
      translations[lang] = {
        title: String(tr.title),
        categoryName: String(tr.category_name),
        description: String(tr.description),
        keyFeatures: safeParseJson<string[]>(tr.key_features, []),
        ingredients: safeParseJson<string[]>(tr.ingredients, []),
        instructions: String(tr.instructions),
        warnings: safeParseJson<string[]>(tr.warnings, []),
        translationSource: String(tr.translation_source) as 'curated' | 'gemini' | 'fallback',
      };
    }

    const revRows = this.db
      .prepare('SELECT * FROM reviews WHERE barcode = ? ORDER BY created_at DESC')
      .all(barcode) as Record<string, unknown>[];

    const reviews: ProductReview[] = revRows.map((r) => ({
      id: String(r.id),
      barcode: String(r.barcode),
      userId: r.user_id ? String(r.user_id) : null,
      author: String(r.author),
      country: String(r.country),
      countryFlag: String(r.country_flag),
      rating: Number(r.rating),
      comment: String(r.comment),
      helpfulCount: Number(r.helpful_count),
      date: String(r.created_at).slice(0, 10),
    }));

    const avgRating =
      reviews.length > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
        : 4.6;

    return {
      barcode,
      originalNameJa: String(row.original_name_ja),
      romajiName: String(row.romaji_name),
      brand: String(row.brand),
      manufacturerJa: String(row.manufacturer_ja || row.brand),
      netContents: String(row.net_contents || ''),
      originCountry: String(row.origin_country || 'Japan'),
      category: String(row.category) as ProductCategory,
      priceJpy: Number(row.price_jpy),
      rating: avgRating,
      reviewCount: reviews.length,
      scanCount: Number(row.scan_count),
      rank: rankMap.get(barcode) ?? 1,
      imageUrl: String(row.image_url),
      ingredientsJa: String(row.ingredients_ja || ''),
      allergens: safeParseJson<string[]>(row.allergens, []),
      dietaryTags: safeParseJson<string[]>(row.dietary_tags, []),
      nutrition: safeParseJson<NutritionFacts | null>(row.nutrition, null),
      medicineDetails: safeParseJson<MedicineDetails | null>(row.medicine_details, null),
      applicableStoreIds: safeParseJson<string[]>(row.applicable_store_ids, ['don-quijote', 'matsumoto-kiyoshi']),
      isOtcMedicine: Number(row.is_otc_medicine) === 1,
      otcClass: row.otc_class
        ? (String(row.otc_class) as 'Class 1' | 'Class 2' | 'Class 3' | 'Quasi-Drug')
        : null,
      source: String(row.source) as Product['source'],
      shopLink: row.shop_link ? String(row.shop_link) : undefined,
      localPriceText: row.local_price_text ? String(row.local_price_text) : undefined,
      translations,
      reviews,
    };
  }

  // ---------------- COUPONS ----------------

  listCoupons(storeCategory?: string): StoreCoupon[] {
    const rows =
      storeCategory && storeCategory !== 'all'
        ? (this.db.prepare('SELECT * FROM coupons WHERE store_category = ? ORDER BY redemption_count DESC').all(storeCategory) as Record<string, unknown>[])
        : (this.db.prepare('SELECT * FROM coupons ORDER BY redemption_count DESC').all() as Record<string, unknown>[]);

    return rows.map((r) => this.mapCouponRow(r));
  }

  redeemCoupon(couponId: string, userId?: string | null): StoreCoupon | null {
    const exists = this.db.prepare('SELECT id FROM coupons WHERE id = ?').get(couponId);
    if (!exists) return null;
    this.db.prepare('UPDATE coupons SET redemption_count = redemption_count + 1 WHERE id = ?').run(couponId);
    if (userId) this.awardPoints(userId, 20);
    const row = this.db.prepare('SELECT * FROM coupons WHERE id = ?').get(couponId) as Record<string, unknown>;
    return this.mapCouponRow(row);
  }

  private mapCouponRow(r: Record<string, unknown>): StoreCoupon {
    return {
      id: String(r.id),
      storeId: String(r.store_id),
      storeNameEn: String(r.store_name_en),
      storeNameJa: String(r.store_name_ja),
      storeCategory: String(r.store_category) as StoreCoupon['storeCategory'],
      brandColor: String(r.brand_color),
      badgeText: String(r.badge_text),
      headlineDiscount: String(r.headline_discount),
      taxFreePercent: Number(r.tax_free_percent),
      maxExtraDiscountPercent: Number(r.max_extra_discount_percent),
      barcodeValue: String(r.barcode_value),
      validUntil: String(r.valid_until),
      redemptionCount: Number(r.redemption_count),
      tiers: safeParseJson<StoreCouponTier[]>(r.tiers, []),
      cashierNoteJa: String(r.cashier_note_ja),
      terms: safeParseJson<string[]>(r.terms, []),
      applicableCategories: safeParseJson<ProductCategory[]>(r.applicable_categories, []),
      translations: safeParseJson<StoreCoupon['translations']>(r.translations, {}),
    };
  }

  // ---------------- REVIEWS ----------------

  addReview(input: {
    barcode: string;
    userId?: string | null;
    author: string;
    country: string;
    countryFlag: string;
    rating: number;
    comment: string;
  }): ProductReview {
    const id = `rev_${crypto.randomBytes(6).toString('hex')}`;
    const createdAt = new Date().toISOString();
    const clampedRating = Math.min(5, Math.max(1, Math.round(input.rating)));
    this.db
      .prepare(
        `INSERT INTO reviews (id, barcode, user_id, author, country, country_flag, rating, comment, helpful_count, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
      )
      .run(
        id,
        input.barcode,
        input.userId ?? null,
        input.author.trim() || 'Traveler',
        input.country || 'International',
        input.countryFlag || '🌏',
        clampedRating,
        input.comment.trim(),
        createdAt
      );
    if (input.userId) this.awardPoints(input.userId, 15);
    return {
      id,
      barcode: input.barcode,
      userId: input.userId ?? null,
      author: input.author.trim() || 'Traveler',
      country: input.country || 'International',
      countryFlag: input.countryFlag || '🌏',
      rating: clampedRating,
      comment: input.comment.trim(),
      helpfulCount: 0,
      date: createdAt.slice(0, 10),
    };
  }

  // ---------------- HISTORY & FAVORITES ----------------

  recordScanHistory(userId: string, barcode: string, scannedAt = Date.now()): void {
    this.db.prepare('DELETE FROM user_history WHERE user_id = ? AND barcode = ?').run(userId, barcode);
    this.db
      .prepare('INSERT INTO user_history (user_id, barcode, scanned_at) VALUES (?, ?, ?)')
      .run(userId, barcode, scannedAt);
  }

  getUserHistory(userId: string): { barcode: string; scannedAt: number }[] {
    const rows = this.db
      .prepare('SELECT barcode, scanned_at FROM user_history WHERE user_id = ? ORDER BY scanned_at DESC LIMIT 50')
      .all(userId) as { barcode: string; scanned_at: number }[];
    return rows.map((r) => ({ barcode: r.barcode, scannedAt: r.scanned_at }));
  }

  clearUserHistory(userId: string): void {
    this.db.prepare('DELETE FROM user_history WHERE user_id = ?').run(userId);
  }

  addFavorite(userId: string, barcode: string): void {
    this.db
      .prepare('INSERT OR IGNORE INTO user_favorites (user_id, barcode, created_at) VALUES (?, ?, ?)')
      .run(userId, barcode, Date.now());
  }

  removeFavorite(userId: string, barcode: string): void {
    this.db.prepare('DELETE FROM user_favorites WHERE user_id = ? AND barcode = ?').run(userId, barcode);
  }

  getUserFavorites(userId: string): string[] {
    const rows = this.db
      .prepare('SELECT barcode FROM user_favorites WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as { barcode: string }[];
    return rows.map((r) => r.barcode);
  }

  // ---------------- ARTICLES ----------------

  listArticles(): Article[] {
    const rows = this.db.prepare('SELECT * FROM articles ORDER BY published_at DESC').all() as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      slug: String(r.slug),
      category: String(r.category),
      imageUrl: String(r.image_url),
      featuredBarcodes: safeParseJson<string[]>(r.featured_barcodes, []),
      translations: safeParseJson<Partial<Record<SupportedLanguage, ArticleTranslation>>>(r.translations, {}),
      publishedAt: String(r.published_at),
    }));
  }

  // ---------------- PROXY ORDERS & CHAT ----------------

  createProxyOrder(input: {
    userId: string | null;
    items: ProxyOrderItem[];
    destinationCountry: string;
    shippingAddress: string;
  }): ProxyOrder {
    const id = `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const subtotalJpy = input.items.reduce((sum, item) => sum + item.priceJpy * item.quantity, 0);
    const proxyFeeJpy = Math.max(500, Math.round(subtotalJpy * 0.08));
    const shippingJpy = input.destinationCountry.toLowerCase().includes('japan') ? 650 : 2400;
    const totalJpy = subtotalJpy + proxyFeeJpy + shippingJpy;
    const createdAt = new Date().toISOString();

    const initialMessages: ProxyChatMessage[] = [
      {
        id: `msg_${crypto.randomBytes(4).toString('hex')}`,
        sender: 'concierge',
        text: `Konnichiwa! AI Pharma Concierge received your Japan proxy order ${id} (${input.items.length} item(s), total ¥${totalJpy.toLocaleString()}). Our Tokyo pharmacist & shopping team will source authentic Japanese store stock and send photo verification before dispatch.`,
        timestamp: createdAt,
      },
    ];

    this.db
      .prepare(
        `INSERT INTO proxy_orders (id, user_id, items, subtotal_jpy, proxy_fee_jpy, shipping_jpy, total_jpy, destination_country, shipping_address, status, chat_messages, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', ?, ?)`
      )
      .run(
        id,
        input.userId,
        JSON.stringify(input.items),
        subtotalJpy,
        proxyFeeJpy,
        shippingJpy,
        totalJpy,
        input.destinationCountry,
        input.shippingAddress,
        JSON.stringify(initialMessages),
        createdAt
      );

    return this.getProxyOrderById(id)!;
  }

  listProxyOrders(userId: string | null): ProxyOrder[] {
    const rows = userId
      ? (this.db.prepare('SELECT * FROM proxy_orders WHERE user_id = ? ORDER BY created_at DESC').all(userId) as Record<string, unknown>[])
      : (this.db.prepare('SELECT * FROM proxy_orders ORDER BY created_at DESC LIMIT 20').all() as Record<string, unknown>[]);
    return rows.map((r) => this.mapProxyOrderRow(r));
  }

  getProxyOrderById(id: string): ProxyOrder | null {
    const row = this.db.prepare('SELECT * FROM proxy_orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.mapProxyOrderRow(row) : null;
  }

  addProxyOrderMessage(orderId: string, text: string): ProxyOrder | null {
    const order = this.getProxyOrderById(orderId);
    if (!order) return null;
    const now = new Date().toISOString();
    const userMsg: ProxyChatMessage = {
      id: `msg_${crypto.randomBytes(4).toString('hex')}`,
      sender: 'user',
      text: text.trim(),
      timestamp: now,
    };

    const lower = text.toLowerCase();
    let replyText =
      'Thank you! Our Tokyo AI Pharma shopper has noted your message and will send shelf & receipt verification photos shortly.';
    if (lower.includes('expiry') || lower.includes('fresh') || lower.includes('date')) {
      replyText =
        'Noted! We always select fresh batches with maximum expiration dates and photograph the stamp before packing.';
    } else if (lower.includes('dhl') || lower.includes('ems') || lower.includes('ship')) {
      replyText =
        'We ship internationally from Tokyo via DHL Express or Japan Post EMS (3–5 business days with full tracking).';
    }

    const conciergeReply: ProxyChatMessage = {
      id: `msg_${crypto.randomBytes(4).toString('hex')}`,
      sender: 'concierge',
      text: replyText,
      timestamp: new Date(Date.now() + 500).toISOString(),
    };

    const nextStatus = order.status === 'submitted' ? 'purchasing' : order.status;
    this.db
      .prepare('UPDATE proxy_orders SET chat_messages = ?, status = ? WHERE id = ?')
      .run(JSON.stringify([...order.chatMessages, userMsg, conciergeReply]), nextStatus, orderId);

    return this.getProxyOrderById(orderId);
  }

  private mapProxyOrderRow(r: Record<string, unknown>): ProxyOrder {
    return {
      id: String(r.id),
      userId: r.user_id ? String(r.user_id) : null,
      items: safeParseJson<ProxyOrderItem[]>(r.items, []),
      subtotalJpy: Number(r.subtotal_jpy),
      proxyFeeJpy: Number(r.proxy_fee_jpy),
      shippingJpy: Number(r.shipping_jpy),
      totalJpy: Number(r.total_jpy),
      destinationCountry: String(r.destination_country),
      shippingAddress: String(r.shipping_address),
      status: String(r.status) as ProxyOrder['status'],
      chatMessages: safeParseJson<ProxyChatMessage[]>(r.chat_messages, []),
      createdAt: String(r.created_at),
    };
  }

  // ---------------- ANALYTICS & STATS ----------------

  getStatsSummary(): {
    totalProducts: number;
    totalTranslations: number;
    totalCoupons: number;
    totalReviews: number;
    totalScans: number;
    totalOrders: number;
    topCategories: { category: string; scans: number; productCount: number }[];
  } {
    const p = this.db.prepare('SELECT COUNT(*) as c, COALESCE(SUM(scan_count), 0) as s FROM products').get() as {
      c: number;
      s: number;
    };
    const t = this.db.prepare('SELECT COUNT(*) as c FROM product_translations').get() as { c: number };
    const cp = this.db.prepare('SELECT COUNT(*) as c FROM coupons').get() as { c: number };
    const r = this.db.prepare('SELECT COUNT(*) as c FROM reviews').get() as { c: number };
    const o = this.db.prepare('SELECT COUNT(*) as c FROM proxy_orders').get() as { c: number };
    const cats = this.db
      .prepare('SELECT category, SUM(scan_count) as scans, COUNT(*) as productCount FROM products GROUP BY category ORDER BY scans DESC')
      .all() as { category: string; scans: number; productCount: number }[];

    return {
      totalProducts: p.c,
      totalTranslations: t.c,
      totalCoupons: cp.c,
      totalReviews: r.c,
      totalScans: p.s,
      totalOrders: o.c,
      topCategories: cats,
    };
  }
}
