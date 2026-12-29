import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppNotification,
  AppThemeMode,
  ArcadeState,
  HealthChatMessage,
  Product,
  ProxyCartItem,
  ProxyOrder,
  ScannedHistoryItem,
  ShoppingListItem,
  SupportedLanguage,
  UserProfile,
} from '../types/product';

const KEYS = {
  LANGUAGE: '@aipharma_v5_language',
  API_URL: '@aipharma_v5_api_url',
  AUTH_TOKEN: '@aipharma_v5_auth_token',
  USER_PROFILE: '@aipharma_v5_user_profile',
  ALLERGENS: '@aipharma_v5_allergens',
  DIETARY: '@aipharma_v5_dietary',
  HISTORY: '@aipharma_v5_history',
  FAVORITES: '@aipharma_v5_favorites',
  SHOPPING_LIST: '@aipharma_v5_shopping_list',
  PROXY_CART: '@aipharma_v5_proxy_cart',
  LOCAL_ORDERS: '@aipharma_v5_local_orders',
  PRODUCT_CACHE: '@aipharma_v5_product_cache',
  THEME_MODE: '@aipharma_v5_theme_mode',
  GEMINI_KEY: '@aipharma_v5_gemini_key',
  ARCADE_STATE: '@aipharma_v5_arcade_state',
  HEALTH_CHAT: '@aipharma_v5_health_chat',
  NOTIFICATIONS: '@aipharma_v5_notifications',
};

export const DEFAULT_ARCADE_STATE: ArcadeState = {
  points: 350,
  rouletteSpinsToday: 0,
  rouletteLastDate: new Date().toISOString().slice(0, 10),
  vouchers: [],
  totalGamesWon: 0,
};

export const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-welcome',
    title: 'Welcome to AI Pharma Unified v5.0',
    body: '110 Japan & Global OTC medicines + OpenFDA + Wikipedia live lookup + Health Arcade unlocked!',
    icon: 'sparkles',
    timestamp: 'Just now',
    read: false,
  },
  {
    id: 'notif-spins',
    title: '3 Free Daily Lucky Clover Spins Ready!',
    body: 'Spin the Health Arcade Roulette to earn Loyalty Points (P) and redeem 10% OFF Pharmacy Vouchers.',
    icon: 'gift',
    timestamp: 'Today',
    read: false,
  },
];

