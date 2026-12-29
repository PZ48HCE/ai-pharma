import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME, MEDICINE_SYMPTOMS, ORIGIN_COUNTRY_FILTERS } from '../styles/theme';
import { MedicineSymptomCategory, Product, ProductCategory, SupportedLanguage } from '../types/product';
import { UI_STRINGS } from '../i18n/uiStrings';
import { apiClient, resolveProductImageUrl } from '../services/api';

interface RankingsViewProps {
  currentLanguage: SupportedLanguage;
  products: Product[];
  allergenProfile: string[];
  initialCategory?: CategoryFilter;
  initialSymptom?: 'all' | MedicineSymptomCategory;
  onSelectProduct: (product: Product) => void;
  isApiOnline?: boolean;
}

type CategoryFilter = 'all' | ProductCategory;
type SortMode = 'rank' | 'scans' | 'rating' | 'price_asc';

export const RankingsView: React.FC<RankingsViewProps> = ({
  currentLanguage,
  products,
  allergenProfile,
  initialCategory = 'all',
  initialSymptom = 'all',
  onSelectProduct,
  isApiOnline = false,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>(initialCategory);
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [selectedSymptom, setSelectedSymptom] = useState<'all' | MedicineSymptomCategory>(initialSymptom);
  const [sortMode, setSortMode] = useState<SortMode>('rank');
  const [safeOnly, setSafeOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [liveResults, setLiveResults] = useState<Product[]>([]);
  const [liveSearching, setLiveSearching] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);

  const handleGlobalLiveSearch = async () => {
    const q = searchQuery.trim();
    if (q.length < 2 || !isApiOnline) return;
    setLiveSearching(true);
    setLiveStatus(null);
    try {
      const res = await apiClient.searchGlobalMedicines(q, true);
      const externalOnly = res.products.filter((p) => p.source === 'openfda' || p.source === 'wikipedia');
      setLiveResults(externalOnly);
      setLiveStatus(
        externalOnly.length > 0
          ? `Found ${res.openFdaCount} OpenFDA + ${res.wikipediaCount} Wikipedia live medical matches for "${q}"`
          : `Checked OpenFDA & Wikipedia for "${q}" — showing local catalog matches.`
      );
    } catch {
      setLiveStatus('Live OpenFDA/Wikipedia lookup unavailable right now.');
    } finally {
      setLiveSearching(false);
    }
  };

  const strings = UI_STRINGS[currentLanguage]?.rankings || UI_STRINGS.en.rankings;

  const hasAllergyConflict = (prod: Product) =>
    allergenProfile.length > 0 &&
    prod.allergens.some((al) =>
      allergenProfile.some(
        (ua) =>
          al.toLowerCase().includes(ua.toLowerCase()) ||
          ua.toLowerCase().includes(al.toLowerCase())
      )
    );

  const filteredProducts = products
    .filter((prod) => {
      const matchesCategory = selectedCategory === 'all' || prod.category === selectedCategory;
      if (!matchesCategory) return false;
      if (selectedCountry !== 'all' && prod.originCountry !== selectedCountry) return false;
      if (selectedSymptom !== 'all') {
        if (!prod.medicineDetails?.symptomCategories?.includes(selectedSymptom)) return false;
      }
      if (safeOnly && hasAllergyConflict(prod)) return false;

      const trans = prod.translations[currentLanguage] || prod.translations.en;
      const query = searchQuery.toLowerCase().trim();
      if (!query) return true;

      const medMatch =
        prod.medicineDetails?.indications.some((ind) => ind.toLowerCase().includes(query)) ||
        prod.medicineDetails?.activeIngredients.some(
          (a) => a.nameEn.toLowerCase().includes(query) || a.nameJa.toLowerCase().includes(query)
        );

      return (
        prod.barcode.includes(query) ||
        prod.brand.toLowerCase().includes(query) ||
        prod.originCountry.toLowerCase().includes(query) ||
        prod.ingredientsJa.toLowerCase().includes(query) ||
        prod.originalNameJa.toLowerCase().includes(query) ||
        prod.romajiName.toLowerCase().includes(query) ||
        (trans?.title.toLowerCase().includes(query) ?? false) ||
        Boolean(medMatch)
      );
    })
    .sort((a, b) => {
      switch (sortMode) {
        case 'scans':
          return (b.scanCount || 0) - (a.scanCount || 0);
        case 'rating':
          return b.rating - a.rating || b.reviewCount - a.reviewCount;
        case 'price_asc':
          return a.priceJpy - b.priceJpy;
        case 'rank':
        default:
          return a.rank - b.rank || (b.scanCount || 0) - (a.scanCount || 0);
      }
    });

  const getRankBadgeColor = (rank: number) => {
    switch (rank) {
      case 1:
        return THEME.colors.gold;
      case 2:
        return THEME.colors.silver;
      case 3:
        return THEME.colors.bronze;
      default:
        return '#64748B';
    }
  };

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={THEME.colors.textMuted} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder={strings.searchPlaceholder}
            placeholderTextColor={THEME.colors.textSubtle}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setSearchQuery('');
                setLiveResults([]);
                setLiveStatus(null);
              }}
            >
              <Ionicons name="close-circle" size={18} color={THEME.colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
        {isApiOnline && searchQuery.trim().length >= 2 && (
          <TouchableOpacity
            style={{
              marginTop: 8,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              backgroundColor: THEME.colors.primaryDark,
              borderColor: THEME.colors.gold,
              borderWidth: 1,
              borderRadius: 10,
              paddingVertical: 8,
              paddingHorizontal: 12,
            }}
            onPress={() => void handleGlobalLiveSearch()}
            disabled={liveSearching}
          >
            {liveSearching ? (
              <ActivityIndicator size="small" color={THEME.colors.gold} />
            ) : (
              <Ionicons name="globe-outline" size={15} color={THEME.colors.gold} />
            )}
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
              {liveSearching
                ? 'Searching US OpenFDA & Wikipedia...'
                : `Search OpenFDA & Wikipedia for "${searchQuery.trim()}"`}
            </Text>
          </TouchableOpacity>
        )}
        {liveStatus && (
          <Text style={{ fontSize: 11, color: THEME.colors.primary, fontWeight: '700', marginTop: 6 }}>
            {liveStatus}
          </Text>
        )}
      </View>

      {/* 8-Country Origin Filter Bar (Japan + USA + India + UK + France + Germany + Spain + South Korea) */}
      <View style={{ backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: THEME.colors.borderLight }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, paddingVertical: 8, gap: 6 }}>
          {ORIGIN_COUNTRY_FILTERS.map((cf) => {
            const active = selectedCountry === cf.id;
            return (
              <TouchableOpacity
                key={cf.id}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 16,
                  backgroundColor: active ? THEME.colors.primaryDark : THEME.colors.background,
                  borderWidth: 1,
                  borderColor: active ? THEME.colors.gold : THEME.colors.border,
                }}
                onPress={() => setSelectedCountry(cf.id)}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: active ? '#FFFFFF' : THEME.colors.textMain }}>
                  {cf.flag} {cf.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Scrollable Category Pills */}
      <View style={styles.categoriesWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesBar}>
          {(
            [
              { id: 'all', label: strings.all },
              { id: 'medicine', label: strings.medicine },
              { id: 'snacks', label: strings.snacks },
              { id: 'cosmetics', label: strings.cosmetics },
              { id: 'beverages', label: strings.beverages },
              { id: 'daily', label: strings.daily },
            ] as { id: CategoryFilter; label: string }[]
          ).map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.categoryPill, isSelected && styles.categoryPillSelected]}
                onPress={() => {
                  setSelectedCategory(cat.id);
                  if (cat.id !== 'medicine') setSelectedSymptom('all');
                }}
              >
                <Text style={[styles.categoryPillText, isSelected && styles.categoryPillTextSelected]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Symptom Quick-Filter Bar when browsing Japanese OTC Medicine */}
      {selectedCategory === 'medicine' && (
        <View style={styles.symptomBarWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.symptomBar}>
            <TouchableOpacity
              style={[styles.symChip, selectedSymptom === 'all' && styles.symChipActive]}
              onPress={() => setSelectedSymptom('all')}
            >
              <Text style={[styles.symChipText, selectedSymptom === 'all' && styles.symChipTextActive]}>
                All Symptoms
              </Text>
            </TouchableOpacity>
            {MEDICINE_SYMPTOMS.map((sym) => {
              const active = selectedSymptom === sym.id;
              return (
                <TouchableOpacity
                  key={sym.id}
                  style={[styles.symChip, active && styles.symChipActive]}
                  onPress={() => setSelectedSymptom(sym.id)}
                >
                  <Text style={[styles.symChipText, active && styles.symChipTextActive]}>
                    {sym.label} ({sym.ja})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Sort & Allergy Shield Filter Row */}
      <View style={styles.filterRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortScroll}>
          {(
            [
              { id: 'rank', label: 'Top Ranked' },
              { id: 'scans', label: 'Most Scanned' },
              { id: 'rating', label: 'Highest Rated' },
              { id: 'price_asc', label: 'Price ¥ Low' },
            ] as { id: SortMode; label: string }[]
          ).map((s) => (
            <TouchableOpacity
              key={s.id}
              style={[styles.sortChip, sortMode === s.id && styles.sortChipActive]}
              onPress={() => setSortMode(s.id)}
            >
              <Text style={[styles.sortChipText, sortMode === s.id && styles.sortChipTextActive]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}

          {allergenProfile.length > 0 && (
            <TouchableOpacity
              style={[styles.safeToggle, safeOnly && styles.safeToggleActive]}
              onPress={() => setSafeOnly(!safeOnly)}
            >
              <Ionicons
                name={safeOnly ? 'shield-checkmark' : 'shield-outline'}
                size={13}
                color={safeOnly ? '#FFFFFF' : '#065F46'}
                style={{ marginRight: 4 }}
              />
              <Text style={[styles.safeToggleText, safeOnly && { color: '#FFFFFF' }]}>
                {strings.safeForMe}
              </Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </View>

      {/* Product Leaderboard */}
      <FlatList
        data={[...liveResults, ...filteredProducts]}
        keyExtractor={(item) => item.barcode}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="search-outline" size={36} color={THEME.colors.textSubtle} />
            <Text style={styles.emptyText}>No matching products found for these filters.</Text>
          </View>
        }
        renderItem={({ item, index }) => {
          const trans = item.translations[currentLanguage] || item.translations.en;
          const displayRank = selectedCategory === 'all' ? index + 1 : item.rank;
          const rankColor = getRankBadgeColor(displayRank);
          const conflict = hasAllergyConflict(item);

          return (
            <TouchableOpacity
              style={[styles.productCard, conflict && styles.productCardConflict]}
              onPress={() => onSelectProduct(item)}
              activeOpacity={0.8}
            >
              <View style={[styles.rankMarker, { backgroundColor: rankColor }]}>
                <Text style={styles.rankMarkerText}>
                  {item.source === 'openfda' ? 'FDA' : item.source === 'wikipedia' ? 'WIKI' : `#${displayRank}`}
                </Text>
              </View>

              {item.imageUrl ? (
                <Image
                  source={{ uri: resolveProductImageUrl(item.imageUrl) }}
                  style={styles.cardImage}
                  resizeMode="contain"
                />
              ) : (
                <View style={[styles.cardImage, { alignItems: 'center', justifyContent: 'center', backgroundColor: THEME.colors.primaryLight, borderRadius: 10 }]}>
                  <Ionicons name="medkit-outline" size={26} color={THEME.colors.primary} />
                </View>
              )}

              <View style={styles.cardDetails}>
                <View style={styles.brandRow}>
                  <Text style={styles.cardBrand} numberOfLines={1}>
                    {item.originCountry} · {item.brand}
                  </Text>
                  {item.medicineDetails?.otcClassJa && (
                    <View style={styles.otcListPill}>
                      <Text style={styles.otcListPillText}>{item.medicineDetails.otcClassJa.split('（')[0]}</Text>
                    </View>
                  )}
                  {conflict && (
                    <View style={styles.conflictPill}>
                      <Text style={styles.conflictPillText}>Allergy</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.cardTitle} numberOfLines={2}>
                  {trans?.title || item.originalNameJa}
                </Text>
                <Text style={styles.cardJaName} numberOfLines={1}>
                  {item.originalNameJa}
                </Text>

                <View style={styles.cardBottomRow}>
                  <Text style={styles.cardPrice}>
                    {item.priceJpy > 0 ? `¥${item.priceJpy}` : 'Scan Price'}
                  </Text>
                  <View style={styles.cardMetaRight}>
                    <Ionicons name="star" size={12} color={THEME.colors.gold} style={{ marginRight: 2 }} />
                    <Text style={styles.cardRatingText}>{item.rating.toFixed(1)}</Text>
                    <Text style={styles.cardReviewCount}>({item.reviewCount})</Text>
                    {item.scanCount ? (
                      <Text style={styles.cardScans}> · {item.scanCount} scans</Text>
                    ) : null}
                  </View>
                </View>
              </View>

              <Ionicons name="chevron-forward" size={18} color={THEME.colors.textSubtle} />
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.background },
  searchSection: { paddingHorizontal: THEME.spacing.lg, paddingTop: THEME.spacing.md, paddingBottom: 6, backgroundColor: '#FFFFFF' },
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
  searchInput: { flex: 1, fontSize: 14, color: THEME.colors.textMain },
  categoriesWrapper: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: THEME.colors.borderLight },
  categoriesBar: { flexDirection: 'row', paddingHorizontal: THEME.spacing.lg, paddingVertical: 10, gap: 8 },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: THEME.borderRadius.round,
    backgroundColor: THEME.colors.background,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  categoryPillSelected: { backgroundColor: THEME.colors.primary, borderColor: THEME.colors.primary },
  categoryPillText: { fontSize: 12, fontWeight: '600', color: THEME.colors.textMuted },
  categoryPillTextSelected: { color: '#FFFFFF' },
  symptomBarWrap: { backgroundColor: '#ECFDF5', borderBottomWidth: 1, borderBottomColor: '#A7F3D0' },
  symptomBar: { flexDirection: 'row', paddingHorizontal: THEME.spacing.lg, paddingVertical: 8, gap: 6 },
  symChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.borderRadius.round,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  symChipActive: { backgroundColor: THEME.colors.greenDark, borderColor: THEME.colors.greenDark },
  symChipText: { fontSize: 11, fontWeight: '700', color: '#065F46' },
  symChipTextActive: { color: '#FFFFFF' },
  otcListPill: { backgroundColor: '#DCFCE7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  otcListPillText: { fontSize: 9, fontWeight: '800', color: '#166534' },
  filterRow: { backgroundColor: THEME.colors.background, paddingVertical: 8 },
  sortScroll: { paddingHorizontal: THEME.spacing.lg, gap: 6, flexDirection: 'row', alignItems: 'center' },
  sortChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: THEME.colors.border },
  sortChipActive: { backgroundColor: '#1F2937', borderColor: '#1F2937' },
  sortChipText: { fontSize: 11, fontWeight: '600', color: THEME.colors.textMuted },
  sortChipTextActive: { color: '#FFFFFF' },
  safeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  safeToggleActive: { backgroundColor: '#059669', borderColor: '#059669' },
  safeToggleText: { fontSize: 11, fontWeight: '700', color: '#065F46' },
  listContent: { padding: THEME.spacing.lg, paddingTop: 4, paddingBottom: 40 },
  emptyBox: { alignItems: 'center', paddingVertical: 50 },
  emptyText: { marginTop: 10, fontSize: 13, color: THEME.colors.textMuted },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.lg,
    padding: THEME.spacing.md,
    marginBottom: THEME.spacing.md,
    ...THEME.shadows.card,
  },
  productCardConflict: { borderWidth: 1.5, borderColor: '#FCA5A5' },
  rankMarker: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  rankMarkerText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  cardImage: { width: 64, height: 64, borderRadius: THEME.borderRadius.md, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEF2F6', marginRight: 12 },
  cardDetails: { flex: 1, marginRight: 8 },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  cardBrand: { flex: 1, fontSize: 10, fontWeight: '700', color: THEME.colors.primary, textTransform: 'uppercase' },
  conflictPill: { backgroundColor: '#FEE2E2', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  conflictPillText: { fontSize: 9, fontWeight: '800', color: '#B91C1C' },
  cardTitle: { fontSize: 13, fontWeight: '700', color: THEME.colors.textMain, lineHeight: 18, marginVertical: 2 },
  cardJaName: { fontSize: 11, color: THEME.colors.textMuted, marginBottom: 4 },
  cardBottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardPrice: { fontSize: 14, fontWeight: '800', color: THEME.colors.textMain },
  cardMetaRight: { flexDirection: 'row', alignItems: 'center' },
  cardRatingText: { fontSize: 11, fontWeight: '700', color: THEME.colors.textMain },
  cardReviewCount: { fontSize: 10, color: THEME.colors.textSubtle, marginLeft: 2 },
  cardScans: { fontSize: 10, color: THEME.colors.textMuted },
});
