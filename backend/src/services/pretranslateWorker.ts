import type { PaykeDatabase } from '../db/database.ts';
import type { TtlLruCache } from '../db/cache.ts';
import type { Product, SupportedLanguage } from '../types.ts';
import { SUPPORTED_LANGUAGES } from '../types.ts';
import type { TranslationService } from './translationService.ts';

export class PretranslateWorker {
  private readonly queue: string[] = [];
  private isProcessing = false;
  private processedCount = 0;
  private readonly db: PaykeDatabase;
  private readonly cache: TtlLruCache<Product>;
  private readonly translator: TranslationService;

  constructor(
    db: PaykeDatabase,
    cache: TtlLruCache<Product>,
    translator: TranslationService
  ) {
    this.db = db;
    this.cache = cache;
    this.translator = translator;
  }

  warmPopularCache(limit = 20): number {
    const popular = this.db.listProducts({ sort: 'scans' }).slice(0, limit);
    for (const prod of popular) {
      this.cache.set(`product:${prod.barcode}`, prod);
    }
    return popular.length;
  }

  enqueueBarcode(barcode: string): void {
    if (!this.queue.includes(barcode)) {
      this.queue.push(barcode);
      void this.drain();
    }
  }

  private async drain(): Promise<void> {
    if (this.isProcessing) return;
    this.isProcessing = true;
    try {
      while (this.queue.length > 0) {
        const barcode = this.queue.shift()!;
        const product = this.db.getProductByBarcode(barcode);
        if (!product) continue;

        const missingLangs = SUPPORTED_LANGUAGES.filter((l) => !product.translations[l]);
        for (const lang of missingLangs as SupportedLanguage[]) {
          const translated = await this.translator.translateProduct(product, lang);
          this.db.upsertTranslation(barcode, lang, translated);
        }

        const refreshed = this.db.getProductByBarcode(barcode);
        if (refreshed) {
          this.cache.set(`product:${barcode}`, refreshed);
        }
        this.processedCount += 1;
      }
    } finally {
      this.isProcessing = false;
    }
  }

  stats(): { queued: number; processed: number; isProcessing: boolean } {
    return {
      queued: this.queue.length,
      processed: this.processedCount,
      isProcessing: this.isProcessing,
    };
  }
}
