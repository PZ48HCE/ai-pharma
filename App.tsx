import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { THEME, getPalette } from './src/styles/theme';
import { UI_STRINGS } from './src/i18n/uiStrings';
import {
  AppNotification,
  AppThemeMode,
  ArcadeState,
  Article,
  BackendHealth,
  CountryCode,
  HealthChatMessage,
  MedicineSymptomCategory,
  Product,
  ProductCategory,
  ProxyCartItem,
  ProxyOrder,
  ScannedHistoryItem,
  ShoppingListItem,
  StoreCoupon,
  SupportedLanguage,
  UserProfile,
} from './src/types/product';
import { MOCK_PRODUCTS } from './src/data/mockProducts';
import { OFFLINE_ARTICLES } from './src/data/offlineArticles';
import { OFFLINE_COUPONS } from './src/data/offlineCoupons';
import { apiClient, getDefaultApiUrl } from './src/services/api';
import { DEFAULT_ARCADE_STATE, DEFAULT_NOTIFICATIONS, storage } from './src/services/storage';
import { requestUserGpsLocation, UserLocationState } from './src/services/locationService';

import { Header } from './src/components/Header';
import { HomeView } from './src/components/HomeView';
import { CouponsView, CouponLiveModal } from './src/components/CouponsView';
import { ScannerView } from './src/components/ScannerView';
import { ColumnRankingsView } from './src/components/ColumnRankingsView';
import { MyPageView } from './src/components/MyPageView';
import { ProductDetailModal } from './src/components/ProductDetailModal';
import { LanguagePickerModal } from './src/components/LanguagePickerModal';
import { BarcodeSimulatorSheet } from './src/components/BarcodeSimulatorSheet';
import { ManualBarcodeModal } from './src/components/ManualBarcodeModal';
import { LabelOcrModal } from './src/components/LabelOcrModal';
import { ContributeProductModal } from './src/components/ContributeProductModal';
import { TaxFreeCalculatorModal } from './src/components/TaxFreeCalculatorModal';
import { AiHealthConsultantModal } from './src/components/AiHealthConsultantModal';
import { HealthArcadeModal } from './src/components/HealthArcadeModal';

type MainTab = 'home' | 'coupons' | 'scanner' | 'column' | 'myPage';

function mergeProducts(base: Product[], incoming: Product[]): Product[] {
  const map = new Map<string, Product>();
  for (const p of base) map.set(p.barcode, p);
  for (const p of incoming) map.set(p.barcode, p);
  return Array.from(map.values());
}

