import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  THEME,
  JAPAN_ALLERGEN_MATRIX,
  DIETARY_PREFERENCES,
} from '../styles/theme';
import {
  AppNotification,
  AppThemeMode,
  ArcadeState,
  BackendHealth,
  Product,
  ProxyCartItem,
  ProxyOrder,
  ScannedHistoryItem,
  ShoppingListItem,
  SupportedLanguage,
  UserProfile,
} from '../types/product';
import { resolveProductImageUrl } from '../services/api';

interface MyPageViewProps {
  currentLanguage: SupportedLanguage;
  products: Product[];
  userProfile: UserProfile | null;
  allergenProfile: string[];
  dietaryPreferences: string[];
  shoppingList: ShoppingListItem[];
  scannedHistory: ScannedHistoryItem[];
  favoriteBarcodes: string[];
  proxyCart: ProxyCartItem[];
  proxyOrders: ProxyOrder[];
  apiUrl: string;
  isApiOnline: boolean;
  backendHealth: BackendHealth | null;
  initialSubTab?: 'list' | 'history' | 'allergens' | 'chat';
  onSelectProduct: (product: Product) => void;
  onToggleShoppingPurchased: (barcode: string) => void;
  onUpdateShoppingQty: (barcode: string, delta: number) => void;
  onMoveListToProxy: () => void;
  onClearHistory: () => void;
  onGoToScanner: () => void;
  onOpenCoupons: () => void;
  onToggleAllergen: (allergen: string) => void;
  onToggleDietary: (pref: string) => void;
  onUpdateCartQuantity: (barcode: string, delta: number) => void;
  onPlaceProxyOrder: (destinationCountry: string, shippingAddress: string) => Promise<void>;
  onSendProxyMessage: (orderId: string, text: string) => Promise<void>;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (email: string, password: string, displayName: string) => Promise<void>;
  onLogout: () => void;
  onSaveApiUrl: (url: string) => Promise<void>;
  themeMode: AppThemeMode;
  onChangeThemeMode: (mode: AppThemeMode) => void;
  userGeminiKey: string;
  onSaveGeminiKey: (key: string) => void;
  arcadeState: ArcadeState;
  onOpenHealthArcade: () => void;
  onOpenAiHealthChat: () => void;
  notifications: AppNotification[];
  onMarkNotificationsRead: () => void;
}

