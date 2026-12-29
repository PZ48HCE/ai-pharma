import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME, CATEGORY_STYLE, MEDICINE_SYMPTOMS, ORIGIN_COUNTRY_FILTERS, getPalette } from '../styles/theme';
import {
  AppThemeMode,
  Article,
  MedicineSymptomCategory,
  Product,
  ProductCategory,
  StoreBranch,
  StoreCoupon,
  SupportedLanguage,
} from '../types/product';
import { UI_STRINGS } from '../i18n/uiStrings';
import { apiClient, resolveProductImageUrl } from '../services/api';
import { JAPAN_CITIES, UserLocationState } from '../services/locationService';

interface HomeViewProps {
  currentLanguage: SupportedLanguage;
  products: Product[];
  coupons: StoreCoupon[];
  articles: Article[];
  allergenProfile: string[];
  userLocation: UserLocationState;
  onRequestLocation: () => Promise<void>;
  onSelectJapanCity: (cityKey: string) => void;
  onSelectProduct: (product: Product) => void;
  onSelectCoupon: (coupon: StoreCoupon) => void;
  onOpenAllCoupons: () => void;
  onOpenCategoryRanking: (category: 'all' | ProductCategory) => void;
  onOpenMedicineSymptom: (symptom: MedicineSymptomCategory) => void;
  onOpenScanner: () => void;
  onOpenLabelOcr: () => void;
  onOpenManualEntry: () => void;
  onOpenTaxFreeCalculator: () => void;
  onOpenColumnsTab: () => void;
  themeMode: AppThemeMode;
  arcadePoints: number;
  onOpenAiHealthChat: () => void;
  onOpenHealthArcade: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  currentLanguage,
  products,
  coupons,
  articles,
  allergenProfile,
  userLocation,
  onRequestLocation,
  onSelectJapanCity,
  onSelectProduct,
  onSelectCoupon,
  onOpenAllCoupons,
  onOpenCategoryRanking,
  onOpenMedicineSymptom,
  onOpenScanner,
  onOpenLabelOcr,
  onOpenManualEntry,
  onOpenTaxFreeCalculator,
  onOpenColumnsTab,
  themeMode,
  arcadePoints,
  onOpenAiHealthChat,
  onOpenHealthArcade,
}) => {
  const palette = getPalette(themeMode);
  const [quickSearch, setQuickSearch] = useState('');
  const [globalCountryFilter, setGlobalCountryFilter] = useState<string>('all');
  const [nearbyStores, setNearbyStores] = useState<StoreBranch[]>([]);
  const [nearbyAreaLabel, setNearbyAreaLabel] = useState('Tokyo · Shibuya');
  const [outsideJapanNotice, setOutsideJapanNotice] = useState(false);
  const strings = UI_STRINGS[currentLanguage] || UI_STRINGS.en;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiClient.findNearbyStores({
          lat: userLocation.lat,
          lng: userLocation.lng,
          city: userLocation.selectedCityKey,
          limit: 3,
        });
        if (!cancelled) {
          setNearbyStores(res.stores);
          setNearbyAreaLabel(res.referenceArea);
          setOutsideJapanNotice(res.outsideJapanNotice);
        }
      } catch {
        // graceful offline
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userLocation.lat, userLocation.lng, userLocation.selectedCityKey]);

  const otcMedicines = [...products]
    .filter((p) => p.category === 'medicine')
    .sort((a, b) => b.scanCount - a.scanCount);

  const foodAndDrinks = [...products]
    .filter((p) => p.category === 'snacks' || p.category === 'beverages')
    .sort((a, b) => b.scanCount - a.scanCount);

  const topScanned = [...products]
    .sort((a, b) => b.scanCount - a.scanCount)
    .slice(0, 8);

  const searchMatches = quickSearch.trim()
    ? products.filter((p) => {
        const q = quickSearch.trim().toLowerCase();
        const t = p.translations[currentLanguage] || p.translations.en;
        const medMatch =
          p.medicineDetails?.indications.some((ind) => ind.toLowerCase().includes(q)) ||
          p.medicineDetails?.activeIngredients.some(
            (a) => a.nameEn.toLowerCase().includes(q) || a.nameJa.toLowerCase().includes(q)
          );
        return (
          p.barcode.includes(q) ||
          p.originalNameJa.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (t?.title.toLowerCase().includes(q) ?? false) ||
          Boolean(medMatch)
        );
      })
    : [];

  const globalOtcMedicines = [...products]
    .filter((p) => p.category === 'medicine' && (globalCountryFilter === 'all' ? p.originCountry !== 'Japan' : p.originCountry === globalCountryFilter))
    .sort((a, b) => b.scanCount - a.scanCount)
    .slice(0, 12);

  const categories: Array<{ id: 'all' | ProductCategory; label: string; color: string; bg: string; icon: string }> = [
    { id: 'medicine', label: strings.rankings.medicine, ...CATEGORY_STYLE.medicine },
    { id: 'snacks', label: strings.rankings.snacks, ...CATEGORY_STYLE.snacks },
    { id: 'cosmetics', label: strings.rankings.cosmetics, ...CATEGORY_STYLE.cosmetics },
    { id: 'beverages', label: strings.rankings.beverages, ...CATEGORY_STYLE.beverages },
    { id: 'daily', label: strings.rankings.daily, ...CATEGORY_STYLE.daily },
    { id: 'all', label: `All ${products.length} Items`, color: THEME.colors.primaryDark, bg: THEME.colors.primaryLight, icon: 'trophy-outline' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      {/* Sticky Search Strip */}
      <View style={[styles.searchHeader, { backgroundColor: palette.card, borderBottomColor: palette.border }]}>
        <View style={[styles.searchBar, { backgroundColor: palette.background, borderColor: palette.border }]}>
          <Ionicons name="search" size={17} color={palette.textMuted} style={{ marginRight: 8 }} />
          <TextInput
            style={[styles.searchInput, { color: palette.textMain }]}
            placeholder={strings.rankings.searchPlaceholder}
            placeholderTextColor={palette.textSubtle}
            value={quickSearch}
            onChangeText={setQuickSearch}
          />
          {quickSearch.length > 0 ? (
            <TouchableOpacity onPress={() => setQuickSearch('')}>
              <Ionicons name="close-circle" size={18} color={palette.textMuted} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={onOpenScanner}>
              <Ionicons name="barcode-outline" size={20} color={palette.primary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Instant Search Results Dropdown */}
        {quickSearch.trim().length > 0 && (
          <View style={styles.searchResultsCard}>
            <Text style={styles.searchResultsTitle}>
              Search Matches ({searchMatches.length})
            </Text>
            {searchMatches.length === 0 ? (
              <TouchableOpacity style={styles.fallbackSearchRow} onPress={onOpenManualEntry}>
                <Ionicons name="search-circle-outline" size={20} color={THEME.colors.primary} />
                <Text style={styles.fallbackSearchText}>
                  Not cached? Tap to look up JAN "{quickSearch.trim()}" online
                </Text>
              </TouchableOpacity>
            ) : (
              searchMatches.slice(0, 6).map((p) => {
                const tr = p.translations[currentLanguage] || p.translations.en;
                return (
                  <TouchableOpacity
                    key={p.barcode}
                    style={styles.searchMatchItem}
                    onPress={() => onSelectProduct(p)}
                  >
                    <Image
                      source={{ uri: resolveProductImageUrl(p.imageUrl) }}
                      style={styles.searchThumb}
                      resizeMode="contain"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.searchMatchName} numberOfLines={1}>
                        {tr?.title || p.originalNameJa}
                      </Text>
                      <Text style={styles.searchMatchSub}>
                        {p.brand} · JAN {p.barcode} · ¥{p.priceJpy}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={THEME.colors.textSubtle} />
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}

        {/* AI Pharma Unified Welcome Action Banner */}
        <View style={[styles.heroCard, { backgroundColor: palette.primaryDark }]}>
          <View style={[styles.heroTopRow, { flexWrap: 'wrap', gap: 6 }]}>
            <View style={[styles.heroTag, { flexShrink: 1 }]}>
              <Text style={styles.heroTagText} numberOfLines={1}>
                AI PHARMA v5 · {products.length} ITEMS · 8 COUNTRIES · 12 LANGS
              </Text>
            </View>
            {allergenProfile.length > 0 && (
              <View style={styles.shieldPill}>
                <Ionicons name="shield-checkmark" size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={styles.shieldPillText}>{allergenProfile.length} Allergens</Text>
              </View>
            )}
          </View>
          <Text style={styles.heroTitle}>Global OTC Medicines & Japan Scanner</Text>
          <Text style={styles.heroSub}>
            Real packaging photos, OpenFDA & Wikipedia live resolver, active ingredients & dosage rules, 28-allergen checks, and Nepali + 11 languages.
          </Text>
          <View style={styles.heroButtons}>
            <TouchableOpacity style={styles.heroScanBtn} onPress={onOpenScanner} activeOpacity={0.85}>
              <Ionicons name="barcode" size={18} color={THEME.colors.royalDeep} style={{ marginRight: 6 }} />
              <Text style={styles.heroScanBtnText}>Scan Barcode</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.heroOcrBtn} onPress={onOpenLabelOcr} activeOpacity={0.85}>
              <Ionicons name="camera-outline" size={17} color={THEME.colors.goldLight} style={{ marginRight: 5 }} />
              <Text style={styles.heroOcrBtnText}>Label OCR</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.heroJanBtn} onPress={onOpenManualEntry} activeOpacity={0.85}>
              <Ionicons name="keypad-outline" size={18} color={THEME.colors.gold} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.heroJanBtn} onPress={onOpenTaxFreeCalculator} activeOpacity={0.85}>
              <Ionicons name="calculator-outline" size={18} color={THEME.colors.gold} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Unified AI Pharmacist Chat + Loyalty Health Arcade Quick Launchers */}
        <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 16, marginBottom: 14 }}>
          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: palette.card,
              borderRadius: 14,
              padding: 12,
              borderWidth: 1.5,
              borderColor: palette.gold,
            }}
            onPress={onOpenAiHealthChat}
            activeOpacity={0.85}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 4 }}>
              <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="chatbubbles" size={16} color="#1E3A8A" />
              </View>
              <Text style={{ fontSize: 13, fontWeight: '900', color: palette.textMain, flex: 1 }} numberOfLines={1}>
                AI Pharmacist
              </Text>
            </View>
            <Text style={{ fontSize: 11, color: palette.textMuted, lineHeight: 15 }}>
              Ask symptoms, dosage & home-country matches
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: palette.card,
              borderRadius: 14,
              padding: 12,
              borderWidth: 1.5,
              borderColor: palette.coral,
            }}
            onPress={onOpenHealthArcade}
            activeOpacity={0.85}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 4 }}>
              <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: '#FBF0F7', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="game-controller" size={16} color="#7B245D" />
              </View>
              <Text style={{ fontSize: 13, fontWeight: '900', color: palette.textMain, flex: 1 }} numberOfLines={1}>
                Arcade · {arcadePoints}P
              </Text>
            </View>
            <Text style={{ fontSize: 11, color: palette.textMuted, lineHeight: 15 }}>
              Clover Roulette, Games & 10% Vouchers
            </Text>
          </TouchableOpacity>
        </View>

        {/* Global OTC Medicine Showcase across 8 Countries (from PharmaGlobe) */}
        <View style={{ marginBottom: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: '900', color: palette.textMain }}>
              🌐 Global OTC Directory (8 Countries)
            </Text>
            <TouchableOpacity onPress={() => onOpenCategoryRanking('medicine')}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: palette.primary }}>See All →</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 6, marginBottom: 10 }}>
            {ORIGIN_COUNTRY_FILTERS.map((cf) => {
              const active = globalCountryFilter === cf.id;
              return (
                <TouchableOpacity
                  key={cf.id}
                  onPress={() => setGlobalCountryFilter(cf.id)}
                  style={{
                    paddingHorizontal: 11,
                    paddingVertical: 6,
                    borderRadius: 18,
                    backgroundColor: active ? palette.primaryDark : palette.card,
                    borderWidth: 1,
                    borderColor: active ? palette.gold : palette.border,
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: active ? '#FFFFFF' : palette.textMain }}>
                    {cf.flag} {cf.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
            {globalOtcMedicines.map((med) => {
              const tr = med.translations[currentLanguage] || med.translations.en;
              return (
                <TouchableOpacity
                  key={med.barcode}
                  onPress={() => onSelectProduct(med)}
                  style={{
                    width: 148,
                    backgroundColor: palette.card,
                    borderRadius: 14,
                    padding: 10,
                    borderWidth: 1,
                    borderColor: palette.border,
                  }}
                  activeOpacity={0.85}
                >
                  <View style={{ height: 86, backgroundColor: '#FFFFFF', borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8, padding: 6 }}>
                    <Image
                      source={{ uri: resolveProductImageUrl(med.imageUrl) }}
                      style={{ width: '100%', height: '100%' }}
                      resizeMode="contain"
                    />
                  </View>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: palette.goldDark }} numberOfLines={1}>
                    {med.originCountry} · {med.brand}
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: palette.textMain, marginTop: 2 }} numberOfLines={2}>
                    {tr?.title || med.originalNameJa}
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: palette.greenDark, marginTop: 4 }} numberOfLines={1}>
                    {med.localPriceText || `¥${med.priceJpy}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Location-Aware Nearby Japan Stores Card */}
        <View style={styles.locationCard}>
          <View style={styles.locationTopRow}>
            <View style={styles.locationTitleGroup}>
              <View style={styles.locationIconCircle}>
                <Ionicons name="location" size={16} color={THEME.colors.royalDeep} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.locationTitle}>
                  {currentLanguage === 'ne'
                    ? 'नजिकैको जापानी पसल र फार्मेसी खोज्नुहोस्'
                    : 'Find Nearby Japanese Stores & Pharmacies'}
                </Text>
                <Text style={styles.locationSub}>
                  {userLocation.status === 'granted'
                    ? outsideJapanNotice
                      ? `GPS outside Japan · Showing ${nearbyAreaLabel}`
                      : `Live GPS · ${nearbyAreaLabel}`
                    : 'Allow location to recommend closest Donki & drugstores'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.allowLocBtn,
                userLocation.status === 'granted' && styles.allowLocBtnActive,
              ]}
              onPress={onRequestLocation}
              disabled={userLocation.status === 'requesting'}
            >
              {userLocation.status === 'requesting' ? (
                <ActivityIndicator size="small" color={THEME.colors.royalDeep} />
              ) : (
                <>
                  <Ionicons
                    name={userLocation.status === 'granted' ? 'checkmark-circle' : 'navigate'}
                    size={13}
                    color={userLocation.status === 'granted' ? '#FFFFFF' : THEME.colors.royalDeep}
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={[
                      styles.allowLocBtnText,
                      userLocation.status === 'granted' && { color: '#FFFFFF' },
                    ]}
                  >
                    {userLocation.status === 'granted' ? 'GPS On' : 'Allow Location'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {userLocation.errorMessage ? (
            <Text style={styles.locationErr}>{userLocation.errorMessage}</Text>
          ) : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cityChipRow}>
            {JAPAN_CITIES.map((city) => {
              const active = userLocation.selectedCityKey === city.id;
              return (
                <TouchableOpacity
                  key={city.id}
                  style={[styles.cityChip, active && styles.cityChipActive]}
                  onPress={() => onSelectJapanCity(city.id)}
                >
                  <Text style={[styles.cityChipText, active && { color: '#FFFFFF' }]}>
                    {city.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {nearbyStores.length > 0 && (
            <View style={styles.nearbyMiniList}>
              {nearbyStores.map((st) => (
                <View key={st.id} style={styles.nearbyMiniRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.nearbyMiniName} numberOfLines={1}>
                      {st.chainNameEn} · {st.branchNameEn}
                    </Text>
                    <Text style={styles.nearbyMiniMeta}>
                      {st.distanceKm} km (~{st.walkMinutes} min walk) · {st.hours}
                      {st.pharmacistOnDuty ? ' · Pharmacist' : ''}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.mapPillBtn}
                    onPress={() => void Linking.openURL(st.googleMapsUrl)}
                  >
                    <Ionicons name="map-outline" size={13} color={THEME.colors.primaryDark} />
                    <Text style={styles.mapPillText}>Map</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Store Coupons Horizontal Strip (Authentic Payke Top Widget!) */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleGroup}>
            <Ionicons name="ticket" size={17} color={THEME.colors.coral} style={{ marginRight: 6 }} />
            <Text style={styles.sectionTitle}>Popular Store Coupons</Text>
          </View>
          <TouchableOpacity onPress={onOpenAllCoupons}>
            <Text style={styles.seeAllLink}>See All ({coupons.length}) →</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.couponStrip}>
          {coupons.map((cpn) => (
            <TouchableOpacity
              key={cpn.id}
              style={[styles.miniCouponCard, { borderTopColor: cpn.brandColor }]}
              onPress={() => onSelectCoupon(cpn)}
              activeOpacity={0.85}
            >
              <View style={[styles.miniCouponStoreBadge, { backgroundColor: cpn.brandColor }]}>
                <Text style={styles.miniCouponStoreText} numberOfLines={1}>
                  {cpn.storeNameEn}
                </Text>
              </View>
              <Text style={styles.miniCouponPercent}>
                {cpn.taxFreePercent}% + {cpn.maxExtraDiscountPercent}% OFF
              </Text>
              <Text style={styles.miniCouponJa} numberOfLines={1}>
                {cpn.storeNameJa}
              </Text>
              <Text style={styles.miniCouponCta}>Tap to Show Barcode</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Payke 6-Category Tile Grid */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Browse by Category</Text>
          <Text style={styles.sectionMeta}>{products.length} verified JANs</Text>
        </View>

        <View style={styles.categoryGrid}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.categoryTile, { backgroundColor: cat.bg }]}
              onPress={() => onOpenCategoryRanking(cat.id)}
              activeOpacity={0.8}
            >
              <View style={[styles.categoryIconCircle, { backgroundColor: cat.color }]}>
                <Ionicons name={cat.icon as keyof typeof Ionicons.glyphMap} size={18} color="#FFFFFF" />
              </View>
              <Text style={styles.categoryTileLabel} numberOfLines={1}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Find Japanese OTC Medicine by Symptom (AI Pharma Specialty!) */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleGroup}>
            <Ionicons name="medkit" size={17} color={THEME.colors.greenDark} style={{ marginRight: 6 }} />
            <Text style={styles.sectionTitle}>Find OTC Medicine by Symptom</Text>
          </View>
          <TouchableOpacity onPress={() => onOpenCategoryRanking('medicine')}>
            <Text style={styles.seeAllLink}>All {otcMedicines.length} →</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.symptomStrip}>
          {MEDICINE_SYMPTOMS.map((sym) => (
            <TouchableOpacity
              key={sym.id}
              style={[styles.symptomPill, { backgroundColor: sym.bg, borderColor: `${sym.color}30` }]}
              onPress={() => onOpenMedicineSymptom(sym.id)}
              activeOpacity={0.82}
            >
              <Ionicons name={sym.icon as keyof typeof Ionicons.glyphMap} size={15} color={sym.color} />
              <View>
                <Text style={[styles.symptomLabel, { color: sym.color }]}>{sym.label}</Text>
                <Text style={styles.symptomJa}>{sym.ja}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Japanese OTC Medicine Range Showcase (Real Packaging Photos!) */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleGroup}>
            <Ionicons name="medical" size={16} color={THEME.colors.greenDark} style={{ marginRight: 6 }} />
            <Text style={styles.sectionTitle}>Japanese OTC Medicine Range</Text>
          </View>
          <TouchableOpacity onPress={() => onOpenCategoryRanking('medicine')}>
            <Text style={styles.seeAllLink}>See All ({otcMedicines.length}) →</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productStrip}>
          {otcMedicines.slice(0, 10).map((prod) => {
            const trans = prod.translations[currentLanguage] || prod.translations.en;
            return (
              <TouchableOpacity
                key={prod.barcode}
                style={styles.productCard}
                onPress={() => onSelectProduct(prod)}
                activeOpacity={0.85}
              >
                <View style={styles.productImgBox}>
                  <Image
                    source={{ uri: resolveProductImageUrl(prod.imageUrl) }}
                    style={styles.productImg}
                    resizeMode="contain"
                  />
                  {prod.medicineDetails?.otcClassJa && (
                    <View style={styles.otcBadge}>
                      <Text style={styles.otcBadgeText} numberOfLines={1}>
                        {prod.medicineDetails.otcClassJa.split('（')[0]}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.productBrand, { color: THEME.colors.greenDark }]} numberOfLines={1}>
                  {prod.brand}
                </Text>
                <Text style={styles.productTitle} numberOfLines={2}>
                  {trans?.title || prod.originalNameJa}
                </Text>
                <View style={styles.productFooter}>
                  <Text style={styles.productPrice}>¥{prod.priceJpy.toLocaleString()}</Text>
                  <Text style={styles.productScans}>
                    {prod.medicineDetails?.minAgeYears ? `${prod.medicineDetails.minAgeYears}+ yrs` : 'OTC'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Japanese Foods, Souvenirs & Drinks Showcase */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleGroup}>
            <Ionicons name="fast-food" size={16} color={THEME.colors.orange} style={{ marginRight: 6 }} />
            <Text style={styles.sectionTitle}>Japanese Food & Souvenir List</Text>
          </View>
          <TouchableOpacity onPress={() => onOpenCategoryRanking('snacks')}>
            <Text style={styles.seeAllLink}>See All ({foodAndDrinks.length}) →</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productStrip}>
          {foodAndDrinks.slice(0, 12).map((prod) => {
            const trans = prod.translations[currentLanguage] || prod.translations.en;
            const hasConflict = prod.allergens.some((al) =>
              allergenProfile.some(
                (ua) => al.toLowerCase().includes(ua.toLowerCase()) || ua.toLowerCase().includes(al.toLowerCase())
              )
            );
            return (
              <TouchableOpacity
                key={prod.barcode}
                style={styles.productCard}
                onPress={() => onSelectProduct(prod)}
                activeOpacity={0.85}
              >
                <View style={styles.productImgBox}>
                  <Image
                    source={{ uri: resolveProductImageUrl(prod.imageUrl) }}
                    style={styles.productImg}
                    resizeMode="contain"
                  />
                  {prod.allergens.length === 0 ? (
                    <View style={styles.cleanFoodBadge}>
                      <Text style={styles.cleanFoodText}>Allergen-Free</Text>
                    </View>
                  ) : hasConflict ? (
                    <View style={styles.allergyFlag}>
                      <Ionicons name="warning" size={11} color="#FFFFFF" />
                    </View>
                  ) : null}
                </View>
                <Text style={styles.productBrand} numberOfLines={1}>
                  {prod.brand}
                </Text>
                <Text style={styles.productTitle} numberOfLines={2}>
                  {trans?.title || prod.originalNameJa}
                </Text>
                <View style={styles.productFooter}>
                  <Text style={styles.productPrice}>¥{prod.priceJpy.toLocaleString()}</Text>
                  <Text style={styles.productScans}>
                    {prod.nutrition ? `${prod.nutrition.energyKcal} kcal` : prod.category}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Real-Time Japan Scan Rankings Strip */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleGroup}>
            <Ionicons name="flame" size={17} color={THEME.colors.orange} style={{ marginRight: 5 }} />
            <Text style={styles.sectionTitle}>Real-Time Scan Rankings</Text>
          </View>
          <TouchableOpacity onPress={() => onOpenCategoryRanking('all')}>
            <Text style={styles.seeAllLink}>Full Chart →</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productStrip}>
          {topScanned.map((prod, idx) => {
            const trans = prod.translations[currentLanguage] || prod.translations.en;
            const hasConflict = prod.allergens.some((al) =>
              allergenProfile.some(
                (ua) => al.toLowerCase().includes(ua.toLowerCase()) || ua.toLowerCase().includes(al.toLowerCase())
              )
            );
            return (
              <TouchableOpacity
                key={prod.barcode}
                style={styles.productCard}
                onPress={() => onSelectProduct(prod)}
                activeOpacity={0.85}
              >
                <View style={styles.productImgBox}>
                  <Image
                    source={{ uri: resolveProductImageUrl(prod.imageUrl) }}
                    style={styles.productImg}
                    resizeMode="contain"
                  />
                  <View
                    style={[
                      styles.rankCircle,
                      {
                        backgroundColor:
                          idx === 0 ? THEME.colors.gold : idx === 1 ? THEME.colors.silver : idx === 2 ? THEME.colors.bronze : THEME.colors.primary,
                      },
                    ]}
                  >
                    <Text style={styles.rankCircleText}>{idx + 1}</Text>
                  </View>
                  {hasConflict && (
                    <View style={styles.allergyFlag}>
                      <Ionicons name="warning" size={11} color="#FFFFFF" />
                    </View>
                  )}
                </View>
                <Text style={styles.productBrand} numberOfLines={1}>
                  {prod.brand}
                </Text>
                <Text style={styles.productTitle} numberOfLines={2}>
                  {trans?.title || prod.originalNameJa}
                </Text>
                <View style={styles.productFooter}>
                  <Text style={styles.productPrice}>¥{prod.priceJpy}</Text>
                  <Text style={styles.productScans}>{prod.scanCount.toLocaleString()} scans</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Featured AI Pharma Guides Preview */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>AI Pharma Clinical & Shopping Guides</Text>
          <TouchableOpacity onPress={onOpenColumnsTab}>
            <Text style={styles.seeAllLink}>All Guides →</Text>
          </TouchableOpacity>
        </View>

        {articles.slice(0, 2).map((art) => {
          const trans = art.translations[currentLanguage] || art.translations.en;
          if (!trans) return null;
          return (
            <TouchableOpacity key={art.id} style={styles.columnPreviewCard} onPress={onOpenColumnsTab} activeOpacity={0.85}>
              <Image
                source={{ uri: resolveProductImageUrl(art.imageUrl) }}
                style={styles.columnThumb}
                resizeMode="contain"
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.columnCat}>{art.category}</Text>
                <Text style={styles.columnTitle} numberOfLines={2}>
                  {trans.title}
                </Text>
                <Text style={styles.columnMeta}>
                  {trans.readTime} · {art.featuredBarcodes.length} products
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={THEME.colors.textSubtle} />
            </TouchableOpacity>
          );
        })}

        <View style={{ height: 28 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.background },
  searchHeader: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: THEME.spacing.lg,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.background,
    borderRadius: THEME.borderRadius.round,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  searchInput: { flex: 1, fontSize: 13, color: THEME.colors.textMain },
  scrollContent: { padding: THEME.spacing.lg },
  searchResultsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.lg,
    padding: 12,
    marginBottom: THEME.spacing.md,
    borderWidth: 1,
    borderColor: THEME.colors.primary,
  },
  searchResultsTitle: { fontSize: 12, fontWeight: '800', color: THEME.colors.primaryDark, marginBottom: 8 },
  searchMatchItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: THEME.colors.borderLight, gap: 10 },
  searchThumb: { width: 42, height: 42, backgroundColor: '#FFFFFF', borderRadius: 6 },
  searchMatchName: { fontSize: 13, fontWeight: '700', color: THEME.colors.textMain },
  searchMatchSub: { fontSize: 11, color: THEME.colors.textMuted },
  fallbackSearchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  fallbackSearchText: { fontSize: 12, fontWeight: '700', color: THEME.colors.primaryDark },
  heroCard: {
    backgroundColor: THEME.colors.primaryDark,
    borderRadius: THEME.borderRadius.xl,
    borderWidth: 1.5,
    borderColor: THEME.colors.gold,
    padding: THEME.spacing.lg,
    marginBottom: THEME.spacing.lg,
    ...THEME.shadows.float,
  },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  heroTag: {
    backgroundColor: 'rgba(212,175,55,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.55)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: THEME.borderRadius.round,
  },
  heroTagText: { color: THEME.colors.goldLight, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  shieldPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: THEME.colors.greenDark, paddingHorizontal: 8, paddingVertical: 3, borderRadius: THEME.borderRadius.round },
  shieldPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', lineHeight: 26, marginBottom: 4 },
  heroSub: { color: 'rgba(255,255,255,0.84)', fontSize: 12, lineHeight: 17, marginBottom: 14 },
  heroButtons: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  heroScanBtn: {
    flex: 1.25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.gold,
    paddingVertical: 11,
    borderRadius: THEME.borderRadius.round,
  },
  heroScanBtnText: { color: THEME.colors.royalDeep, fontSize: 13, fontWeight: '900' },
  heroOcrBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 11,
    borderRadius: THEME.borderRadius.round,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.55)',
  },
  heroOcrBtnText: { color: THEME.colors.goldLight, fontSize: 13, fontWeight: '800' },
  heroJanBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.55)',
  },
  locationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.lg,
    borderWidth: 1.5,
    borderColor: THEME.colors.gold,
    padding: 12,
    marginBottom: THEME.spacing.lg,
    ...THEME.shadows.card,
  },
  locationTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 },
  locationTitleGroup: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 },
  locationIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: THEME.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationTitle: { fontSize: 13, fontWeight: '800', color: THEME.colors.primaryDark },
  locationSub: { fontSize: 10, color: THEME.colors.textMuted, marginTop: 1 },
  allowLocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: THEME.borderRadius.round,
  },
  allowLocBtnActive: { backgroundColor: THEME.colors.greenDark },
  allowLocBtnText: { fontSize: 11, fontWeight: '900', color: THEME.colors.royalDeep },
  locationErr: { fontSize: 10, color: THEME.colors.coral, marginBottom: 6, fontWeight: '600' },
  cityChipRow: { gap: 6, paddingBottom: 8 },
  cityChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: THEME.colors.background,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  cityChipActive: { backgroundColor: THEME.colors.primaryDark, borderColor: THEME.colors.primaryDark },
  cityChipText: { fontSize: 10, fontWeight: '700', color: THEME.colors.textMain },
  nearbyMiniList: { borderTopWidth: 1, borderTopColor: THEME.colors.borderLight, paddingTop: 6, gap: 6 },
  nearbyMiniRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 },
  nearbyMiniName: { fontSize: 12, fontWeight: '800', color: THEME.colors.textMain },
  nearbyMiniMeta: { fontSize: 10, color: THEME.colors.textMuted },
  mapPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: THEME.colors.primaryLight,
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
  },
  mapPillText: { fontSize: 11, fontWeight: '800', color: THEME.colors.primaryDark },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitleGroup: { flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: THEME.colors.textMain },
  sectionMeta: { fontSize: 11, color: THEME.colors.textMuted, fontWeight: '600' },
  seeAllLink: { fontSize: 12, fontWeight: '800', color: THEME.colors.primaryDark },
  couponStrip: { gap: 10, paddingBottom: THEME.spacing.lg },
  miniCouponCard: {
    width: 158,
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.lg,
    borderTopWidth: 4,
    padding: 10,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  miniCouponStoreBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginBottom: 6 },
  miniCouponStoreText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  miniCouponPercent: { fontSize: 15, fontWeight: '900', color: THEME.colors.coral },
  miniCouponJa: { fontSize: 11, color: THEME.colors.textMuted, marginTop: 2, marginBottom: 6 },
  miniCouponCta: { fontSize: 10, fontWeight: '700', color: THEME.colors.primaryDark },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: THEME.spacing.lg },
  categoryTile: {
    width: '31.4%',
    borderRadius: THEME.borderRadius.lg,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
  },
  categoryIconCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  categoryTileLabel: { fontSize: 11, fontWeight: '700', color: THEME.colors.textMain },
  symptomStrip: { gap: 8, paddingBottom: THEME.spacing.lg },
  symptomPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.borderRadius.lg,
    borderWidth: 1,
  },
  symptomLabel: { fontSize: 12, fontWeight: '800' },
  symptomJa: { fontSize: 10, color: THEME.colors.textMuted, fontWeight: '600' },
  otcBadge: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: THEME.colors.greenDark,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  otcBadgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  cleanFoodBadge: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: '#059669',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  cleanFoodText: { color: '#FFFFFF', fontSize: 8, fontWeight: '800' },
  productStrip: { gap: 10, paddingBottom: THEME.spacing.lg },
  productCard: {
    width: 150,
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.lg,
    padding: 10,
    borderWidth: 1,
    borderColor: THEME.colors.borderLight,
    ...THEME.shadows.card,
  },
  productImgBox: {
    position: 'relative',
    width: '100%',
    height: 112,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    padding: 4,
  },
  productImg: { width: '100%', height: '100%' },
  rankCircle: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankCircleText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  allergyFlag: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: THEME.colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productBrand: { fontSize: 10, fontWeight: '700', color: THEME.colors.primaryDark },
  productTitle: { fontSize: 12, fontWeight: '700', color: THEME.colors.textMain, lineHeight: 16, height: 32, marginTop: 2 },
  productFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 6 },
  productPrice: { fontSize: 13, fontWeight: '800', color: THEME.colors.textMain },
  productScans: { fontSize: 9, color: THEME.colors.textSubtle, fontWeight: '600' },
  columnPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.lg,
    padding: 12,
    marginBottom: 10,
    gap: 12,
    borderWidth: 1,
    borderColor: THEME.colors.borderLight,
    ...THEME.shadows.card,
  },
  columnThumb: { width: 64, height: 64, borderRadius: 10, backgroundColor: '#F8FAFC' },
  columnCat: { fontSize: 10, fontWeight: '800', color: THEME.colors.primaryDark, textTransform: 'uppercase' },
  columnTitle: { fontSize: 13, fontWeight: '800', color: THEME.colors.textMain, lineHeight: 18, marginVertical: 2 },
  columnMeta: { fontSize: 11, color: THEME.colors.textSubtle },
});