export default function App() {
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>('en');
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [columnSubTab, setColumnSubTab] = useState<'rankings' | 'columns'>('rankings');
  const [rankingCategory, setRankingCategory] = useState<'all' | ProductCategory>('all');
  const [rankingSymptom, setRankingSymptom] = useState<'all' | MedicineSymptomCategory>('all');
  const [myPageSubTab, setMyPageSubTab] = useState<'list' | 'history' | 'allergens' | 'chat'>('list');

  // Data state (53 real Japanese OTC medicines & foods + 10 major Japan store coupons + 4 AI Pharma guides)
  const [products, setProducts] = useState<Product[]>(MOCK_PRODUCTS);
  const [coupons, setCoupons] = useState<StoreCoupon[]>(OFFLINE_COUPONS);
  const [articles, setArticles] = useState<Article[]>(OFFLINE_ARTICLES);
  const [scannedHistory, setScannedHistory] = useState<ScannedHistoryItem[]>([]);
  const [favoriteBarcodes, setFavoriteBarcodes] = useState<string[]>([]);
  const [shoppingList, setShoppingList] = useState<ShoppingListItem[]>([]);
  const [allergenProfile, setAllergenProfile] = useState<string[]>([]);
  const [dietaryPreferences, setDietaryPreferences] = useState<string[]>([]);
  const [proxyCart, setProxyCart] = useState<ProxyCartItem[]>([]);
  const [proxyOrders, setProxyOrders] = useState<ProxyOrder[]>([]);

  // Auth & Backend connection state
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [apiUrl, setApiUrl] = useState<string>(getDefaultApiUrl());
  const [isApiOnline, setIsApiOnline] = useState<boolean>(false);
  const [backendHealth, setBackendHealth] = useState<BackendHealth | null>(null);

  // Loading & modal states
  const [isLoadingLookup, setIsLoadingLookup] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);
  const [quickCouponModal, setQuickCouponModal] = useState<StoreCoupon | null>(null);
  const [isLanguagePickerVisible, setIsLanguagePickerVisible] = useState(false);
  const [isSimulatorVisible, setIsSimulatorVisible] = useState(false);
  const [isManualEntryVisible, setIsManualEntryVisible] = useState(false);
  const [isLabelOcrVisible, setIsLabelOcrVisible] = useState(false);
  const [isContributeVisible, setIsContributeVisible] = useState(false);
  const [isTaxCalcVisible, setIsTaxCalcVisible] = useState(false);
  const [missingBarcode, setMissingBarcode] = useState('');

  // Unified AI Pharma + PharmaGlobe features: Theme, Gemini key, Health Consultant Chat, Loyalty Arcade, Notifications
  const [themeMode, setThemeMode] = useState<AppThemeMode>('royal');
  const [userGeminiKey, setUserGeminiKey] = useState('');
  const [arcadeState, setArcadeState] = useState<ArcadeState>(DEFAULT_ARCADE_STATE);
  const [healthChat, setHealthChat] = useState<HealthChatMessage[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>(DEFAULT_NOTIFICATIONS);
  const [isHealthChatVisible, setIsHealthChatVisible] = useState(false);
  const [healthChatFocusProduct, setHealthChatFocusProduct] = useState<Product | null>(null);
  const [isArcadeVisible, setIsArcadeVisible] = useState(false);

  const palette = getPalette(themeMode);

  // Home-country comparison & user GPS location state
  const [homeCountry, setHomeCountry] = useState<CountryCode>('NP');
  const [userLocation, setUserLocation] = useState<UserLocationState>({
    status: 'idle',
    lat: null,
    lng: null,
    selectedCityKey: 'shibuya',
    errorMessage: null,
  });

  const handleRequestLocation = useCallback(async () => {
    setUserLocation((prev) => ({ ...prev, status: 'requesting', errorMessage: null }));
    const res = await requestUserGpsLocation();
    if (res.granted && typeof res.lat === 'number' && typeof res.lng === 'number') {
      setUserLocation((prev) => ({
        ...prev,
        status: 'granted',
        lat: res.lat!,
        lng: res.lng!,
        errorMessage: null,
      }));
    } else {
      setUserLocation((prev) => ({
        ...prev,
        status: 'denied',
        errorMessage: res.error || 'Location permission was declined.',
      }));
    }
  }, []);

  const handleSelectJapanCity = useCallback((cityKey: string) => {
    setUserLocation((prev) => ({ ...prev, selectedCityKey: cityKey }));
  }, []);

  const strings = UI_STRINGS[currentLanguage] || UI_STRINGS.en;

  const syncWithBackend = useCallback(async (targetUrl?: string) => {
    if (targetUrl) apiClient.setBaseUrl(targetUrl);
    try {
      const health = await apiClient.checkHealth();
      setIsApiOnline(true);
      setBackendHealth(health);

      const [remoteProducts, remoteCoupons, remoteArticles, remoteOrders] = await Promise.all([
        apiClient.listProducts(),
        apiClient.listCoupons(),
        apiClient.listArticles(),
        apiClient.listProxyOrders().catch(() => [] as ProxyOrder[]),
      ]);

      if (remoteProducts.length > 0) {
        setProducts((prev) => {
          const merged = mergeProducts(prev, remoteProducts);
          void storage.saveCachedProducts(merged);
          return merged;
        });
      }
      if (remoteCoupons.length > 0) setCoupons(remoteCoupons);
      if (remoteArticles.length > 0) setArticles(remoteArticles);
      if (remoteOrders.length > 0) {
        setProxyOrders(remoteOrders);
        void storage.saveLocalOrders(remoteOrders);
      }
    } catch {
      setIsApiOnline(false);
      setBackendHealth(null);
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = 'AI Pharma — Unified Global OTC Medicine & Japan Scanner';
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const saved = await storage.loadAll(getDefaultApiUrl());
      if (!mounted) return;
      setCurrentLanguage(saved.language);
      setApiUrl(saved.apiUrl);
      setAllergenProfile(saved.allergenProfile);
      setDietaryPreferences(saved.dietaryPreferences);
      setScannedHistory(saved.scannedHistory);
      setFavoriteBarcodes(saved.favoriteBarcodes);
      setShoppingList(saved.shoppingList);
      setProxyCart(saved.proxyCart);
      setProxyOrders(saved.localOrders);
      setThemeMode(saved.themeMode);
      setUserGeminiKey(saved.userGeminiKey);
      apiClient.setGeminiApiKey(saved.userGeminiKey);
      setArcadeState(saved.arcadeState);
      setHealthChat(saved.healthChat);
      setNotifications(saved.notifications);
      if (saved.cachedProducts.length > 0) {
        setProducts(mergeProducts(MOCK_PRODUCTS, saved.cachedProducts));
      }
      if (saved.authToken && saved.userProfile) {
        apiClient.setToken(saved.authToken);
        setUserProfile(saved.userProfile);
      }
      await syncWithBackend(saved.apiUrl);
    })();
    return () => {
      mounted = false;
    };
  }, [syncWithBackend]);

  const handleChangeThemeMode = (mode: AppThemeMode) => {
    setThemeMode(mode);
    void storage.saveThemeMode(mode);
  };

  const handleToggleThemeMode = () => {
    handleChangeThemeMode(themeMode === 'royal' ? 'obsidian' : 'royal');
  };

  const handleSaveGeminiKey = (key: string) => {
    const clean = key.trim();
    setUserGeminiKey(clean);
    apiClient.setGeminiApiKey(clean);
    void storage.saveGeminiKey(clean);
  };

  const handleUpdateArcade = (next: ArcadeState) => {
    setArcadeState(next);
    void storage.saveArcadeState(next);
  };

  const handleUpdateHealthChat = (next: HealthChatMessage[]) => {
    setHealthChat(next);
    void storage.saveHealthChat(next);
  };

  const handleMarkNotificationsRead = () => {
    const next = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(next);
    void storage.saveNotifications(next);
  };

  const handleLanguageChange = async (lang: SupportedLanguage) => {
    setCurrentLanguage(lang);
    if (lang === 'ne') setHomeCountry('NP');
    else if (lang === 'ko') setHomeCountry('KR');
    else if (lang === 'th') setHomeCountry('TH');
    else if (lang === 'vi') setHomeCountry('VN');
    else if (lang === 'zh-TW') setHomeCountry('TW');
    void storage.saveLanguage(lang);
    if (userProfile && isApiOnline) {
      void apiClient.updateProfile({ preferredLanguage: lang }).catch(() => {});
    }
    if (selectedProduct && !selectedProduct.translations[lang] && isApiOnline) {
      setIsTranslating(true);
      try {
        const updated = await apiClient.translateProduct(selectedProduct.barcode, lang);
        setSelectedProduct(updated);
        setProducts((prev) => mergeProducts(prev, [updated]));
      } catch {
        // graceful fallback
      } finally {
        setIsTranslating(false);
      }
    }
  };

  const recordHistoryLocally = (barcode: string) => {
    setScannedHistory((prev) => {
      const next = [
        { barcode, scannedAt: Date.now() },
        ...prev.filter((item) => item.barcode !== barcode),
      ].slice(0, 50);
      void storage.saveHistory(next);
      return next;
    });
    setArcadeState((prev) => {
      const next = { ...prev, points: prev.points + 10 };
      void storage.saveArcadeState(next);
      return next;
    });
  };

  const handleBarcodeScanned = async (rawCode: string) => {
    const cleanCode = rawCode.trim();
    if (!cleanCode) return;
    setIsLoadingLookup(true);
    try {
      if (isApiOnline) {
        try {
          const remoteProduct = await apiClient.lookupBarcode(cleanCode, currentLanguage);
          setProducts((prev) => {
            const merged = mergeProducts(prev, [remoteProduct]);
            void storage.saveCachedProducts(merged);
            return merged;
          });
          recordHistoryLocally(remoteProduct.barcode);
          setSelectedProduct(remoteProduct);
          setIsDetailModalVisible(true);
          return;
        } catch (err) {
          const status = (err as { status?: number }).status;
          if (status === 404) {
            setMissingBarcode(cleanCode);
            if (Platform.OS === 'web') {
              setIsContributeVisible(true);
            } else {
              Alert.alert(
                'JAN Code Not Found',
                `Barcode ${cleanCode} was not in our catalog or global registries. Translate the packaging with Photo Label OCR or add this product!`,
                [
                  { text: 'Photo Label OCR', onPress: () => setIsLabelOcrVisible(true) },
                  { text: 'Add Product', onPress: () => setIsContributeVisible(true) },
                  { text: 'Cancel', style: 'cancel' },
                ]
              );
            }
            return;
          }
        }
      }

      const localMatch = products.find((p) => p.barcode === cleanCode);
      if (localMatch) {
        recordHistoryLocally(localMatch.barcode);
        setSelectedProduct(localMatch);
        setIsDetailModalVisible(true);
      } else {
        setMissingBarcode(cleanCode);
        if (Platform.OS === 'web') setIsContributeVisible(true);
        else {
          Alert.alert(
            'Not in Offline Catalog',
            `JAN ${cleanCode} isn't cached offline. Start the backend API for live lookup, use Photo Label OCR, or add it manually.`,
            [
              { text: 'Label OCR', onPress: () => setIsLabelOcrVisible(true) },
              { text: 'Add Product', onPress: () => setIsContributeVisible(true) },
              { text: 'OK', style: 'cancel' },
            ]
          );
        }
      }
    } finally {
      setIsLoadingLookup(false);
    }
  };

  const handleRedeemCoupon = async (couponId: string) => {
    if (isApiOnline) {
      try {
        const { coupon, pointsAwarded } = await apiClient.redeemCoupon(couponId);
        setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? coupon : c)));
        if (pointsAwarded > 0 && userProfile) {
          setUserProfile({ ...userProfile, paykePoints: userProfile.paykePoints + pointsAwarded });
        }
        return;
      } catch {
        // fallback below
      }
    }
    setCoupons((prev) =>
      prev.map((c) => (c.id === couponId ? { ...c, redemptionCount: c.redemptionCount + 1 } : c))
    );
  };

  const handleToggleShoppingList = (product: Product) => {
    setShoppingList((prev) => {
      const exists = prev.find((i) => i.barcode === product.barcode);
      const next = exists
        ? prev.filter((i) => i.barcode !== product.barcode)
        : [{ barcode: product.barcode, quantity: 1, purchased: false, addedAt: Date.now() }, ...prev];
      void storage.saveShoppingList(next);
      return next;
    });
  };

  const handleToggleShoppingPurchased = (barcode: string) => {
    setShoppingList((prev) => {
      const next = prev.map((i) => (i.barcode === barcode ? { ...i, purchased: !i.purchased } : i));
      void storage.saveShoppingList(next);
      return next;
    });
  };

  const handleUpdateShoppingQty = (barcode: string, delta: number) => {
    setShoppingList((prev) => {
      const next = prev
        .map((i) => (i.barcode === barcode ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0);
      void storage.saveShoppingList(next);
      return next;
    });
  };

  const handleMoveListToProxy = () => {
    const unbought = shoppingList.filter((i) => !i.purchased);
    if (unbought.length === 0) return;
    setProxyCart((prev) => {
      const map = new Map(prev.map((p) => [p.barcode, p]));
      for (const item of unbought) {
        const prod = products.find((p) => p.barcode === item.barcode);
        if (!prod) continue;
        const tr = prod.translations[currentLanguage] || prod.translations.en;
        const existing = map.get(item.barcode);
        map.set(item.barcode, {
          barcode: prod.barcode,
          title: tr?.title || prod.originalNameJa,
          priceJpy: prod.priceJpy || 500,
          quantity: (existing?.quantity || 0) + item.quantity,
          imageUrl: prod.imageUrl,
        });
      }
      const next = Array.from(map.values());
      void storage.saveProxyCart(next);
      return next;
    });
  };

  const handleToggleFavorite = (barcode: string) => {
    const isFav = favoriteBarcodes.includes(barcode);
    const next = isFav ? favoriteBarcodes.filter((c) => c !== barcode) : [barcode, ...favoriteBarcodes];
    setFavoriteBarcodes(next);
    void storage.saveFavorites(next);
    if (userProfile && isApiOnline) void apiClient.syncFavorite(barcode, !isFav).catch(() => {});
  };

  const handleClearHistory = () => {
    setScannedHistory([]);
    void storage.saveHistory([]);
    if (userProfile && isApiOnline) void apiClient.clearRemoteHistory().catch(() => {});
  };

  const handleToggleAllergen = (allergen: string) => {
    const next = allergenProfile.includes(allergen)
      ? allergenProfile.filter((a) => a !== allergen)
      : [...allergenProfile, allergen];
    setAllergenProfile(next);
    void storage.saveAllergens(next);
    if (userProfile && isApiOnline) {
      void apiClient.updateProfile({ allergenProfile: next }).then(setUserProfile).catch(() => {});
    }
  };

  const handleToggleDietary = (pref: string) => {
    const next = dietaryPreferences.includes(pref)
      ? dietaryPreferences.filter((p) => p !== pref)
      : [...dietaryPreferences, pref];
    setDietaryPreferences(next);
    void storage.saveDietary(next);
    if (userProfile && isApiOnline) {
      void apiClient.updateProfile({ dietaryPreferences: next }).then(setUserProfile).catch(() => {});
    }
  };

  const handleAddToProxyCart = (product: Product) => {
    const tr = product.translations[currentLanguage] || product.translations.en;
    setProxyCart((prev) => {
      const existing = prev.find((i) => i.barcode === product.barcode);
      const next = existing
        ? prev.map((i) => (i.barcode === product.barcode ? { ...i, quantity: i.quantity + 1 } : i))
        : [
            ...prev,
            {
              barcode: product.barcode,
              title: tr?.title || product.originalNameJa,
              priceJpy: product.priceJpy || 500,
              quantity: 1,
              imageUrl: product.imageUrl,
            },
          ];
      void storage.saveProxyCart(next);
      return next;
    });
    setIsDetailModalVisible(false);
    setMyPageSubTab('chat');
    setActiveTab('myPage');
  };

  const handleUpdateCartQuantity = (barcode: string, delta: number) => {
    setProxyCart((prev) => {
      const next = prev
        .map((i) => (i.barcode === barcode ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0);
      void storage.saveProxyCart(next);
      return next;
    });
  };

  const handlePlaceProxyOrder = async (destinationCountry: string, shippingAddress: string) => {
    let createdOrder: ProxyOrder;
    if (isApiOnline) {
      createdOrder = await apiClient.createProxyOrder({ items: proxyCart, destinationCountry, shippingAddress });
    } else {
      const subtotalJpy = proxyCart.reduce((s, i) => s + i.priceJpy * i.quantity, 0);
      const proxyFeeJpy = Math.max(500, Math.round(subtotalJpy * 0.08));
      const shippingJpy = 2400;
      createdOrder = {
        id: `ORD-LOCAL-${Date.now().toString().slice(-4)}`,
        userId: userProfile?.id ?? null,
        items: proxyCart,
        subtotalJpy,
        proxyFeeJpy,
        shippingJpy,
        totalJpy: subtotalJpy + proxyFeeJpy + shippingJpy,
        destinationCountry,
        shippingAddress,
        status: 'submitted',
        chatMessages: [
          {
            id: `m-${Date.now()}`,
            sender: 'concierge',
            text: 'Saved offline! Start the backend API to sync with AI Pharma Tokyo Concierge.',
            timestamp: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      };
    }
    setProxyOrders((prev) => {
      const next = [createdOrder, ...prev];
      void storage.saveLocalOrders(next);
      return next;
    });
    setProxyCart([]);
    void storage.saveProxyCart([]);
  };

  const handleSendProxyMessage = async (orderId: string, text: string) => {
    if (isApiOnline) {
      const updated = await apiClient.sendProxyMessage(orderId, text);
      setProxyOrders((prev) => {
        const next = prev.map((o) => (o.id === orderId ? updated : o));
        void storage.saveLocalOrders(next);
        return next;
      });
      return;
    }
    setProxyOrders((prev) => {
      const next = prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              chatMessages: [
                ...o.chatMessages,
                { id: `u-${Date.now()}`, sender: 'user' as const, text, timestamp: new Date().toISOString() },
              ],
            }
          : o
      );
      void storage.saveLocalOrders(next);
      return next;
    });
  };

  const handleSubmitReview = async (
    barcode: string,
    reviewInput: { author: string; country: string; countryFlag: string; rating: number; comment: string }
  ) => {
    if (isApiOnline) {
      const { product: updated } = await apiClient.submitReview(barcode, reviewInput);
      setSelectedProduct(updated);
      setProducts((prev) => mergeProducts(prev, [updated]));
      return;
    }
    setProducts((prev) =>
      prev.map((p) => {
        if (p.barcode !== barcode) return p;
        const newReview = { id: `rev-${Date.now()}`, barcode, ...reviewInput, date: new Date().toISOString().slice(0, 10) };
        const updatedReviews = [newReview, ...p.reviews];
        const avg = Number((updatedReviews.reduce((s, r) => s + r.rating, 0) / updatedReviews.length).toFixed(1));
        const updated = { ...p, reviews: updatedReviews, reviewCount: updatedReviews.length, rating: avg };
        setSelectedProduct(updated);
        return updated;
      })
    );
  };

  const handleContributeProduct = async (input: {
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
  }): Promise<Product> => {
    let saved: Product;
    if (isApiOnline) {
      saved = await apiClient.contributeProduct(input);
    } else {
      saved = {
        barcode: input.barcode,
        originalNameJa: input.originalNameJa,
        romajiName: input.title,
        brand: input.brand,
        manufacturerJa: input.brand,
        netContents: '',
        originCountry: 'Japan',
        category: input.category,
        priceJpy: input.priceJpy,
        rating: 5.0,
        reviewCount: 0,
        scanCount: 1,
        rank: 1,
        imageUrl: 'https://images.openbeautyfacts.org/images/products/498/724/116/7012/front_ja.6.400.jpg',
        ingredientsJa: input.ingredientsText,
        allergens: input.allergens,
        dietaryTags: ['Community Added'],
        applicableStoreIds: ['don-quijote', 'matsumoto-kiyoshi'],
        isOtcMedicine: input.category === 'medicine',
        source: 'community',
        translations: {
          [input.language]: {
            title: input.title,
            categoryName: input.category,
            description: input.description,
            keyFeatures: ['Community contributed'],
            ingredients: input.ingredientsText.split(/[,、\n]/).map((s) => s.trim()).filter(Boolean),
            instructions: 'Check label for directions.',
            warnings: input.allergens.length > 0 ? [`Contains ${input.allergens.join(', ')}`] : [],
          },
        },
        reviews: [],
      };
    }
    setProducts((prev) => {
      const merged = mergeProducts(prev, [saved]);
      void storage.saveCachedProducts(merged);
      return merged;
    });
    recordHistoryLocally(saved.barcode);
    setSelectedProduct(saved);
    setIsDetailModalVisible(true);
    return saved;
  };

  const handleLogin = async (emailVal: string, passwordVal: string) => {
    const { user, token } = await apiClient.login(emailVal, passwordVal);
    apiClient.setToken(token);
    setUserProfile(user);
    setAllergenProfile(user.allergenProfile);
    setDietaryPreferences(user.dietaryPreferences);
    void storage.saveAuth(token, user);
    await syncWithBackend();
  };

  const handleRegister = async (emailVal: string, passwordVal: string, displayNameVal: string) => {
    const { user, token } = await apiClient.register({
      email: emailVal,
      password: passwordVal,
      displayName: displayNameVal,
      country: 'United States',
      countryFlag: '🇺🇸',
      preferredLanguage: currentLanguage,
    });
    apiClient.setToken(token);
    setUserProfile(user);
    void storage.saveAuth(token, user);
    await syncWithBackend();
  };

  const handleLogout = () => {
    apiClient.setToken(null);
    setUserProfile(null);
    void storage.saveAuth(null, null);
  };

  const handleSaveApiUrl = async (newUrl: string) => {
    const clean = newUrl.trim().replace(/\/+$/, '');
    setApiUrl(clean);
    void storage.saveApiUrl(clean);
    await syncWithBackend(clean);
  };

  const openShoppingListCount = shoppingList.filter((i) => !i.purchased).length;

  return (
    <View style={[styles.outerFrame, themeMode === 'obsidian' && { backgroundColor: '#04060D' }]}>
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        <StatusBar style="light" />

        <Header
          currentLanguage={currentLanguage}
          onOpenLanguagePicker={() => setIsLanguagePickerVisible(true)}
          isApiOnline={isApiOnline}
          shoppingListCount={openShoppingListCount}
          onOpenShoppingList={() => {
            setMyPageSubTab('list');
            setActiveTab('myPage');
          }}
          themeMode={themeMode}
          onToggleThemeMode={handleToggleThemeMode}
          onOpenAiHealthChat={() => {
            setHealthChatFocusProduct(null);
            setIsHealthChatVisible(true);
          }}
        />

        {/* Active AI Pharma Screen */}
        <View style={styles.content}>
          {activeTab === 'home' && (
            <HomeView
              currentLanguage={currentLanguage}
              products={products}
              coupons={coupons}
              articles={articles}
              allergenProfile={allergenProfile}
              onSelectProduct={(p) => {
                setSelectedProduct(p);
                setIsDetailModalVisible(true);
              }}
              onSelectCoupon={(c) => setQuickCouponModal(c)}
              onOpenAllCoupons={() => setActiveTab('coupons')}
              onOpenCategoryRanking={(cat) => {
                setRankingCategory(cat);
                setRankingSymptom('all');
                setColumnSubTab('rankings');
                setActiveTab('column');
              }}
              onOpenMedicineSymptom={(symptom) => {
                setRankingCategory('medicine');
                setRankingSymptom(symptom);
                setColumnSubTab('rankings');
                setActiveTab('column');
              }}
              onOpenScanner={() => setActiveTab('scanner')}
              onOpenLabelOcr={() => setIsLabelOcrVisible(true)}
              onOpenManualEntry={() => setIsManualEntryVisible(true)}
              onOpenTaxFreeCalculator={() => setIsTaxCalcVisible(true)}
              onOpenColumnsTab={() => {
                setColumnSubTab('columns');
                setActiveTab('column');
              }}
              userLocation={userLocation}
              onRequestLocation={handleRequestLocation}
              onSelectJapanCity={handleSelectJapanCity}
              themeMode={themeMode}
              arcadePoints={arcadeState.points}
              onOpenAiHealthChat={() => {
                setHealthChatFocusProduct(null);
                setIsHealthChatVisible(true);
              }}
              onOpenHealthArcade={() => setIsArcadeVisible(true)}
            />
          )}

          {activeTab === 'coupons' && (
            <CouponsView
              currentLanguage={currentLanguage}
              coupons={coupons}
              onRedeemCoupon={handleRedeemCoupon}
              onOpenTaxFreeCalculator={() => setIsTaxCalcVisible(true)}
            />
          )}

          {activeTab === 'scanner' && (
            <ScannerView
              isActive={
                activeTab === 'scanner' &&
                !isDetailModalVisible &&
                !isSimulatorVisible &&
                !isManualEntryVisible &&
                !isLabelOcrVisible &&
                !isHealthChatVisible &&
                !isArcadeVisible
              }
              isLoadingLookup={isLoadingLookup}
              currentLanguage={currentLanguage}
              onScan={handleBarcodeScanned}
              onOpenSimulator={() => setIsSimulatorVisible(true)}
              onOpenManualEntry={() => setIsManualEntryVisible(true)}
              onOpenLabelOcr={() => setIsLabelOcrVisible(true)}
            />
          )}

          {activeTab === 'column' && (
            <ColumnRankingsView
              currentLanguage={currentLanguage}
              products={products}
              articles={articles}
              allergenProfile={allergenProfile}
              initialSubTab={columnSubTab}
              initialCategory={rankingCategory}
              initialSymptom={rankingSymptom}
              onSelectProduct={(p) => {
                setSelectedProduct(p);
                setIsDetailModalVisible(true);
              }}
              isApiOnline={isApiOnline}
            />
          )}

          {activeTab === 'myPage' && (
            <MyPageView
              key={`mp-${myPageSubTab}`}
              currentLanguage={currentLanguage}
              products={products}
              userProfile={userProfile}
              allergenProfile={allergenProfile}
              dietaryPreferences={dietaryPreferences}
              shoppingList={shoppingList}
              scannedHistory={scannedHistory}
              favoriteBarcodes={favoriteBarcodes}
              proxyCart={proxyCart}
              proxyOrders={proxyOrders}
              apiUrl={apiUrl}
              isApiOnline={isApiOnline}
              backendHealth={backendHealth}
              initialSubTab={myPageSubTab}
              onSelectProduct={(p) => {
                setSelectedProduct(p);
                setIsDetailModalVisible(true);
              }}
              onToggleShoppingPurchased={handleToggleShoppingPurchased}
              onUpdateShoppingQty={handleUpdateShoppingQty}
              onMoveListToProxy={handleMoveListToProxy}
              onClearHistory={handleClearHistory}
              onGoToScanner={() => setActiveTab('scanner')}
              onOpenCoupons={() => setActiveTab('coupons')}
              onToggleAllergen={handleToggleAllergen}
              onToggleDietary={handleToggleDietary}
              onUpdateCartQuantity={handleUpdateCartQuantity}
              onPlaceProxyOrder={handlePlaceProxyOrder}
              onSendProxyMessage={handleSendProxyMessage}
              onLogin={handleLogin}
              onRegister={handleRegister}
              onLogout={handleLogout}
              onSaveApiUrl={handleSaveApiUrl}
              themeMode={themeMode}
              onChangeThemeMode={handleChangeThemeMode}
              userGeminiKey={userGeminiKey}
              onSaveGeminiKey={handleSaveGeminiKey}
              arcadeState={arcadeState}
              onOpenHealthArcade={() => setIsArcadeVisible(true)}
              onOpenAiHealthChat={() => {
                setHealthChatFocusProduct(null);
                setIsHealthChatVisible(true);
              }}
              notifications={notifications}
              onMarkNotificationsRead={handleMarkNotificationsRead}
            />
          )}
        </View>

        {/* Unified 5-Tab Bottom Bar */}
        <View
          style={[
            styles.bottomNav,
            { backgroundColor: palette.card, borderTopColor: palette.border },
          ]}
        >
          <TouchableOpacity style={styles.navItem} onPress={() => setActiveTab('home')} activeOpacity={0.7}>
            <Ionicons
              name={activeTab === 'home' ? 'home' : 'home-outline'}
              size={21}
              color={activeTab === 'home' ? palette.primary : palette.textMuted}
            />
            <Text style={[styles.navLabel, { color: palette.textMuted }, activeTab === 'home' && { color: palette.primary, fontWeight: '800' }]}>
              {strings.tabs.home}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={() => setActiveTab('coupons')} activeOpacity={0.7}>
            <Ionicons
              name={activeTab === 'coupons' ? 'ticket' : 'ticket-outline'}
              size={21}
              color={activeTab === 'coupons' ? palette.coral : palette.textMuted}
            />
            <Text
              style={[
                styles.navLabel,
                { color: palette.textMuted },
                activeTab === 'coupons' && { color: palette.coral, fontWeight: '800' },
              ]}
            >
              {strings.tabs.coupons}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.scannerCenterButton} onPress={() => setActiveTab('scanner')} activeOpacity={0.85}>
            <View style={[styles.scannerIconCircle, { backgroundColor: palette.primaryDark, borderColor: palette.gold }]}>
              <Ionicons name="barcode" size={26} color={palette.gold} />
            </View>
            <Text style={[styles.scannerCenterLabel, { color: palette.primary }]}>{strings.tabs.scan}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={() => setActiveTab('column')} activeOpacity={0.7}>
            <Ionicons
              name={activeTab === 'column' ? 'newspaper' : 'newspaper-outline'}
              size={21}
              color={activeTab === 'column' ? palette.primary : palette.textMuted}
            />
            <Text style={[styles.navLabel, { color: palette.textMuted }, activeTab === 'column' && { color: palette.primary, fontWeight: '800' }]}>
              {strings.tabs.column}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.navItem} onPress={() => setActiveTab('myPage')} activeOpacity={0.7}>
            <Ionicons
              name={activeTab === 'myPage' ? 'person-circle' : 'person-circle-outline'}
              size={22}
              color={activeTab === 'myPage' ? palette.primary : palette.textMuted}
            />
            <Text style={[styles.navLabel, { color: palette.textMuted }, activeTab === 'myPage' && { color: palette.primary, fontWeight: '800' }]}>
              {strings.tabs.myPage}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Modals */}
        <ProductDetailModal
          product={selectedProduct}
          visible={isDetailModalVisible}
          onClose={() => setIsDetailModalVisible(false)}
          currentLanguage={currentLanguage}
          onChangeLanguage={handleLanguageChange}
          isTranslating={isTranslating}
          isFavorite={selectedProduct ? favoriteBarcodes.includes(selectedProduct.barcode) : false}
          onToggleFavorite={handleToggleFavorite}
          isInShoppingList={selectedProduct ? shoppingList.some((i) => i.barcode === selectedProduct.barcode) : false}
          onToggleShoppingList={handleToggleShoppingList}
          allergenProfile={allergenProfile}
          userProfile={userProfile}
          coupons={coupons}
          onOpenStoreCoupon={(c) => setQuickCouponModal(c)}
          onAddToProxyCart={handleAddToProxyCart}
          onSubmitReview={handleSubmitReview}
          homeCountry={homeCountry}
          onChangeHomeCountry={setHomeCountry}
          userLocation={userLocation}
          onRequestLocation={handleRequestLocation}
          onSelectJapanCity={handleSelectJapanCity}
          onOpenFullHealthChat={(p) => {
            setIsDetailModalVisible(false);
            setHealthChatFocusProduct(p);
            setIsHealthChatVisible(true);
          }}
        />

        <AiHealthConsultantModal
          visible={isHealthChatVisible}
          onClose={() => setIsHealthChatVisible(false)}
          currentLanguage={currentLanguage}
          themeMode={themeMode}
          products={products}
          messages={healthChat}
          onUpdateMessages={handleUpdateHealthChat}
          onSelectProduct={(p) => {
            setSelectedProduct(p);
            setIsDetailModalVisible(true);
          }}
          focusProduct={healthChatFocusProduct}
          allergenProfile={allergenProfile}
          homeCountry={homeCountry}
          isApiOnline={isApiOnline}
        />

        <HealthArcadeModal
          visible={isArcadeVisible}
          onClose={() => setIsArcadeVisible(false)}
          themeMode={themeMode}
          arcadeState={arcadeState}
          onUpdateArcade={handleUpdateArcade}
          onScanVoucherCode={(code) => void handleBarcodeScanned(code)}
        />

        <CouponLiveModal
          coupon={quickCouponModal}
          visible={Boolean(quickCouponModal)}
          currentLanguage={currentLanguage}
          onClose={() => setQuickCouponModal(null)}
          onRedeemCoupon={handleRedeemCoupon}
        />

        <LanguagePickerModal
          visible={isLanguagePickerVisible}
          onClose={() => setIsLanguagePickerVisible(false)}
          selectedLanguage={currentLanguage}
          onSelectLanguage={handleLanguageChange}
        />

        <BarcodeSimulatorSheet
          visible={isSimulatorVisible}
          onClose={() => setIsSimulatorVisible(false)}
          onSelectBarcode={handleBarcodeScanned}
          currentLanguage={currentLanguage}
          products={products}
        />

        <ManualBarcodeModal
          visible={isManualEntryVisible}
          onClose={() => setIsManualEntryVisible(false)}
          onSubmitBarcode={handleBarcodeScanned}
        />

        <LabelOcrModal
          visible={isLabelOcrVisible}
          onClose={() => setIsLabelOcrVisible(false)}
          currentLanguage={currentLanguage}
          allergenProfile={allergenProfile}
        />

        <ContributeProductModal
          visible={isContributeVisible}
          initialBarcode={missingBarcode}
          currentLanguage={currentLanguage}
          onClose={() => setIsContributeVisible(false)}
          onSubmitProduct={handleContributeProduct}
        />

        <TaxFreeCalculatorModal
          visible={isTaxCalcVisible}
          onClose={() => setIsTaxCalcVisible(false)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerFrame: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#090F26' : '#FFFFFF',
    alignItems: 'center',
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : undefined,
    backgroundColor: THEME.colors.background,
    overflow: 'hidden',
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
    borderColor: 'rgba(212,175,55,0.25)',
  },
  content: { flex: 1 },
  bottomNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    height: Platform.OS === 'web' ? 68 : 78,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1.5,
    borderTopColor: THEME.colors.border,
    paddingBottom: Platform.OS === 'web' ? 6 : 16,
    paddingHorizontal: 6,
  },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  navLabel: { fontSize: 10, fontWeight: '600', color: THEME.colors.textMuted, marginTop: 3 },
  navLabelActive: { color: THEME.colors.primaryDark, fontWeight: '800' },
  scannerCenterButton: { alignItems: 'center', justifyContent: 'center', top: -11, width: 68 },
  scannerIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: THEME.colors.primaryDark,
    borderWidth: 2.5,
    borderColor: THEME.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.royalDeep,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 8,
  },
  scannerCenterLabel: { fontSize: 10, fontWeight: '900', color: THEME.colors.primaryDark, marginTop: 2 },
});