export interface PersistedAppState {
  language: SupportedLanguage;
  apiUrl: string;
  authToken: string | null;
  userProfile: UserProfile | null;
  allergenProfile: string[];
  dietaryPreferences: string[];
  scannedHistory: ScannedHistoryItem[];
  favoriteBarcodes: string[];
  shoppingList: ShoppingListItem[];
  proxyCart: ProxyCartItem[];
  localOrders: ProxyOrder[];
  cachedProducts: Product[];
  themeMode: AppThemeMode;
  userGeminiKey: string;
  arcadeState: ArcadeState;
  healthChat: HealthChatMessage[];
  notifications: AppNotification[];
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    if (value === null || value === undefined) {
      await AsyncStorage.removeItem(key);
    } else {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export const storage = {
  async loadAll(defaultApiUrl: string): Promise<PersistedAppState> {
    const [
      language,
      apiUrl,
      authToken,
      userProfile,
      allergenProfile,
      dietaryPreferences,
      scannedHistory,
      favoriteBarcodes,
      shoppingList,
      proxyCart,
      localOrders,
      cachedProducts,
      themeMode,
      userGeminiKey,
      arcadeState,
      healthChat,
      notifications,
    ] = await Promise.all([
      readJson<SupportedLanguage>(KEYS.LANGUAGE, 'en'),
      readJson<string>(KEYS.API_URL, defaultApiUrl),
      readJson<string | null>(KEYS.AUTH_TOKEN, null),
      readJson<UserProfile | null>(KEYS.USER_PROFILE, null),
      readJson<string[]>(KEYS.ALLERGENS, []),
      readJson<string[]>(KEYS.DIETARY, []),
      readJson<ScannedHistoryItem[]>(KEYS.HISTORY, [
        { barcode: '4987188100578', scannedAt: Date.now() - 3600000 },
        { barcode: '4987107610867', scannedAt: Date.now() - 7200000 },
        { barcode: '300450449108', scannedAt: Date.now() - 14400000 },
      ]),
      readJson<string[]>(KEYS.FAVORITES, ['4987188100578', '4987033409060', '4987107610867']),
      readJson<ShoppingListItem[]>(KEYS.SHOPPING_LIST, [
        { barcode: '4987188100578', quantity: 2, purchased: false, addedAt: Date.now() - 5000000 },
        { barcode: '4987033409060', quantity: 1, purchased: false, addedAt: Date.now() - 4000000 },
        { barcode: '4987306054233', quantity: 1, purchased: false, addedAt: Date.now() - 3000000 },
      ]),
      readJson<ProxyCartItem[]>(KEYS.PROXY_CART, []),
      readJson<ProxyOrder[]>(KEYS.LOCAL_ORDERS, []),
      readJson<Product[]>(KEYS.PRODUCT_CACHE, []),
      readJson<AppThemeMode>(KEYS.THEME_MODE, 'royal'),
      readJson<string>(KEYS.GEMINI_KEY, ''),
      readJson<ArcadeState>(KEYS.ARCADE_STATE, DEFAULT_ARCADE_STATE),
      readJson<HealthChatMessage[]>(KEYS.HEALTH_CHAT, []),
      readJson<AppNotification[]>(KEYS.NOTIFICATIONS, DEFAULT_NOTIFICATIONS),
    ]);

    const today = new Date().toISOString().slice(0, 10);
    const normalizedArcade: ArcadeState =
      arcadeState.rouletteLastDate === today
        ? arcadeState
        : { ...arcadeState, rouletteSpinsToday: 0, rouletteLastDate: today };

    return {
      language,
      apiUrl: apiUrl || defaultApiUrl,
      authToken,
      userProfile,
      allergenProfile,
      dietaryPreferences,
      scannedHistory,
      favoriteBarcodes,
      shoppingList,
      proxyCart,
      localOrders,
      cachedProducts,
      themeMode: themeMode === 'obsidian' ? 'obsidian' : 'royal',
      userGeminiKey: userGeminiKey || '',
      arcadeState: normalizedArcade,
      healthChat,
      notifications,
    };
  },

  saveLanguage: (lang: SupportedLanguage) => writeJson(KEYS.LANGUAGE, lang),
  saveApiUrl: (url: string) => writeJson(KEYS.API_URL, url),
  saveAuth: (token: string | null, user: UserProfile | null) =>
    Promise.all([writeJson(KEYS.AUTH_TOKEN, token), writeJson(KEYS.USER_PROFILE, user)]),
  saveAllergens: (allergens: string[]) => writeJson(KEYS.ALLERGENS, allergens),
  saveDietary: (dietary: string[]) => writeJson(KEYS.DIETARY, dietary),
  saveHistory: (history: ScannedHistoryItem[]) => writeJson(KEYS.HISTORY, history.slice(0, 50)),
  saveFavorites: (favorites: string[]) => writeJson(KEYS.FAVORITES, favorites),
  saveShoppingList: (list: ShoppingListItem[]) => writeJson(KEYS.SHOPPING_LIST, list),
  saveProxyCart: (cart: ProxyCartItem[]) => writeJson(KEYS.PROXY_CART, cart),
  saveLocalOrders: (orders: ProxyOrder[]) => writeJson(KEYS.LOCAL_ORDERS, orders),
  saveCachedProducts: (products: Product[]) => writeJson(KEYS.PRODUCT_CACHE, products.slice(0, 130)),
  saveThemeMode: (mode: AppThemeMode) => writeJson(KEYS.THEME_MODE, mode),
  saveGeminiKey: (key: string) => writeJson(KEYS.GEMINI_KEY, key.trim()),
  saveArcadeState: (state: ArcadeState) => writeJson(KEYS.ARCADE_STATE, state),
  saveHealthChat: (messages: HealthChatMessage[]) => writeJson(KEYS.HEALTH_CHAT, messages.slice(-40)),
  saveNotifications: (items: AppNotification[]) => writeJson(KEYS.NOTIFICATIONS, items.slice(0, 30)),
};
