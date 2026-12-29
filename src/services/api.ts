import { Platform } from 'react-native';
import {
  Article,
  BackendHealth,
  CountryCode,
  CountryComparisonResult,
  OcrTranslationResult,
  Product,
  ProductCategory,
  ProductReview,
  ProxyCartItem,
  ProxyOrder,
  StoreBranch,
  StoreCoupon,
  SupportedLanguage,
  UserProfile,
} from '../types/product';

export function getDefaultApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv && fromEnv.trim()) {
    return fromEnv.trim().replace(/\/+$/, '');
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:4000';
  }
  return 'http://localhost:4000';
}

export interface PharmaAdvisorReply {
  barcode?: string;
  answer: string;
  safetyHighlights: string[];
  suggestedBarcodes?: string[];
  disclaimer: string;
  engine: 'gemini' | 'pharma-rules';
}

export interface GlobalSearchResponse {
  query: string;
  localCount: number;
  openFdaCount: number;
  wikipediaCount: number;
  count: number;
  products: Product[];
}

export interface NearbyStoresResponse {
  referenceArea: string;
  usingLiveJapanGps: boolean;
  outsideJapanNotice: boolean;
  stores: StoreBranch[];
}

export class PaykeApiClient {
  private baseUrl: string;
  private token: string | null = null;
  private geminiApiKey: string | null = null;

  constructor(baseUrl?: string) {
    this.baseUrl = (baseUrl || getDefaultApiUrl()).replace(/\/+$/, '');
  }