export const MyPageView: React.FC<MyPageViewProps> = ({
  currentLanguage,
  products,
  userProfile,
  allergenProfile,
  dietaryPreferences,
  shoppingList,
  scannedHistory,
  favoriteBarcodes,
  proxyCart,
  proxyOrders,
  apiUrl,
  isApiOnline,
  backendHealth,
  initialSubTab = 'list',
  onSelectProduct,
  onToggleShoppingPurchased,
  onUpdateShoppingQty,
  onMoveListToProxy,
  onClearHistory,
  onGoToScanner,
  onOpenCoupons,
  onToggleAllergen,
  onToggleDietary,
  onUpdateCartQuantity,
  onPlaceProxyOrder,
  onSendProxyMessage,
  onLogin,
  onRegister,
  onLogout,
  onSaveApiUrl,
  themeMode,
  onChangeThemeMode,
  userGeminiKey,
  onSaveGeminiKey,
  arcadeState,
  onOpenHealthArcade,
  onOpenAiHealthChat,
  notifications,
  onMarkNotificationsRead,
}) => {
  const [subTab, setSubTab] = useState<'list' | 'history' | 'allergens' | 'chat'>(initialSubTab);
  const [geminiInput, setGeminiInput] = useState(userGeminiKey);
  const [geminiSavedToast, setGeminiSavedToast] = useState(false);

  // Proxy checkout state
  const [destinationCountry, setDestinationCountry] = useState(userProfile?.country || 'United States');
  const [shippingAddress, setShippingAddress] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [chatInputs, setChatInputs] = useState<Record<string, string>>({});
  const [sendingChatId, setSendingChatId] = useState<string | null>(null);

  // Auth & Server state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('demo@aipharma.app');
  const [password, setPassword] = useState('aipharma2026');
  const [displayName, setDisplayName] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [serverInput, setServerInput] = useState(apiUrl);
  const [testingServer, setTestingServer] = useState(false);

  const findProduct = (barcode: string) => products.find((p) => p.barcode === barcode);

  // Shopping List calculations (Tax-Free ¥5,000 + Donki ¥10,000 progress!)
  const resolvedList = shoppingList
    .map((item) => {
      const prod = findProduct(item.barcode);
      return prod ? { ...item, product: prod } : null;
    })
    .filter(Boolean) as Array<ShoppingListItem & { product: Product }>;

  const shoppingTotalJpy = resolvedList.reduce((sum, i) => sum + i.product.priceJpy * i.quantity, 0);
  const taxFreeTarget = 5000;
  const taxFreeProgress = Math.min(1, shoppingTotalJpy / taxFreeTarget);
  const remainingForTaxFree = Math.max(0, taxFreeTarget - shoppingTotalJpy);

  // Proxy Cart calculations
  const proxySubtotal = proxyCart.reduce((s, i) => s + i.priceJpy * i.quantity, 0);
  const proxyFee = proxySubtotal > 0 ? Math.max(500, Math.round(proxySubtotal * 0.08)) : 0;
  const proxyShip = proxySubtotal > 0 ? (destinationCountry.toLowerCase().includes('japan') ? 650 : 2400) : 0;
  const proxyTotal = proxySubtotal + proxyFee + proxyShip;

  const handleCheckout = async () => {
    if (proxyCart.length === 0) return;
    if (!shippingAddress.trim()) {
      Alert.alert('Address Required', 'Enter your delivery city/address for AI Pharma Tokyo Concierge shipping.');
      return;
    }
    setPlacingOrder(true);
    try {
      await onPlaceProxyOrder(destinationCountry.trim() || 'United States', shippingAddress.trim());
      setShippingAddress('');
    } catch (err) {
      Alert.alert('Order Error', err instanceof Error ? err.message : 'Could not place order.');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleSendChat = async (orderId: string) => {
    const txt = (chatInputs[orderId] || '').trim();
    if (!txt) return;
    setSendingChatId(orderId);
    try {
      await onSendProxyMessage(orderId, txt);
      setChatInputs((prev) => ({ ...prev, [orderId]: '' }));
    } finally {
      setSendingChatId(null);
    }
  };

  const handleAuth = async () => {
    setAuthBusy(true);
    try {
      if (authMode === 'login') await onLogin(email, password);
      else await onRegister(email, password, displayName || email.split('@')[0]);
    } catch (err) {
      Alert.alert('Auth Error', err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Payke Member / Points Header Card */}
      <View style={styles.memberBar}>
        <View style={styles.memberLeft}>
          <View style={styles.memberAvatar}>
            <Text style={{ fontSize: 20 }}>{userProfile?.countryFlag || '✈️'}</Text>
          </View>
          <View>
            <Text style={styles.memberName}>{userProfile?.displayName || 'Guest Traveler'}</Text>
            <Text style={styles.memberCode}>
              Invite Code: {userProfile?.referralCode || 'AIPHARMA-JP'}
            </Text>
          </View>
        </View>
        <View style={styles.pointsPill}>
          <Ionicons name="star" size={14} color={THEME.colors.royalDeep} style={{ marginRight: 4 }} />
          <Text style={styles.pointsText}>{userProfile?.paykePoints ?? 100} pts</Text>
        </View>
      </View>

      {/* 4 Sub-tabs */}
      <View style={styles.subTabs}>
        {(
          [
            { id: 'list', label: `List (${resolvedList.length})`, icon: 'checkbox-outline' },
            { id: 'history', label: `History`, icon: 'time-outline' },
            { id: 'allergens', label: `Allergy (${allergenProfile.length})`, icon: 'shield-checkmark-outline' },
            { id: 'chat', label: 'Chat & Setup', icon: 'chatbubbles-outline' },
          ] as const
        ).map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[styles.subTabBtn, subTab === t.id && styles.subTabActive]}
            onPress={() => setSubTab(t.id)}
          >
            <Ionicons
              name={t.icon}
              size={14}
              color={subTab === t.id ? THEME.colors.primaryDark : THEME.colors.textMuted}
            />
            <Text style={[styles.subTabText, subTab === t.id && styles.subTabTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* SUB-TAB 1: PAYKE SHOPPING LIST + TAX-FREE TRACKER */}
        {subTab === 'list' && (
          <View>
            <View style={styles.taxTrackerCard}>
              <View style={styles.taxTrackerTop}>
                <Text style={styles.taxTrackerTitle}>Japan Tax-Free Tracker (¥5,000+)</Text>
                <Text style={styles.taxTrackerTotal}>¥{shoppingTotalJpy.toLocaleString()}</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${Math.round(taxFreeProgress * 100)}%` }]} />
              </View>
              <View style={styles.taxTrackerBottom}>
                <Text style={styles.taxTrackerHint}>
                  {remainingForTaxFree > 0
                    ? `Add ¥${remainingForTaxFree.toLocaleString()} more to unlock 10% Tax-Free!`
                    : shoppingTotalJpy >= 10000
                      ? '🎉 Eligible for 10% Tax-Free + Extra 5% Donki/Drugstore Coupon!'
                      : '✅ Tax-Free 10% unlocked! Reach ¥10,000 for +5% extra coupon!'}
                </Text>
                <TouchableOpacity onPress={onOpenCoupons}>
                  <Text style={styles.openCouponLink}>Coupons →</Text>
                </TouchableOpacity>
              </View>
            </View>

            {resolvedList.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="checkbox-outline" size={38} color={THEME.colors.textSubtle} />
                <Text style={styles.emptyTitle}>Your Japan Shopping List is Empty</Text>
                <Text style={styles.emptySub}>
                  Tap "Want to Buy" on any scanned product or ranking to plan your Donki / drugstore haul.
                </Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={onGoToScanner}>
                  <Text style={styles.primaryBtnText}>Scan First Product</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {resolvedList.map((item) => {
                  const tr = item.product.translations[currentLanguage] || item.product.translations.en;
                  return (
                    <View
                      key={item.barcode}
                      style={[styles.listItemCard, item.purchased && styles.listItemDone]}
                    >
                      <TouchableOpacity
                        style={styles.checkboxHit}
                        onPress={() => onToggleShoppingPurchased(item.barcode)}
                      >
                        <Ionicons
                          name={item.purchased ? 'checkbox' : 'square-outline'}
                          size={24}
                          color={item.purchased ? THEME.colors.greenDark : THEME.colors.primary}
                        />
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.listItemMain}
                        onPress={() => onSelectProduct(item.product)}
                      >
                        <Image
                          source={{ uri: resolveProductImageUrl(item.product.imageUrl) }}
                          style={styles.listThumb}
                          resizeMode="contain"
                        />
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[styles.listTitle, item.purchased && styles.strikeText]}
                            numberOfLines={2}
                          >
                            {tr?.title || item.product.originalNameJa}
                          </Text>
                          <Text style={styles.listMeta}>
                            ¥{item.product.priceJpy} × {item.quantity} = ¥
                            {(item.product.priceJpy * item.quantity).toLocaleString()}
                          </Text>
                        </View>
                      </TouchableOpacity>

                      <View style={styles.qtyControl}>
                        <TouchableOpacity
                          style={styles.qtyBtn}
                          onPress={() => onUpdateShoppingQty(item.barcode, -1)}
                        >
                          <Ionicons name="remove" size={14} color={THEME.colors.textMain} />
                        </TouchableOpacity>
                        <Text style={styles.qtyVal}>{item.quantity}</Text>
                        <TouchableOpacity
                          style={styles.qtyBtn}
                          onPress={() => onUpdateShoppingQty(item.barcode, 1)}
                        >
                          <Ionicons name="add" size={14} color={THEME.colors.textMain} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}

                <TouchableOpacity
                  style={styles.moveToProxyBtn}
                  onPress={() => {
                    onMoveListToProxy();
                    setSubTab('chat');
                  }}
                >
                  <Ionicons name="airplane-outline" size={17} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.moveToProxyText}>
                    Already Left Japan? Order List via AI Pharma Proxy
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {/* SUB-TAB 2: SCAN HISTORY & FAVORITES */}
        {subTab === 'history' && (
          <View>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionHeading}>Recent Scans ({scannedHistory.length})</Text>
              {scannedHistory.length > 0 && (
                <TouchableOpacity onPress={onClearHistory}>
                  <Text style={styles.clearLink}>Clear</Text>
                </TouchableOpacity>
              )}
            </View>
            {scannedHistory.length === 0 ? (
              <Text style={styles.mutedHint}>No scan history yet.</Text>
            ) : (
              scannedHistory.map((h, idx) => {
                const prod = findProduct(h.barcode);
                if (!prod) return null;
                const tr = prod.translations[currentLanguage] || prod.translations.en;
                return (
                  <TouchableOpacity
                    key={`${h.barcode}-${idx}`}
                    style={styles.compactRowCard}
                    onPress={() => onSelectProduct(prod)}
                  >
                    <Image
                      source={{ uri: resolveProductImageUrl(prod.imageUrl) }}
                      style={styles.listThumb}
                      resizeMode="contain"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.listTitle} numberOfLines={1}>
                        {tr?.title || prod.originalNameJa}
                      </Text>
                      <Text style={styles.listMeta}>
                        JAN {prod.barcode} · ¥{prod.priceJpy}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={THEME.colors.textSubtle} />
                  </TouchableOpacity>
                );
              })
            )}

            <Text style={[styles.sectionHeading, { marginTop: 16 }]}>
              Liked Favorites ({favoriteBarcodes.length})
            </Text>
            {favoriteBarcodes.map((code) => {
              const prod = findProduct(code);
              if (!prod) return null;
              const tr = prod.translations[currentLanguage] || prod.translations.en;
              return (
                <TouchableOpacity
                  key={code}
                  style={styles.compactRowCard}
                  onPress={() => onSelectProduct(prod)}
                >
                  <Image source={{ uri: prod.imageUrl }} style={styles.listThumb} resizeMode="contain" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.listTitle} numberOfLines={1}>
                      {tr?.title || prod.originalNameJa}
                    </Text>
                    <Text style={styles.listMeta}>
                      {prod.brand} · ¥{prod.priceJpy}
                    </Text>
                  </View>
                  <Ionicons name="heart" size={16} color={THEME.colors.danger} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* SUB-TAB 3: JAPAN VISUAL ALLERGEN SHIELD */}
        {subTab === 'allergens' && (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>My Japan Allergen & Dietary Shield</Text>
              <Text style={styles.cardSub}>
                Select allergens or ingredients you avoid (including Pork, Shellfish, Milk, Wheat, Nuts). AI Pharma highlights matches in red on every scanned medicine, food, and OCR label.
              </Text>
              <View style={styles.allergenGrid}>
                {JAPAN_ALLERGEN_MATRIX.map((item) => {
                  const active = allergenProfile.includes(item.key);
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[styles.allergenTile, active && styles.allergenTileActive]}
                      onPress={() => onToggleAllergen(item.key)}
                    >
                      <Text style={styles.allergenEmoji}>{item.emoji}</Text>
                      <Text style={[styles.allergenLabel, active && { color: '#FFFFFF' }]}>
                        {item.label}
                      </Text>
                      <Text style={[styles.allergenJa, active && { color: '#FEE2E2' }]}>
                        {item.ja}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Dietary & Skincare Preferences</Text>
              <View style={styles.chipsWrap}>
                {DIETARY_PREFERENCES.map((pref) => {
                  const active = dietaryPreferences.includes(pref);
                  return (
                    <TouchableOpacity
                      key={pref}
                      style={[styles.dietChip, active && styles.dietChipActive]}
                      onPress={() => onToggleDietary(pref)}
                    >
                      <Text style={[styles.dietChipText, active && { color: '#FFFFFF' }]}>{pref}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {/* SUB-TAB 4: PAYKE CHAT PROXY + ACCOUNT + API SERVER */}
        {subTab === 'chat' && (
          <View>
            {/* AI Pharma Proxy Cart */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>AI Pharma Concierge — Proxy Shopping from Tokyo</Text>
              <Text style={styles.cardSub}>
                Order genuine Japanese OTC wellness items, snacks & souvenirs shipped internationally with live chat support.
              </Text>

              {proxyCart.length === 0 ? (
                <Text style={styles.mutedHint}>
                  Proxy cart is empty. Tap "AI Pharma Buy" on any product or move items from your Shopping List.
                </Text>
              ) : (
                <>
                  {proxyCart.map((item) => (
                    <View key={item.barcode} style={styles.cartRow}>
                      <Image
                        source={{ uri: resolveProductImageUrl(item.imageUrl) }}
                        style={styles.listThumb}
                        resizeMode="contain"
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.listTitle} numberOfLines={1}>{item.title}</Text>
                        <Text style={styles.listMeta}>¥{item.priceJpy} each</Text>
                      </View>
                      <View style={styles.qtyControl}>
                        <TouchableOpacity style={styles.qtyBtn} onPress={() => onUpdateCartQuantity(item.barcode, -1)}>
                          <Ionicons name="remove" size={14} color={THEME.colors.textMain} />
                        </TouchableOpacity>
                        <Text style={styles.qtyVal}>{item.quantity}</Text>
                        <TouchableOpacity style={styles.qtyBtn} onPress={() => onUpdateCartQuantity(item.barcode, 1)}>
                          <Ionicons name="add" size={14} color={THEME.colors.textMain} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}

                  <View style={styles.summaryBox}>
                    <View style={styles.summaryLine}>
                      <Text style={styles.summaryLabel}>Items Subtotal</Text>
                      <Text style={styles.summaryVal}>¥{proxySubtotal.toLocaleString()}</Text>
                    </View>
                    <View style={styles.summaryLine}>
                      <Text style={styles.summaryLabel}>AI Pharma Shopper Fee (8%, min ¥500)</Text>
                      <Text style={styles.summaryVal}>¥{proxyFee.toLocaleString()}</Text>
                    </View>
                    <View style={styles.summaryLine}>
                      <Text style={styles.summaryLabel}>Est. International DHL / EMS</Text>
                      <Text style={styles.summaryVal}>¥{proxyShip.toLocaleString()}</Text>
                    </View>
                    <View style={[styles.summaryLine, styles.summaryTotalRow]}>
                      <Text style={styles.summaryTotalLabel}>Total Estimate</Text>
                      <Text style={styles.summaryTotalVal}>
                        ¥{proxyTotal.toLocaleString()} (~${(proxyTotal * 0.0067).toFixed(2)})
                      </Text>
                    </View>
                  </View>

                  <TextInput
                    style={styles.input}
                    value={destinationCountry}
                    onChangeText={setDestinationCountry}
                    placeholder="Destination Country"
                  />
                  <TextInput
                    style={styles.input}
                    value={shippingAddress}
                    onChangeText={setShippingAddress}
                    placeholder="Full Delivery Address"
                  />
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleCheckout} disabled={placingOrder}>
                    {placingOrder ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.primaryBtnText}>Submit AI Pharma Order</Text>
                    )}
                  </TouchableOpacity>
                </>
              )}
            </View>

            {/* Active Proxy Chat Threads */}
            {proxyOrders.map((order) => (
              <View key={order.id} style={styles.card}>
                <View style={styles.orderHeader}>
                  <View>
                    <Text style={styles.orderId}>{order.id}</Text>
                    <Text style={styles.listMeta}>
                      ¥{order.totalJpy.toLocaleString()} · {order.destinationCountry}
                    </Text>
                  </View>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusPillText}>{order.status.toUpperCase()}</Text>
                  </View>
                </View>

                {order.chatMessages.map((msg) => (
                  <View
                    key={msg.id}
                    style={[styles.chatBubble, msg.sender === 'user' ? styles.chatUser : styles.chatConcierge]}
                  >
                    <Text style={[styles.chatText, msg.sender === 'user' && { color: '#FFFFFF' }]}>
                      {msg.text}
                    </Text>
                  </View>
                ))}

                <View style={styles.chatInputRow}>
                  <TextInput
                    style={styles.chatInput}
                    value={chatInputs[order.id] || ''}
                    onChangeText={(txt) => setChatInputs((p) => ({ ...p, [order.id]: txt }))}
                    placeholder="Message Tokyo shopper..."
                  />
                  <TouchableOpacity
                    style={styles.sendBtn}
                    onPress={() => handleSendChat(order.id)}
                    disabled={sendingChatId === order.id}
                  >
                    <Ionicons name="send" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {/* Traveler Account */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>AI Pharma Account</Text>
              {userProfile ? (
                <View>
                  <Text style={styles.listMeta}>
                    Signed in as {userProfile.displayName} ({userProfile.email})
                  </Text>
                  <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
                    <Text style={styles.logoutBtnText}>Sign Out</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View>
                  <View style={styles.authSwitch}>
                    <TouchableOpacity
                      style={[styles.authTab, authMode === 'login' && styles.authTabActive]}
                      onPress={() => setAuthMode('login')}
                    >
                      <Text style={[styles.authTabText, authMode === 'login' && { color: '#FFFFFF' }]}>Sign In</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.authTab, authMode === 'register' && styles.authTabActive]}
                      onPress={() => setAuthMode('register')}
                    >
                      <Text style={[styles.authTabText, authMode === 'register' && { color: '#FFFFFF' }]}>Register</Text>
                    </TouchableOpacity>
                  </View>
                  {authMode === 'register' && (
                    <TextInput style={styles.input} value={displayName} onChangeText={setDisplayName} placeholder="Display Name" />
                  )}
                  <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" />
                  <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry />
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleAuth} disabled={authBusy}>
                    {authBusy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryBtnText}>{authMode === 'login' ? 'Sign In (Demo Ready)' : 'Create Account'}</Text>}
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Backend Server & Live Japan JAN Registry Status */}
            <View style={styles.card}>
              <View style={styles.orderHeader}>
                <Text style={styles.cardTitle}>Backend API & JAN Registries</Text>
                <View style={[styles.connBadge, { backgroundColor: isApiOnline ? '#DCFCE7' : '#FEF3C7' }]}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: isApiOnline ? '#166534' : '#92400E' }}>
                    {isApiOnline ? '● ONLINE' : '● OFFLINE'}
                  </Text>
                </View>
              </View>

              {backendHealth && (
                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statNum}>{backendHealth.database.totalProducts}</Text>
                    <Text style={styles.statLbl}>JANs</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statNum}>{backendHealth.database.totalCoupons ?? 6}</Text>
                    <Text style={styles.statLbl}>Coupons</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statNum}>{backendHealth.geminiEnabled ? 'ON' : 'LOCAL'}</Text>
                    <Text style={styles.statLbl}>Gemini AI</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statNum}>{backendHealth.yahooJanEnabled || backendHealth.rakutenJanEnabled ? 'JP+OFF' : 'OFF/OBF'}</Text>
                    <Text style={styles.statLbl}>JAN APIs</Text>
                  </View>
                </View>
              )}

              <TextInput style={styles.input} value={serverInput} onChangeText={setServerInput} autoCapitalize="none" />
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={async () => {
                  setTestingServer(true);
                  await onSaveApiUrl(serverInput);
                  setTestingServer(false);
                }}
                disabled={testingServer}
              >
                <Text style={styles.secondaryBtnText}>
                  {testingServer ? 'Connecting...' : 'Save & Test API Connection'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Theme Switcher + Gemini AI Key + Health Arcade + Notifications (Merged from PharmaGlobe) */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>🎨 Appearance Theme & Rewards</Text>
              <Text style={styles.listMeta}>
                Switch between AI Pharma Royal Luxury and PharmaGlobe Obsidian Black Clover Dark Mode.
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, marginBottom: 12 }}>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 10,
                    alignItems: 'center',
                    backgroundColor: themeMode === 'royal' ? THEME.colors.primaryDark : THEME.colors.background,
                    borderWidth: 1.5,
                    borderColor: themeMode === 'royal' ? THEME.colors.gold : THEME.colors.border,
                  }}
                  onPress={() => onChangeThemeMode('royal')}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: themeMode === 'royal' ? '#FFFFFF' : THEME.colors.textMain }}>
                    👑 Royal Navy & Gold
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 10,
                    alignItems: 'center',
                    backgroundColor: themeMode === 'obsidian' ? '#0B0E17' : THEME.colors.background,
                    borderWidth: 1.5,
                    borderColor: themeMode === 'obsidian' ? THEME.colors.gold : THEME.colors.border,
                  }}
                  onPress={() => onChangeThemeMode('obsidian')}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: themeMode === 'obsidian' ? THEME.colors.gold : THEME.colors.textMain }}>
                    🌙 Obsidian Dark
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={onOpenHealthArcade}>
                  <Text style={styles.primaryBtnText}>🎮 Arcade ({arcadeState.points} P)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondaryBtn, { flex: 1, marginTop: 0 }]}
                  onPress={onOpenAiHealthChat}
                >
                  <Text style={styles.secondaryBtnText}>🩺 AI Health Chat</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>🔑 Gemini 2.5 Flash API Key (Optional)</Text>
              <Text style={styles.listMeta}>
                Stored privately on your device to unlock live Gemini AI Pharmacist answers & 12-language AI translations. Works offline with Clinical Rules without a key.
              </Text>
              <TextInput
                style={[styles.input, { marginTop: 8 }]}
                value={geminiInput}
                onChangeText={setGeminiInput}
                placeholder="Paste Gemini API Key (optional)"
                secureTextEntry
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => {
                  onSaveGeminiKey(geminiInput);
                  setGeminiSavedToast(true);
                  setTimeout(() => setGeminiSavedToast(false), 2500);
                }}
              >
                <Text style={styles.secondaryBtnText}>
                  {geminiSavedToast ? '✓ Gemini Key Saved Locally' : 'Save Gemini Key'}
                </Text>
              </TouchableOpacity>
            </View>

            {notifications.length > 0 && (
              <View style={styles.card}>
                <View style={styles.orderHeader}>
                  <Text style={styles.cardTitle}>🔔 Notifications ({notifications.length})</Text>
                  <TouchableOpacity onPress={onMarkNotificationsRead}>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: THEME.colors.primary }}>
                      Mark all read
                    </Text>
                  </TouchableOpacity>
                </View>
                {notifications.slice(0, 4).map((n) => (
                  <View
                    key={n.id}
                    style={{
                      paddingVertical: 8,
                      borderBottomWidth: 1,
                      borderBottomColor: THEME.colors.borderLight,
                    }}
                  >
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: THEME.colors.textMain }}>
                      {!n.read ? '● ' : ''}{n.title}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: THEME.colors.textMuted, marginTop: 2 }}>
                      {n.body}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        <View style={{ height: 76 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.background },
  memberBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: THEME.colors.primaryDark,
    borderBottomWidth: 2,
    borderBottomColor: THEME.colors.gold,
    paddingHorizontal: THEME.spacing.lg,
    paddingVertical: 14,
  },
  memberLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  memberAvatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(212,175,55,0.22)', borderWidth: 1.5, borderColor: THEME.colors.gold, alignItems: 'center', justifyContent: 'center' },
  memberName: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  memberCode: { color: THEME.colors.goldLight, fontSize: 11, fontWeight: '700' },
  pointsPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: THEME.colors.gold, paddingHorizontal: 12, paddingVertical: 6, borderRadius: THEME.borderRadius.round },
  pointsText: { fontSize: 13, fontWeight: '900', color: THEME.colors.royalDeep },
  subTabs: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  subTabBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  subTabActive: { borderBottomColor: THEME.colors.primary },
  subTabText: { fontSize: 11, fontWeight: '600', color: THEME.colors.textMuted },
  subTabTextActive: { color: THEME.colors.primaryDark, fontWeight: '800' },
  scrollContent: { padding: THEME.spacing.lg },
  taxTrackerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.lg,
    padding: 14,
    marginBottom: THEME.spacing.md,
    borderWidth: 1.5,
    borderColor: THEME.colors.gold,
    ...THEME.shadows.card,
  },
  taxTrackerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  taxTrackerTitle: { fontSize: 13, fontWeight: '800', color: THEME.colors.textMain },
  taxTrackerTotal: { fontSize: 17, fontWeight: '900', color: THEME.colors.primaryDark },
  progressTrack: { height: 8, backgroundColor: '#E2E8F0', borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  progressFill: { height: '100%', backgroundColor: THEME.colors.greenDark, borderRadius: 4 },
  taxTrackerBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  taxTrackerHint: { flex: 1, fontSize: 11, fontWeight: '600', color: THEME.colors.textMuted },
  openCouponLink: { fontSize: 11, fontWeight: '800', color: THEME.colors.coral },
  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: THEME.borderRadius.lg, padding: 24, alignItems: 'center', ...THEME.shadows.card },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: THEME.colors.textMain, marginTop: 10 },
  emptySub: { fontSize: 12, color: THEME.colors.textMuted, textAlign: 'center', lineHeight: 18, marginVertical: 10 },
  listItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.lg,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: THEME.colors.borderLight,
    ...THEME.shadows.card,
  },
  listItemDone: { opacity: 0.65, backgroundColor: '#F8FAFC' },
  checkboxHit: { paddingRight: 8 },
  listItemMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, marginRight: 6 },
  listThumb: { width: 46, height: 46, borderRadius: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEF2F6' },
  listTitle: { fontSize: 12, fontWeight: '700', color: THEME.colors.textMain },
  strikeText: { textDecorationLine: 'line-through', color: THEME.colors.textMuted },
  listMeta: { fontSize: 11, color: THEME.colors.textMuted, marginTop: 2 },
  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: { width: 24, height: 24, borderRadius: 12, backgroundColor: THEME.colors.background, borderWidth: 1, borderColor: THEME.colors.border, alignItems: 'center', justifyContent: 'center' },
  qtyVal: { fontSize: 12, fontWeight: '800', minWidth: 16, textAlign: 'center' },
  moveToProxyBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.teal,
    paddingVertical: 13,
    borderRadius: THEME.borderRadius.round,
  },
  moveToProxyText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sectionHeading: { fontSize: 14, fontWeight: '800', color: THEME.colors.textMain, marginBottom: 8 },
  clearLink: { fontSize: 12, fontWeight: '700', color: THEME.colors.danger },
  compactRowCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 10, marginBottom: 8, gap: 10, ...THEME.shadows.card },
  card: { backgroundColor: '#FFFFFF', borderRadius: THEME.borderRadius.lg, padding: THEME.spacing.lg, marginBottom: THEME.spacing.md, ...THEME.shadows.card },
  cardTitle: { fontSize: 15, fontWeight: '800', color: THEME.colors.textMain, marginBottom: 4 },
  cardSub: { fontSize: 12, color: THEME.colors.textMuted, lineHeight: 18, marginBottom: 12 },
  allergenGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  allergenTile: {
    width: '31%',
    backgroundColor: THEME.colors.background,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  allergenTileActive: { backgroundColor: THEME.colors.danger, borderColor: THEME.colors.danger },
  allergenEmoji: { fontSize: 22, marginBottom: 3 },
  allergenLabel: { fontSize: 11, fontWeight: '800', color: THEME.colors.textMain },
  allergenJa: { fontSize: 10, color: THEME.colors.textMuted },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  dietChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: THEME.borderRadius.round, backgroundColor: THEME.colors.background, borderWidth: 1, borderColor: THEME.colors.border },
  dietChipActive: { backgroundColor: THEME.colors.greenDark, borderColor: THEME.colors.greenDark },
  dietChipText: { fontSize: 12, fontWeight: '700', color: THEME.colors.textMain },
  mutedHint: { fontSize: 12, color: THEME.colors.textMuted, fontStyle: 'italic' },
  cartRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: THEME.colors.borderLight, gap: 10 },
  summaryBox: { backgroundColor: THEME.colors.background, borderRadius: 10, padding: 12, marginVertical: 12 },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  summaryLabel: { fontSize: 12, color: THEME.colors.textMuted },
  summaryVal: { fontSize: 12, fontWeight: '700', color: THEME.colors.textMain },
  summaryTotalRow: { borderTopWidth: 1, borderTopColor: THEME.colors.border, paddingTop: 6, marginTop: 4, marginBottom: 0 },
  summaryTotalLabel: { fontSize: 13, fontWeight: '800', color: THEME.colors.textMain },
  summaryTotalVal: { fontSize: 14, fontWeight: '900', color: THEME.colors.primaryDark },
  input: { borderWidth: 1, borderColor: THEME.colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, backgroundColor: THEME.colors.background, marginBottom: 10, color: THEME.colors.textMain },
  primaryBtn: { backgroundColor: THEME.colors.primary, paddingVertical: 13, borderRadius: THEME.borderRadius.round, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  secondaryBtn: { borderWidth: 1.5, borderColor: THEME.colors.primary, paddingVertical: 11, borderRadius: THEME.borderRadius.round, alignItems: 'center' },
  secondaryBtnText: { color: THEME.colors.primaryDark, fontSize: 13, fontWeight: '700' },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  orderId: { fontSize: 14, fontWeight: '800', color: THEME.colors.textMain },
  statusPill: { backgroundColor: THEME.colors.primaryLight, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  statusPillText: { fontSize: 10, fontWeight: '800', color: THEME.colors.primaryDark },
  chatBubble: { padding: 10, borderRadius: 12, marginBottom: 6, maxWidth: '92%' },
  chatConcierge: { backgroundColor: THEME.colors.background, alignSelf: 'flex-start' },
  chatUser: { backgroundColor: THEME.colors.primary, alignSelf: 'flex-end' },
  chatText: { fontSize: 12, color: THEME.colors.textMain, lineHeight: 17 },
  chatInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  chatInput: { flex: 1, borderWidth: 1, borderColor: THEME.colors.border, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, fontSize: 12, backgroundColor: THEME.colors.background },
  sendBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: THEME.colors.primary, alignItems: 'center', justifyContent: 'center' },
  authSwitch: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  authTab: { flex: 1, paddingVertical: 8, borderRadius: 10, backgroundColor: THEME.colors.background, alignItems: 'center' },
  authTabActive: { backgroundColor: THEME.colors.primaryDark },
  authTabText: { fontSize: 12, fontWeight: '700', color: THEME.colors.textMuted },
  logoutBtn: { marginTop: 10, borderWidth: 1, borderColor: THEME.colors.border, paddingVertical: 10, borderRadius: THEME.borderRadius.round, alignItems: 'center' },
  logoutBtnText: { color: THEME.colors.danger, fontWeight: '700', fontSize: 13 },
  connBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  statBox: { flex: 1, backgroundColor: THEME.colors.background, borderRadius: 10, padding: 8, alignItems: 'center' },
  statNum: { fontSize: 14, fontWeight: '800', color: THEME.colors.textMain },
  statLbl: { fontSize: 10, color: THEME.colors.textMuted },
});