  setBaseUrl(url: string) {
    this.baseUrl = url.trim().replace(/\/+$/, '');
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  setToken(token: string | null) {
    this.token = token;
  }

  setGeminiApiKey(key: string | null) {
    const clean = key?.trim() || '';
    this.geminiApiKey = clean.length > 10 ? clean : null;
  }

  private async request<T>(
    path: string,
    options: RequestInit = {},
    timeoutMs = 7000
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      ...(this.geminiApiKey ? { 'X-Gemini-Api-Key': this.geminiApiKey } : {}),
      ...((options.headers as Record<string, string>) || {}),
    };

    try {
      const res = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        headers,
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = (data as { error?: string }).error || `Request failed (${res.status})`;
        const err = new Error(message) as Error & { status?: number };
        err.status = res.status;
        throw err;
      }
      return data as T;
    } finally {
      clearTimeout(timer);
    }
  }

  async checkHealth(): Promise<BackendHealth> {
    return this.request<BackendHealth>('/api/health', {}, 3500);
  }

  async listProducts(params?: {
    category?: string;
    symptom?: string;
    country?: string;
    query?: string;
    sort?: string;
    excludeAllergens?: string[];
  }): Promise<Product[]> {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.symptom && params.symptom !== 'all') qs.set('symptom', params.symptom);
    if (params?.country && params.country !== 'all') qs.set('country', params.country);
    if (params?.query) qs.set('q', params.query);
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.excludeAllergens && params.excludeAllergens.length > 0) {
      qs.set('excludeAllergens', params.excludeAllergens.join(','));
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const data = await this.request<{ products: Product[] }>(`/api/products${suffix}`);
    return data.products;
  }

  async searchGlobalMedicines(query: string, includeLive = true): Promise<GlobalSearchResponse> {
    return this.request<GlobalSearchResponse>(
      `/api/global/search?q=${encodeURIComponent(query.trim())}&live=${includeLive ? '1' : '0'}`,
      {},
      12000
    );
  }

  async askAiPharmacist(input: {
    barcode: string;
    question: string;
    targetLanguage: SupportedLanguage;
    userAllergens?: string[];
  }): Promise<PharmaAdvisorReply> {
    return this.request<PharmaAdvisorReply>(
      '/api/pharma/ask',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      16000
    );
  }

  async consultAiHealth(input: {
    question: string;
    targetLanguage: SupportedLanguage;
    barcode?: string;
    userAllergens?: string[];
    homeCountry?: string;
  }): Promise<PharmaAdvisorReply> {
    return this.request<PharmaAdvisorReply>(
      '/api/pharma/consult',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      18000
    );
  }

  async compareProductByCountry(
    barcode: string,
    country: CountryCode
  ): Promise<CountryComparisonResult> {
    const data = await this.request<{ comparison: CountryComparisonResult }>(
      `/api/products/${encodeURIComponent(barcode)}/compare?country=${encodeURIComponent(country)}`
    );
    return data.comparison;
  }

  async findNearbyStores(params: {
    lat?: number | null;
    lng?: number | null;
    city?: string;
    barcode?: string;
    limit?: number;
  }): Promise<NearbyStoresResponse> {
    const qs = new URLSearchParams();
    if (typeof params.lat === 'number' && typeof params.lng === 'number') {
      qs.set('lat', String(params.lat));
      qs.set('lng', String(params.lng));
    }
    if (params.city) qs.set('city', params.city);
    if (params.barcode) qs.set('barcode', params.barcode);
    if (params.limit) qs.set('limit', String(params.limit));
    return this.request<NearbyStoresResponse>(`/api/stores/nearby?${qs.toString()}`);
  }

  async lookupBarcode(barcode: string, lang: SupportedLanguage): Promise<Product> {
    const data = await this.request<{ product: Product }>(
      `/api/products/${encodeURIComponent(barcode.trim())}?lang=${encodeURIComponent(lang)}`,
      {},
      12000
    );
    return data.product;
  }

  async translateProduct(barcode: string, targetLanguage: SupportedLanguage): Promise<Product> {
    const data = await this.request<{ product: Product }>(
      `/api/products/${encodeURIComponent(barcode)}/translate`,
      {
        method: 'POST',
        body: JSON.stringify({ targetLanguage }),
      },
      15000
    );
    return data.product;
  }

  async contributeProduct(input: {
    barcode: string;
    originalNameJa: string;
    title: string;
    brand: string;
    category: ProductCategory;
    priceJpy: number;
    description: string;
    ingredientsText: string;
    allergens: string[];
    language: SupportedLanguage;
  }): Promise<Product> {
    const data = await this.request<{ product: Product }>('/api/products', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return data.product;
  }

  async submitReview(
    barcode: string,
    input: { author: string; country: string; countryFlag: string; rating: number; comment: string }
  ): Promise<{ review: ProductReview; product: Product }> {
    return this.request<{ review: ProductReview; product: Product }>(
      `/api/products/${encodeURIComponent(barcode)}/reviews`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
  }

  async listArticles(): Promise<Article[]> {
    const data = await this.request<{ articles: Article[] }>('/api/articles');
    return data.articles;
  }

  async listCoupons(category?: string): Promise<StoreCoupon[]> {
    const suffix = category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : '';
    const data = await this.request<{ coupons: StoreCoupon[] }>(`/api/coupons${suffix}`);
    return data.coupons;
  }

  async redeemCoupon(couponId: string): Promise<{ coupon: StoreCoupon; pointsAwarded: number }> {
    return this.request<{ coupon: StoreCoupon; pointsAwarded: number }>(
      `/api/coupons/${encodeURIComponent(couponId)}/redeem`,
      { method: 'POST' }
    );
  }

  async analyzeLabelOcr(input: {
    imageBase64?: string;
    mimeType?: string;
    labelTextJa?: string;
    targetLanguage: SupportedLanguage;
  }): Promise<OcrTranslationResult> {
    const data = await this.request<{ result: OcrTranslationResult }>(
      '/api/ocr/translate',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      20000
    );
    return data.result;
  }

  async login(email: string, password: string): Promise<{ user: UserProfile; token: string }> {
    return this.request<{ user: UserProfile; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(input: {
    email: string;
    password: string;
    displayName: string;
    country: string;
    countryFlag: string;
    preferredLanguage: SupportedLanguage;
  }): Promise<{ user: UserProfile; token: string }> {
    return this.request<{ user: UserProfile; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async updateProfile(updates: {
    displayName?: string;
    country?: string;
    countryFlag?: string;
    preferredLanguage?: SupportedLanguage;
    allergenProfile?: string[];
    dietaryPreferences?: string[];
  }): Promise<UserProfile> {
    const data = await this.request<{ user: UserProfile }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return data.user;
  }

  async listProxyOrders(): Promise<ProxyOrder[]> {
    const data = await this.request<{ orders: ProxyOrder[] }>('/api/proxy-orders');
    return data.orders;
  }

  async createProxyOrder(input: {
    items: ProxyCartItem[];
    destinationCountry: string;
    shippingAddress: string;
  }): Promise<ProxyOrder> {
    const data = await this.request<{ order: ProxyOrder }>('/api/proxy-orders', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return data.order;
  }

  async sendProxyMessage(orderId: string, text: string): Promise<ProxyOrder> {
    const data = await this.request<{ order: ProxyOrder }>(
      `/api/proxy-orders/${encodeURIComponent(orderId)}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({ text }),
      }
    );
    return data.order;
  }

  async syncFavorite(barcode: string, add: boolean): Promise<string[]> {
    const data = await this.request<{ favorites: string[] }>(
      `/api/user/favorites/${encodeURIComponent(barcode)}`,
      { method: add ? 'POST' : 'DELETE' }
    );
    return data.favorites;
  }

  async clearRemoteHistory(): Promise<void> {
    await this.request('/api/user/history', { method: 'DELETE' });
  }
}

export const apiClient = new PaykeApiClient();

export function resolveProductImageUrl(url?: string | null): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  if (url.startsWith('/')) {
    const sep = url.includes('?') ? '&' : '?';
    return `${apiClient.getBaseUrl()}${url}${sep}v=5`;
  }
  return url;
}
