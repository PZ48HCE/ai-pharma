import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Share,
  TextInput,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  THEME,
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  JAPAN_ALLERGEN_MATRIX,
  COUNTRY_OPTIONS,
} from '../styles/theme';
import {
  CountryCode,
  CountryComparisonResult,
  Product,
  StoreBranch,
  StoreCoupon,
  SupportedLanguage,
  UserProfile,
} from '../types/product';
import { UI_STRINGS } from '../i18n/uiStrings';
import { apiClient, PharmaAdvisorReply, resolveProductImageUrl } from '../services/api';
import { JAPAN_CITIES, UserLocationState } from '../services/locationService';

interface ProductDetailModalProps {
  product: Product | null;
  visible: boolean;
  onClose: () => void;
  currentLanguage: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  isTranslating?: boolean;
  isFavorite: boolean;
  onToggleFavorite: (barcode: string) => void;
  isInShoppingList: boolean;
  onToggleShoppingList: (product: Product) => void;
  allergenProfile: string[];
  userProfile: UserProfile | null;
  coupons: StoreCoupon[];
  onOpenStoreCoupon: (coupon: StoreCoupon) => void;
  onAddToProxyCart: (product: Product) => void;
  onSubmitReview: (
    barcode: string,
    review: { author: string; country: string; countryFlag: string; rating: number; comment: string }
  ) => Promise<void>;
  homeCountry: CountryCode;
  onChangeHomeCountry: (code: CountryCode) => void;
  userLocation: UserLocationState;
  onRequestLocation: () => Promise<void>;
  onSelectJapanCity: (cityKey: string) => void;
  onOpenFullHealthChat?: (product: Product) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  visible,
  onClose,
  currentLanguage,
  onChangeLanguage,
  isTranslating = false,
  isFavorite,
  onToggleFavorite,
  isInShoppingList,
  onToggleShoppingList,
  allergenProfile,
  userProfile,
  coupons,
  onOpenStoreCoupon,
  onAddToProxyCart,
  onSubmitReview,
  homeCountry,
  onChangeHomeCountry,
  userLocation,
  onRequestLocation,
  onSelectJapanCity,
  onOpenFullHealthChat,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'ingredients' | 'instructions' | 'reviews'>('overview');
  const [showAllAllergens, setShowAllAllergens] = useState(false);
  const [showOriginalJaIngredients, setShowOriginalJaIngredients] = useState(false);
  const [showEnglishCompanion, setShowEnglishCompanion] = useState(true);
  const [compareDisplayLang, setCompareDisplayLang] = useState<'en' | 'ne' | 'both'>('en');
  const [comparison, setComparison] = useState<CountryComparisonResult | null>(null);
  const [loadingCompare, setLoadingCompare] = useState(false);
  const [nearbyStores, setNearbyStores] = useState<StoreBranch[]>([]);
  const [nearbyAreaLabel, setNearbyAreaLabel] = useState('Tokyo · Shibuya');
  const [outsideJapanNotice, setOutsideJapanNotice] = useState(false);
  const [loadingStores, setLoadingStores] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewAuthor, setReviewAuthor] = useState(userProfile?.displayName || '');
  const [reviewCountryIdx, setReviewCountryIdx] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Interactive AI Pharmacist Q&A state
  const [pharmaQuestion, setPharmaQuestion] = useState('');
  const [pharmaLoading, setPharmaLoading] = useState(false);
  const [pharmaReply, setPharmaReply] = useState<PharmaAdvisorReply | null>(null);

  useEffect(() => {
    if (userProfile?.displayName) setReviewAuthor(userProfile.displayName);
  }, [userProfile]);

  useEffect(() => {
    if (currentLanguage === 'ne') {
      setCompareDisplayLang('both');
      setShowEnglishCompanion(true);
    } else {
      setCompareDisplayLang('en');
    }
  }, [currentLanguage]);

  useEffect(() => {
    setActiveTab('overview');
    setShowReviewForm(false);
    setShowOriginalJaIngredients(false);
    setShowAllAllergens(false);
    setPharmaQuestion('');
    setPharmaReply(null);
  }, [product?.barcode]);

  // Fetch Home-Country Product Comparison whenever product or homeCountry changes
  useEffect(() => {
    if (!visible || !product) return;
    let cancelled = false;
    setLoadingCompare(true);
    (async () => {
      try {
        const res = await apiClient.compareProductByCountry(product.barcode, homeCountry);
        if (!cancelled) setComparison(res);
      } catch {
        if (!cancelled) setComparison(null);
      } finally {
        if (!cancelled) setLoadingCompare(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, product?.barcode, homeCountry]);

  // Fetch Nearby Japanese Stores carrying THIS exact product whenever location or city changes
  useEffect(() => {
    if (!visible || !product) return;
    let cancelled = false;
    setLoadingStores(true);
    (async () => {
      try {
        const res = await apiClient.findNearbyStores({
          lat: userLocation.lat,
          lng: userLocation.lng,
          city: userLocation.selectedCityKey,
          barcode: product.barcode,
          limit: 4,
        });
        if (!cancelled) {
          setNearbyStores(res.stores);
          setNearbyAreaLabel(res.referenceArea);
          setOutsideJapanNotice(res.outsideJapanNotice);
        }
      } catch {
        if (!cancelled) setNearbyStores([]);
      } finally {
        if (!cancelled) setLoadingStores(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, product?.barcode, userLocation.lat, userLocation.lng, userLocation.selectedCityKey]);

  if (!product) return null;

  const strings = UI_STRINGS[currentLanguage]?.detail || UI_STRINGS.en.detail;
  const translation =
    product.translations[currentLanguage] ||
    product.translations.en ||
    Object.values(product.translations)[0] || {
      title: product.originalNameJa,
      categoryName: product.category,
      description: '',
      keyFeatures: [],
      ingredients: [],
      instructions: '',
      warnings: [],
    };

  const approxUsd = (product.priceJpy * 0.0067).toFixed(2);
  const taxRate = product.category === 'snacks' || product.category === 'beverages' ? 1.08 : 1.1;
  const taxFreeJpy = product.priceJpy > 0 ? Math.round(product.priceJpy / taxRate) : 0;

  const matchedPersonalAllergens = product.allergens.filter((al) =>
    allergenProfile.some(
      (ua) =>
        al.toLowerCase().includes(ua.toLowerCase()) ||
        ua.toLowerCase().includes(al.toLowerCase())
    )
  );

  const matchingCoupons = coupons.filter(
    (c) =>
      product.applicableStoreIds?.includes(c.storeId) ||
      c.applicableCategories.includes(product.category)
  );

  const isAllergenPresent = (matrixKey: string) => {
    if (matrixKey === 'Alcohol') {
      return (
        /アルコール|エタノール|洋酒|酒精/i.test(product.ingredientsJa || '') ||
        product.allergens.some((al) => /alcohol/i.test(al))
      );
    }
    if (matrixKey === 'Gelatin') {
      return /ゼラチン/i.test(product.ingredientsJa || '') || product.allergens.some((al) => /gelatin/i.test(al));
    }
    if (matrixKey === 'Squid') {
      return /いか/i.test(product.ingredientsJa || '') || product.allergens.some((al) => /squid|shellfish/i.test(al));
    }
    return product.allergens.some(
      (al) =>
        al.toLowerCase().includes(matrixKey.toLowerCase()) ||
        matrixKey.toLowerCase().includes(al.toLowerCase())
    );
  };

  const visibleAllergens = showAllAllergens
    ? JAPAN_ALLERGEN_MATRIX
    : JAPAN_ALLERGEN_MATRIX.slice(0, 12);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${translation.title} (${product.originalNameJa}) — JAN ${product.barcode} on AI Pharma`,
      });
    } catch {
      // ignore
    }
  };

  const quickPharmaPrompts = product.medicineDetails
    ? [
        'Safe for kids / age limit?',
        'Does it cause drowsiness?',
        'Take with food or alcohol?',
        'Airport customs rules?',
      ]
    : [
        'Halal / Pork & Alcohol check?',
        'Check my food allergens',
        'How to eat or store this?',
      ];

  const handleAskPharmacist = async (customQ?: string) => {
    const q = (customQ ?? pharmaQuestion).trim();
    if (!q) return;
    setPharmaQuestion(q);
    setPharmaLoading(true);
    try {
      const reply = await apiClient.askAiPharmacist({
        barcode: product.barcode,
        question: q,
        targetLanguage: currentLanguage,
        userAllergens: allergenProfile,
      });
      setPharmaReply(reply);
    } catch {
      // Seamless local clinical/allergen fallback when backend API is offline
      const med = product.medicineDetails;
      const highlights: string[] = [];
      let answer = '';
      if (med) {
        highlights.push(`OTC Class: ${med.otcClassJa}`);
        if (med.minAgeYears > 0) highlights.push(`Minimum Age: ${med.minAgeYears}+ years`);
        if (med.causesDrowsiness) highlights.push('May cause drowsiness');
        answer = `${product.originalNameJa} (${med.otcClassJa}) — Indications: ${med.indications.join(', ')}. Timing: ${med.timingNote}.`;
      } else {
        highlights.push(
          product.allergens.length > 0 ? `Allergens: ${product.allergens.join(', ')}` : 'Free of listed allergens'
        );
        answer = `${translation.title}: Allergens = ${product.allergens.join(', ') || 'None listed'}. ${translation.instructions}`;
      }
      setPharmaReply({
        barcode: product.barcode,
        answer,
        safetyHighlights: highlights,
        disclaimer:
          'AI Pharma educational guidance based on Japanese retail packaging — always confirm with a pharmacist (薬剤師) or physician.',
        engine: 'pharma-rules',
      });
    } finally {
      setPharmaLoading(false);
    }
  };

  const handlePostReview = async () => {
    if (!reviewComment.trim()) {
      Alert.alert('Empty Comment', 'Write a brief tip or review for fellow Japan travelers.');
      return;
    }
    setSubmittingReview(true);
    try {
      const selectedCountry = COUNTRY_OPTIONS[reviewCountryIdx] || COUNTRY_OPTIONS[0];
      await onSubmitReview(product.barcode, {
        author: reviewAuthor.trim() || 'Traveler',
        country: userProfile?.country || selectedCountry.country,
        countryFlag: userProfile?.countryFlag || selectedCountry.flag,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviewComment('');
      setReviewRating(5);
      setShowReviewForm(false);
    } catch (err) {
      Alert.alert('Review Error', err instanceof Error ? err.message : 'Could not post review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.sheetContainer}>
          {/* Top Bar */}
          <View style={styles.modalHeader}>
            <TouchableOpacity style={styles.headerIconButton} onPress={onClose}>
              <Ionicons name="close" size={24} color={THEME.colors.textMain} />
            </TouchableOpacity>
            <View style={styles.barcodePill}>
              <Ionicons name="barcode-outline" size={14} color={THEME.colors.primaryDark} style={{ marginRight: 4 }} />
              <Text style={styles.barcodeText}>JAN {product.barcode}</Text>
            </View>
            <View style={styles.headerRightActions}>
              <TouchableOpacity style={styles.headerIconButton} onPress={() => onToggleFavorite(product.barcode)}>
                <Ionicons
                  name={isFavorite ? 'heart' : 'heart-outline'}
                  size={23}
                  color={isFavorite ? THEME.colors.danger : THEME.colors.textMain}
                />
              </TouchableOpacity>
              <TouchableOpacity style={styles.headerIconButton} onPress={handleShare}>
                <Ionicons name="share-outline" size={21} color={THEME.colors.textMain} />
              </TouchableOpacity>
            </View>
          </View>

          {/* 7-Language Bar */}
          <View style={styles.langBarWrap}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.langTabBar}>
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isSelected = currentLanguage === lang;
                const meta = LANGUAGE_LABELS[lang];
                return (
                  <TouchableOpacity
                    key={lang}
                    style={[styles.langChip, isSelected && styles.langChipSelected]}
                    onPress={() => onChangeLanguage(lang)}
                  >
                    <Text style={styles.langChipFlag}>{meta.flag}</Text>
                    <Text style={[styles.langChipText, isSelected && styles.langChipTextSelected]}>
                      {meta.short}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              {isTranslating && <ActivityIndicator size="small" color={THEME.colors.primary} style={{ marginLeft: 8 }} />}
            </ScrollView>
          </View>

          <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Personal Allergy Shield Flash Banner */}
            {matchedPersonalAllergens.length > 0 && (
              <View style={styles.personalAllergyBanner}>
                <Ionicons name="shield-half" size={22} color="#FFFFFF" style={{ marginRight: 10 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.personalAllergyTitle}>{strings.personalAllergyAlert}</Text>
                  <Text style={styles.personalAllergyBody}>
                    Contains {matchedPersonalAllergens.join(', ')} — flagged in your Allergy Shield!
                  </Text>
                </View>
              </View>
            )}

            {/* Studio Packaging Image Container (Real Product Photo, Never Cropped!) */}
            <View style={styles.studioImageBox}>
              <Image
                source={{ uri: resolveProductImageUrl(product.imageUrl) }}
                style={styles.productImage}
                resizeMode="contain"
              />
              <View style={styles.rankBadge}>
                <Ionicons name="trophy" size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={styles.rankBadgeText}>
                  #{product.rank} {product.category.toUpperCase()}
                </Text>
              </View>
              <View style={styles.scanBadge}>
                <Ionicons name="flame" size={12} color={THEME.colors.orange} style={{ marginRight: 3 }} />
                <Text style={styles.scanBadgeText}>{product.scanCount.toLocaleString()} scans</Text>
              </View>
            </View>

            {/* Core Product Info */}
            <View style={styles.metaSection}>
              <Text style={styles.brandName}>{product.brand}</Text>
              <Text style={styles.translatedTitle}>{translation.title}</Text>
              <Text style={styles.japaneseTitle}>{product.originalNameJa}</Text>

              {/* English Companion Reference when browsing in Nepali or any non-English language */}
              {currentLanguage !== 'en' && product.translations.en && (
                <View style={styles.englishCompanionBox}>
                  <TouchableOpacity
                    style={styles.englishCompanionToggle}
                    onPress={() => setShowEnglishCompanion(!showEnglishCompanion)}
                  >
                    <Text style={styles.englishCompanionBadge}>🇺🇸 English Reference</Text>
                    <Text style={styles.englishCompanionAction}>
                      {showEnglishCompanion ? 'Hide ▲' : 'Show in English ▼'}
                    </Text>
                  </TouchableOpacity>
                  {showEnglishCompanion && (
                    <View style={{ marginTop: 6 }}>
                      <Text style={styles.englishCompanionTitle}>{product.translations.en.title}</Text>
                      <Text style={styles.englishCompanionDesc} numberOfLines={3}>
                        {product.translations.en.description}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* Price & Rating */}
              <View style={styles.statsRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.priceJpy}>
                    {product.priceJpy > 0 ? `¥${product.priceJpy.toLocaleString()}` : 'Check Shelf Price'}
                  </Text>
                  {product.priceJpy > 0 && (
                    <Text style={styles.priceEstimate}>
                      ~${approxUsd} USD · {strings.taxFreeHint} ¥{taxFreeJpy.toLocaleString()}
                    </Text>
                  )}
                </View>

                <View style={styles.ratingBadge}>
                  <Ionicons name="star" size={15} color={THEME.colors.gold} style={{ marginRight: 3 }} />
                  <Text style={styles.ratingScore}>{product.rating.toFixed(1)}</Text>
                  <Text style={styles.reviewCount}>({product.reviewCount})</Text>
                </View>
              </View>

              {/* Official Payke Product Spec Table */}
              <View style={styles.specTable}>
                <View style={styles.specRow}>
                  <Text style={styles.specKey}>Manufacturer (メーカー)</Text>
                  <Text style={styles.specVal}>{product.manufacturerJa || product.brand}</Text>
                </View>
                {product.netContents ? (
                  <View style={styles.specRow}>
                    <Text style={styles.specKey}>Net Contents (内容量)</Text>
                    <Text style={styles.specVal}>{product.netContents}</Text>
                  </View>
                ) : null}
                <View style={styles.specRow}>
                  <Text style={styles.specKey}>JAN Code / Origin</Text>
                  <Text style={styles.specVal}>{product.barcode} · {product.originCountry || 'Japan'}</Text>
                </View>
                {product.otcClass ? (
                  <View style={styles.specRow}>
                    <Text style={styles.specKey}>Drug / Quasi-Drug Class</Text>
                    <Text style={[styles.specVal, { color: THEME.colors.accent, fontWeight: '800' }]}>
                      {product.otcClass}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Payke Visual Allergen Icon Grid (Japan 8 Mandatory + Pork/Soy/etc.) */}
              <View style={styles.allergenMatrixBox}>
                <View style={styles.allergenMatrixHeader}>
                  <Text style={styles.allergenMatrixTitle}>Allergen & Dietary Matrix (アレルゲン表示)</Text>
                  {product.allergens.length === 0 ? (
                    <View style={styles.allergenCleanPill}>
                      <Text style={styles.allergenCleanText}>No Listed Allergens</Text>
                    </View>
                  ) : (
                    <View style={styles.allergenWarnPill}>
                      <Text style={styles.allergenWarnText}>{product.allergens.length} Present</Text>
                    </View>
                  )}
                </View>

                <View style={styles.allergenIconGrid}>
                  {visibleAllergens.map((item) => {
                    const present = isAllergenPresent(item.key);
                    const personalMatch = present && allergenProfile.includes(item.key);
                    return (
                      <View
                        key={item.key}
                        style={[
                          styles.allergenIconTile,
                          present && styles.allergenIconTilePresent,
                          personalMatch && styles.allergenIconTileDanger,
                        ]}
                      >
                        <Text style={[styles.matrixEmoji, !present && { opacity: 0.3 }]}>{item.emoji}</Text>
                        <Text
                          style={[
                            styles.matrixLabel,
                            present && { color: '#92400E', fontWeight: '800' },
                            personalMatch && { color: '#FFFFFF' },
                          ]}
                          numberOfLines={1}
                        >
                          {item.label}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                <TouchableOpacity
                  style={styles.expandAllergensBtn}
                  onPress={() => setShowAllAllergens(!showAllAllergens)}
                >
                  <Text style={styles.expandAllergensText}>
                    {showAllAllergens
                      ? 'Show Top 12 Allergens ▲'
                      : `Show All ${JAPAN_ALLERGEN_MATRIX.length} Japan Statutory Allergens & Alcohol ▼`}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Clinical Japanese OTC Medicine Details Panel (AI Pharma Signature!) */}
              {product.medicineDetails && (
                <View style={styles.medPanel}>
                  <View style={styles.medPanelHeader}>
                    <View style={styles.medClassBadge}>
                      <Ionicons name="medkit" size={14} color="#FFFFFF" style={{ marginRight: 5 }} />
                      <Text style={styles.medClassText}>
                        【{product.medicineDetails.otcClassJa}】 {product.otcClass || 'Japanese OTC'}
                      </Text>
                    </View>
                  </View>

                  {/* At-a-glance Safety Flag Badges */}
                  <View style={styles.safetyFlagsRow}>
                    <View style={styles.safetyFlagChip}>
                      <Ionicons name="person-outline" size={12} color="#1E3A8A" />
                      <Text style={styles.safetyFlagText}>
                        {product.medicineDetails.minAgeYears > 0
                          ? `Min Age ${product.medicineDetails.minAgeYears}+ yrs`
                          : 'All Ages (w/ Adult)'}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.safetyFlagChip,
                        product.medicineDetails.causesDrowsiness
                          ? { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' }
                          : { backgroundColor: '#DCFCE7', borderColor: '#86EFAC' },
                      ]}
                    >
                      <Ionicons
                        name={product.medicineDetails.causesDrowsiness ? 'warning-outline' : 'car-outline'}
                        size={12}
                        color={product.medicineDetails.causesDrowsiness ? '#991B1B' : '#166534'}
                      />
                      <Text
                        style={[
                          styles.safetyFlagText,
                          { color: product.medicineDetails.causesDrowsiness ? '#991B1B' : '#166534' },
                        ]}
                      >
                        {product.medicineDetails.causesDrowsiness ? 'May Cause Drowsiness' : 'Non-Drowsy'}
                      </Text>
                    </View>

                    {product.medicineDetails.avoidAlcohol && (
                      <View style={[styles.safetyFlagChip, { backgroundColor: '#FEF3C7', borderColor: '#FCD34D' }]}>
                        <Ionicons name="wine-outline" size={12} color="#92400E" />
                        <Text style={[styles.safetyFlagText, { color: '#92400E' }]}>Avoid Alcohol</Text>
                      </View>
                    )}

                    {product.medicineDetails.pregnancyCaution && (
                      <View style={[styles.safetyFlagChip, { backgroundColor: '#FCE7F3', borderColor: '#F9A8D4' }]}>
                        <Ionicons name="heart-half-outline" size={12} color="#9D174D" />
                        <Text style={[styles.safetyFlagText, { color: '#9D174D' }]}>Pregnancy Caution</Text>
                      </View>
                    )}
                  </View>

                  {/* Indications (効能・効果) */}
                  <Text style={styles.medSubHeading}>Indications & Symptoms (効能・効果)</Text>
                  <View style={styles.indicationWrap}>
                    {product.medicineDetails.indications.map((ind, idx) => (
                      <View key={idx} style={styles.indicationChip}>
                        <Text style={styles.indicationChipText}>{ind}</Text>
                      </View>
                    ))}
                  </View>

                  {/* Active Ingredients Table (有効成分・分量) */}
                  <Text style={styles.medSubHeading}>Active Ingredients & Dosage (有効成分・分量)</Text>
                  <View style={styles.clinicalTable}>
                    {product.medicineDetails.activeIngredients.map((act, idx) => (
                      <View
                        key={idx}
                        style={[
                          styles.clinicalRow,
                          idx === product.medicineDetails!.activeIngredients.length - 1 && { borderBottomWidth: 0 },
                        ]}
                      >
                        <View style={{ flex: 1.3 }}>
                          <Text style={styles.actNameEn}>{act.nameEn}</Text>
                          <Text style={styles.actNameJa}>{act.nameJa}</Text>
                          <Text style={styles.actRole}>{act.role}</Text>
                        </View>
                        <View style={styles.actAmountBox}>
                          <Text style={styles.actAmount}>{act.amount}</Text>
                        </View>
                      </View>
                    ))}
                  </View>

                  {/* Age-Bracket Dosage Schedule (用法・用量) */}
                  <Text style={styles.medSubHeading}>Age-Bracket Dosage Schedule (用法・用量)</Text>
                  <View style={styles.clinicalTable}>
                    {product.medicineDetails.dosageRules.map((rule, idx) => (
                      <View
                        key={idx}
                        style={[
                          styles.dosageRow,
                          idx === product.medicineDetails!.dosageRules.length - 1 && { borderBottomWidth: 0 },
                        ]}
                      >
                        <Text style={styles.dosageAge}>{rule.ageGroup}</Text>
                        <View style={{ flex: 1.3, alignItems: 'flex-end' }}>
                          <Text
                            style={[
                              styles.dosageDose,
                              /do not/i.test(rule.dose) && { color: THEME.colors.danger },
                            ]}
                          >
                            {rule.dose}
                          </Text>
                          <Text style={styles.dosageFreq}>{rule.frequency}</Text>
                        </View>
                      </View>
                    ))}
                  </View>

                  <View style={styles.timingBox}>
                    <Ionicons name="time-outline" size={14} color="#0F766E" style={{ marginRight: 6, marginTop: 1 }} />
                    <Text style={styles.timingText}>{product.medicineDetails.timingNote}</Text>
                  </View>

                  {product.medicineDetails.customsNote ? (
                    <View style={styles.customsBox}>
                      <Ionicons name="airplane-outline" size={14} color="#1D4ED8" style={{ marginRight: 6, marginTop: 1 }} />
                      <Text style={styles.customsText}>
                        Travel / Customs: {product.medicineDetails.customsNote}
                      </Text>
                    </View>
                  ) : null}
                </View>
              )}

              {/* Interactive AI Pharmacist & Food Safety Q&A Card */}
              <View style={styles.pharmaQaBox}>
                <View style={styles.pharmaQaHeader}>
                  <View style={styles.pharmaQaTitleRow}>
                    <View style={styles.pharmaQaIcon}>
                      <Ionicons name="sparkles" size={14} color="#FFFFFF" />
                    </View>
                    <View>
                      <Text style={styles.pharmaQaTitle}>Ask AI Pharmacist</Text>
                      <Text style={styles.pharmaQaSub}>
                        Instant safety, dosage, allergen & customs answers
                      </Text>
                    </View>
                  </View>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.quickPromptsRow}
                >
                  {quickPharmaPrompts.map((prompt) => (
                    <TouchableOpacity
                      key={prompt}
                      style={styles.quickPromptChip}
                      onPress={() => handleAskPharmacist(prompt)}
                      disabled={pharmaLoading}
                    >
                      <Text style={styles.quickPromptText}>{prompt}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <View style={styles.qaInputRow}>
                  <TextInput
                    style={styles.qaInput}
                    value={pharmaQuestion}
                    onChangeText={setPharmaQuestion}
                    placeholder="Ask about child age, drowsiness, halal, or ingredients..."
                    placeholderTextColor={THEME.colors.textSubtle}
                    onSubmitEditing={() => handleAskPharmacist()}
                  />
                  <TouchableOpacity
                    style={[styles.qaSendBtn, pharmaLoading && { opacity: 0.6 }]}
                    onPress={() => handleAskPharmacist()}
                    disabled={pharmaLoading}
                  >
                    {pharmaLoading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Ionicons name="send" size={15} color="#FFFFFF" />
                    )}
                  </TouchableOpacity>
                </View>

                {pharmaReply && (
                  <View style={styles.qaReplyCard}>
                    {pharmaReply.safetyHighlights.length > 0 && (
                      <View style={styles.qaHighlightsRow}>
                        {pharmaReply.safetyHighlights.map((hl, i) => (
                          <View key={i} style={styles.qaHighlightPill}>
                            <Text style={styles.qaHighlightText}>{hl}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                    <Text style={styles.qaReplyAnswer}>{pharmaReply.answer}</Text>
                    <Text style={styles.qaDisclaimer}>{pharmaReply.disclaimer}</Text>
                  </View>
                )}

                {onOpenFullHealthChat && (
                  <TouchableOpacity
                    style={{
                      marginTop: 10,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      paddingVertical: 9,
                      borderRadius: 10,
                      backgroundColor: THEME.colors.primaryDark,
                      borderWidth: 1,
                      borderColor: THEME.colors.gold,
                    }}
                    onPress={() => onOpenFullHealthChat(product)}
                  >
                    <Ionicons name="chatbubbles-outline" size={15} color={THEME.colors.gold} />
                    <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                      Open Full AI Health Consultant Chat for {product.brand}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Compare With Your Home Country Product (with English + Nepali Toggle!) */}
              <View style={styles.compareCard}>
                <View style={styles.compareHeader}>
                  <View style={styles.compareTitleRow}>
                    <View style={styles.compareIconCircle}>
                      <Ionicons name="globe-outline" size={15} color={THEME.colors.royalDeep} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.compareTitle}>
                        {currentLanguage === 'ne'
                          ? 'आफ्नो देशको उत्पादनसँग तुलना गर्नुहोस्'
                          : 'Compare With Your Country’s Product'}
                      </Text>
                      <Text style={styles.compareSub}>
                        See familiar equivalents & differences in English or नेपाली
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Country Selector Pills */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.countryPillsRow}>
                  {COUNTRY_OPTIONS.map((c) => {
                    const selected = homeCountry === c.code;
                    return (
                      <TouchableOpacity
                        key={c.code}
                        style={[styles.countrySelectChip, selected && styles.countrySelectChipActive]}
                        onPress={() => onChangeHomeCountry(c.code)}
                      >
                        <Text style={{ fontSize: 13 }}>{c.flag}</Text>
                        <Text
                          style={[
                            styles.countrySelectText,
                            selected && { color: THEME.colors.goldLight },
                          ]}
                        >
                          {c.country}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Comparison Language Switcher: English / Nepali / Both */}
                <View style={styles.compareLangRow}>
                  <Text style={styles.compareLangLabel}>Read comparison in:</Text>
                  <View style={styles.compareLangPills}>
                    {(
                      [
                        { id: 'en', label: '🇺🇸 English' },
                        { id: 'ne', label: '🇳🇵 नेपाली' },
                        { id: 'both', label: 'Both (NE + EN)' },
                      ] as const
                    ).map((opt) => (
                      <TouchableOpacity
                        key={opt.id}
                        style={[
                          styles.compareLangPill,
                          compareDisplayLang === opt.id && styles.compareLangPillActive,
                        ]}
                        onPress={() => setCompareDisplayLang(opt.id)}
                      >
                        <Text
                          style={[
                            styles.compareLangPillText,
                            compareDisplayLang === opt.id && { color: '#FFFFFF' },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {loadingCompare ? (
                  <ActivityIndicator size="small" color={THEME.colors.primaryDark} style={{ marginVertical: 14 }} />
                ) : comparison ? (
                  <View>
                    {/* Side-by-Side Comparison Boxes */}
                    <View style={styles.vsRow}>
                      <View style={styles.vsBox}>
                        <Text style={styles.vsCountryTag}>🇯🇵 JAPAN</Text>
                        <Text style={styles.vsBrandName} numberOfLines={2}>
                          {product.brand}
                        </Text>
                        <Text style={styles.vsPriceMain}>¥{comparison.japanPriceJpy.toLocaleString()}</Text>
                        <Text style={styles.vsPriceSub}>≈ {comparison.japanPriceInHomeCurrency}</Text>
                      </View>

                      <View style={styles.vsBadge}>
                        <Text style={styles.vsBadgeText}>VS</Text>
                      </View>

                      <View style={[styles.vsBox, styles.vsBoxHome]}>
                        <View style={styles.vsHomeTop}>
                          <Text style={styles.vsCountryTag}>
                            {comparison.countryFlag} {comparison.countryName.toUpperCase()}
                          </Text>
                        </View>
                        <Text style={styles.vsBrandName} numberOfLines={3}>
                          {comparison.equivalentBrandsEn.join(' / ')}
                        </Text>
                        {comparison.equivalentBrandsLocal && comparison.equivalentBrandsLocal.length > 0 && (
                          <Text style={styles.vsLocalBrands} numberOfLines={1}>
                            {comparison.equivalentBrandsLocal.join(' · ')}
                          </Text>
                        )}
                        <Text style={styles.vsPriceSub}>Home Est: {comparison.estimatedHomePriceText}</Text>
                      </View>
                    </View>

                    <View style={styles.matchPillRow}>
                      <View style={styles.matchPill}>
                        <Ionicons name="checkmark-done" size={12} color={THEME.colors.royalDeep} style={{ marginRight: 4 }} />
                        <Text style={styles.matchPillText}>{comparison.matchLevel}</Text>
                      </View>
                    </View>

                    {/* English Comparison Details */}
                    {(compareDisplayLang === 'en' || compareDisplayLang === 'both') && (
                      <View style={styles.compareTextBlock}>
                        <Text style={styles.compareBlockTag}>🇺🇸 ENGLISH COMPARISON</Text>
                        <Text style={styles.compareSummary}>{comparison.summaryEn}</Text>
                        <Text style={styles.compareFormula}>
                          Formula / Match: {comparison.ingredientComparisonEn}
                        </Text>
                        {comparison.keyDifferencesEn.map((diff, i) => (
                          <Text key={i} style={styles.compareBullet}>• {diff}</Text>
                        ))}
                        <Text style={styles.compareTip}>💡 Tip: {comparison.travelerTipEn}</Text>
                      </View>
                    )}

                    {/* Nepali Comparison Details */}
                    {(compareDisplayLang === 'ne' || compareDisplayLang === 'both') && comparison.summaryNe && (
                      <View style={[styles.compareTextBlock, styles.compareTextBlockNe]}>
                        <Text style={styles.compareBlockTag}>🇳🇵 नेपाली तुलना (NEPALI)</Text>
                        <Text style={styles.compareSummary}>{comparison.summaryNe}</Text>
                        {comparison.ingredientComparisonNe ? (
                          <Text style={styles.compareFormula}>
                            तत्त्व तुलना: {comparison.ingredientComparisonNe}
                          </Text>
                        ) : null}
                        {(comparison.keyDifferencesNe || []).map((diff, i) => (
                          <Text key={i} style={styles.compareBullet}>• {diff}</Text>
                        ))}
                        {comparison.travelerTipNe ? (
                          <Text style={styles.compareTip}>💡 सुझाव: {comparison.travelerTipNe}</Text>
                        ) : null}
                      </View>
                    )}
                  </View>
                ) : null}
              </View>

              {/* Where to Buy Nearby — GPS Location Permission + Closest Japan Stores */}
              <View style={styles.nearbyStoreCard}>
                <View style={styles.nearbyHeaderRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8 }}>
                    <View style={styles.nearbyIconCircle}>
                      <Ionicons name="location" size={15} color="#FFFFFF" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.nearbyTitle}>
                        {currentLanguage === 'ne'
                          ? 'यो उत्पादन नजिकै कहाँ किन्ने?'
                          : 'Where to Buy This Product Nearby'}
                      </Text>
                      <Text style={styles.nearbySub}>
                        {userLocation.status === 'granted'
                          ? outsideJapanNotice
                            ? `GPS outside Japan · Showing ${nearbyAreaLabel}`
                            : `Live GPS · ${nearbyAreaLabel}`
                          : 'Allow location to get closest drugstore / shop directions'}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.nearbyGpsBtn,
                      userLocation.status === 'granted' && { backgroundColor: THEME.colors.greenDark },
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
                          size={12}
                          color={userLocation.status === 'granted' ? '#FFFFFF' : THEME.colors.royalDeep}
                          style={{ marginRight: 4 }}
                        />
                        <Text
                          style={[
                            styles.nearbyGpsBtnText,
                            userLocation.status === 'granted' && { color: '#FFFFFF' },
                          ]}
                        >
                          {userLocation.status === 'granted' ? 'GPS Active' : 'Allow Location'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>

                {userLocation.errorMessage ? (
                  <Text style={styles.nearbyErrText}>{userLocation.errorMessage}</Text>
                ) : null}

                {/* Japan Area Selector */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.nearbyCityRow}>
                  {JAPAN_CITIES.map((city) => {
                    const active = userLocation.selectedCityKey === city.id;
                    return (
                      <TouchableOpacity
                        key={city.id}
                        style={[styles.nearbyCityChip, active && styles.nearbyCityChipActive]}
                        onPress={() => onSelectJapanCity(city.id)}
                      >
                        <Text style={[styles.nearbyCityChipText, active && { color: '#FFFFFF' }]}>
                          {city.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {loadingStores ? (
                  <ActivityIndicator size="small" color={THEME.colors.primaryDark} style={{ marginVertical: 10 }} />
                ) : (
                  <View style={{ gap: 8 }}>
                    {nearbyStores.map((branch) => {
                      const branchCoupon = coupons.find((c) => c.storeId === branch.storeId);
                      return (
                        <View key={branch.id} style={styles.branchRow}>
                          <View style={{ flex: 1 }}>
                            <View style={styles.branchNameRow}>
                              <Text style={styles.branchChain}>{branch.chainNameEn}</Text>
                              <Text style={styles.branchDist}>
                                {branch.distanceKm} km · {branch.walkMinutes}m walk
                              </Text>
                            </View>
                            <Text style={styles.branchSub}>
                              {branch.branchNameEn} ({branch.branchNameJa})
                            </Text>
                            <Text style={styles.branchAddr} numberOfLines={1}>
                              {branch.addressEn} · {branch.hours}
                            </Text>
                            <View style={styles.branchBadges}>
                              {branch.taxFree && (
                                <View style={styles.branchBadgeTax}>
                                  <Text style={styles.branchBadgeTaxText}>Tax-Free 10%</Text>
                                </View>
                              )}
                              {branch.pharmacistOnDuty && (
                                <View style={styles.branchBadgePharm}>
                                  <Text style={styles.branchBadgePharmText}>Pharmacist</Text>
                                </View>
                              )}
                              {branchCoupon && (
                                <TouchableOpacity
                                  style={styles.branchBadgeCoupon}
                                  onPress={() => {
                                    onClose();
                                    onOpenStoreCoupon(branchCoupon);
                                  }}
                                >
                                  <Text style={styles.branchBadgeCouponText}>
                                    +{branchCoupon.maxExtraDiscountPercent}% Coupon →
                                  </Text>
                                </TouchableOpacity>
                              )}
                            </View>
                          </View>

                          <TouchableOpacity
                            style={styles.branchMapBtn}
                            onPress={() => void Linking.openURL(branch.googleMapsUrl)}
                          >
                            <Ionicons name="map" size={14} color={THEME.colors.goldLight} />
                            <Text style={styles.branchMapBtnText}>Directions</Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Applicable Store Coupons Right Inside the Product Page! */}
              {matchingCoupons.length > 0 && (
                <View style={styles.couponBox}>
                  <View style={styles.couponBoxHeader}>
                    <Ionicons name="ticket" size={16} color={THEME.colors.coral} style={{ marginRight: 6 }} />
                    <Text style={styles.couponBoxTitle}>Save on This Item with AI Pharma Coupons</Text>
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {matchingCoupons.slice(0, 4).map((cpn) => (
                      <TouchableOpacity
                        key={cpn.id}
                        style={[styles.inlineCouponChip, { borderLeftColor: cpn.brandColor }]}
                        onPress={() => {
                          onClose();
                          onOpenStoreCoupon(cpn);
                        }}
                      >
                        <Text style={styles.inlineCouponStore}>{cpn.storeNameEn}</Text>
                        <Text style={styles.inlineCouponOff}>
                          {cpn.taxFreePercent}% + {cpn.maxExtraDiscountPercent}% OFF →
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Attribute / Dietary Tags */}
              <View style={styles.tagsContainer}>
                {product.dietaryTags.map((tag, idx) => (
                  <View key={idx} style={styles.dietaryTag}>
                    <Ionicons name="checkmark-circle-outline" size={13} color={THEME.colors.greenDark} style={{ marginRight: 4 }} />
                    <Text style={styles.dietaryTagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Segmented Content Tabs */}
            <View style={styles.tabsContainer}>
              {(
                [
                  { id: 'overview', label: strings.overview },
                  { id: 'ingredients', label: strings.ingredients },
                  { id: 'instructions', label: strings.usage },
                  { id: 'reviews', label: `${strings.reviews} (${product.reviews.length})` },
                ] as const
              ).map((tab) => (
                <TouchableOpacity
                  key={tab.id}
                  style={[styles.tabButton, activeTab === tab.id && styles.tabButtonActive]}
                  onPress={() => setActiveTab(tab.id)}
                >
                  <Text style={[styles.tabText, activeTab === tab.id && styles.tabTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Tab 1: Product Info + Nutrition Facts Table */}
            {activeTab === 'overview' && (
              <View style={styles.tabContent}>
                <Text style={styles.sectionHeader}>Product Overview</Text>
                <Text style={styles.bodyParagraph}>{translation.description}</Text>

                {translation.keyFeatures.length > 0 && (
                  <>
                    <Text style={[styles.sectionHeader, { marginTop: 16 }]}>Key Selling Points</Text>
                    {translation.keyFeatures.map((feat, i) => (
                      <View key={i} style={styles.featureItem}>
                        <Ionicons name="checkmark-circle" size={16} color={THEME.colors.primary} style={{ marginRight: 8, marginTop: 2 }} />
                        <Text style={styles.featureText}>{feat}</Text>
                      </View>
                    ))}
                  </>
                )}

                {/* Nutrition Facts Table (栄養成分表示) for Food & Drinks */}
                {product.nutrition && (
                  <View style={styles.nutritionBox}>
                    <View style={styles.nutritionHeader}>
                      <Text style={styles.nutritionTitle}>Nutrition Facts (栄養成分表示)</Text>
                      <Text style={styles.nutritionServing}>Per {product.nutrition.servingSize}</Text>
                    </View>
                    <View style={styles.nutritionGrid}>
                      <View style={styles.nutCell}>
                        <Text style={styles.nutVal}>{product.nutrition.energyKcal}</Text>
                        <Text style={styles.nutLbl}>kcal</Text>
                      </View>
                      <View style={styles.nutCell}>
                        <Text style={styles.nutVal}>{product.nutrition.proteinG}g</Text>
                        <Text style={styles.nutLbl}>Protein</Text>
                      </View>
                      <View style={styles.nutCell}>
                        <Text style={styles.nutVal}>{product.nutrition.fatG}g</Text>
                        <Text style={styles.nutLbl}>Fat</Text>
                      </View>
                      <View style={styles.nutCell}>
                        <Text style={styles.nutVal}>{product.nutrition.carbsG}g</Text>
                        <Text style={styles.nutLbl}>Carbs</Text>
                      </View>
                      <View style={styles.nutCell}>
                        <Text style={styles.nutVal}>{product.nutrition.saltEquivalentG}g</Text>
                        <Text style={styles.nutLbl}>Salt</Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Tab 2: Ingredients (with Original Japanese Raw Label Toggle!) */}
            {activeTab === 'ingredients' && (
              <View style={styles.tabContent}>
                <View style={styles.ingHeaderRow}>
                  <Text style={styles.sectionHeader}>Ingredients / Materials</Text>
                  {product.ingredientsJa ? (
                    <TouchableOpacity
                      style={styles.jaToggleBtn}
                      onPress={() => setShowOriginalJaIngredients(!showOriginalJaIngredients)}
                    >
                      <Text style={styles.jaToggleText}>
                        {showOriginalJaIngredients ? 'Show Translated' : '原文 (日本語)'}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {showOriginalJaIngredients && product.ingredientsJa ? (
                  <View style={styles.rawJaBox}>
                    <Text style={styles.rawJaLabel}>Original Japanese Label (原材料名 / 全成分):</Text>
                    <Text style={styles.rawJaText}>{product.ingredientsJa}</Text>
                  </View>
                ) : (
                  <View style={styles.ingredientsList}>
                    {translation.ingredients.map((ing, i) => (
                      <View key={i} style={styles.ingredientRow}>
                        <View style={styles.bulletDot} />
                        <Text style={styles.ingredientText}>{ing}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* Tab 3: Usage & Precautions */}
            {activeTab === 'instructions' && (
              <View style={styles.tabContent}>
                <Text style={styles.sectionHeader}>How to Use / Directions</Text>
                <Text style={styles.bodyParagraph}>{translation.instructions}</Text>

                {translation.warnings && translation.warnings.length > 0 && (
                  <View style={styles.warningsBox}>
                    <Text style={styles.warningsTitle}>Safety & Precautions</Text>
                    {translation.warnings.map((warn, i) => (
                      <View key={i} style={styles.warningItem}>
                        <Ionicons name="alert-circle" size={16} color={THEME.colors.danger} style={{ marginRight: 6, marginTop: 2 }} />
                        <Text style={styles.warningText}>{warn}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* Tab 4: Reviews */}
            {activeTab === 'reviews' && (
              <View style={styles.tabContent}>
                <View style={styles.reviewsTopRow}>
                  <Text style={styles.sectionHeader}>Shopper Reviews</Text>
                  <TouchableOpacity
                    style={styles.writeReviewToggle}
                    onPress={() => setShowReviewForm(!showReviewForm)}
                  >
                    <Ionicons name={showReviewForm ? 'close' : 'create-outline'} size={14} color={THEME.colors.primaryDark} style={{ marginRight: 4 }} />
                    <Text style={styles.writeReviewToggleText}>
                      {showReviewForm ? 'Cancel' : strings.writeReview}
                    </Text>
                  </TouchableOpacity>
                </View>

                {showReviewForm && (
                  <View style={styles.reviewForm}>
                    <View style={styles.starPickerRow}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <TouchableOpacity key={star} onPress={() => setReviewRating(star)} style={{ padding: 4 }}>
                          <Ionicons name={star <= reviewRating ? 'star' : 'star-outline'} size={26} color={THEME.colors.gold} />
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TextInput
                      style={styles.formInput}
                      value={reviewAuthor}
                      onChangeText={setReviewAuthor}
                      placeholder="Your name"
                    />
                    {!userProfile && (
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                        {COUNTRY_OPTIONS.map((c, idx) => (
                          <TouchableOpacity
                            key={c.country}
                            style={[styles.countryChip, reviewCountryIdx === idx && styles.countryChipSelected]}
                            onPress={() => setReviewCountryIdx(idx)}
                          >
                            <Text style={{ fontSize: 12 }}>{c.flag} </Text>
                            <Text style={[styles.countryChipText, reviewCountryIdx === idx && { color: '#FFFFFF' }]}>
                              {c.country}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    )}
                    <TextInput
                      style={[styles.formInput, { minHeight: 68, textAlignVertical: 'top' }]}
                      multiline
                      value={reviewComment}
                      onChangeText={setReviewComment}
                      placeholder="Write your honest review (+15 AI Pharma Points)..."
                    />
                    <TouchableOpacity style={styles.submitReviewBtn} onPress={handlePostReview} disabled={submittingReview}>
                      {submittingReview ? (
                        <ActivityIndicator color="#FFFFFF" size="small" />
                      ) : (
                        <Text style={styles.submitReviewBtnText}>Post Review</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}

                {product.reviews.map((rev) => (
                  <View key={rev.id} style={styles.reviewCard}>
                    <View style={styles.reviewHeader}>
                      <View style={styles.reviewerInfo}>
                        <Text style={styles.reviewerFlag}>{rev.countryFlag}</Text>
                        <Text style={styles.reviewerName}>
                          {rev.author} ({rev.country})
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row' }}>
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Ionicons key={i} name="star" size={13} color={THEME.colors.gold} />
                        ))}
                      </View>
                    </View>
                    <Text style={styles.reviewComment}>"{rev.comment}"</Text>
                    <Text style={styles.reviewDate}>{rev.date}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={{ height: 110 }} />
          </ScrollView>

          {/* Sticky Bottom Action Bar: Want to Buy (Shopping List) + Payke Chat Buy */}
          <View style={styles.bottomBar}>
            <TouchableOpacity
              style={[styles.listActionBtn, isInShoppingList && styles.listActionBtnActive]}
              onPress={() => onToggleShoppingList(product)}
              activeOpacity={0.85}
            >
              <Ionicons
                name={isInShoppingList ? 'checkbox' : 'add-circle-outline'}
                size={18}
                color={isInShoppingList ? '#FFFFFF' : THEME.colors.primaryDark}
                style={{ marginRight: 6 }}
              />
              <Text style={[styles.listActionText, isInShoppingList && { color: '#FFFFFF' }]}>
                {isInShoppingList ? strings.inShoppingList : strings.wantToBuy}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.proxyButton}
              onPress={() => onAddToProxyCart(product)}
              activeOpacity={0.85}
            >
              <Ionicons name="chatbubble-ellipses-outline" size={17} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.proxyButtonText}>{strings.proxyBuy}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: { flex: 1, backgroundColor: THEME.colors.overlay, justifyContent: 'flex-end' },
  sheetContainer: { height: '93%', backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: THEME.spacing.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
  },
  headerIconButton: { padding: 8 },
  headerRightActions: { flexDirection: 'row', alignItems: 'center' },
  barcodePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.borderRadius.round,
  },
  barcodeText: { fontSize: 12, fontWeight: '700', color: THEME.colors.primaryDark },
  langBarWrap: { backgroundColor: '#F8FAFC', borderBottomWidth: 1, borderBottomColor: THEME.colors.borderLight },
  langTabBar: { flexDirection: 'row', paddingHorizontal: THEME.spacing.md, paddingVertical: 8, gap: 6, alignItems: 'center' },
  langChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  langChipSelected: { backgroundColor: THEME.colors.primary, borderColor: THEME.colors.primary },
  langChipFlag: { fontSize: 12, marginRight: 4 },
  langChipText: { fontSize: 11, fontWeight: '700', color: THEME.colors.textMuted },
  langChipTextSelected: { color: '#FFFFFF' },
  scrollContent: { flex: 1 },
  personalAllergyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.danger,
    paddingHorizontal: THEME.spacing.lg,
    paddingVertical: 12,
  },
  personalAllergyTitle: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  personalAllergyBody: { color: '#FEE2E2', fontSize: 12, marginTop: 2 },
  studioImageBox: {
    position: 'relative',
    width: '100%',
    height: 230,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  productImage: { width: '100%', height: '100%' },
  rankBadge: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.primaryDark,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.borderRadius.round,
  },
  rankBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  scanBadge: {
    position: 'absolute',
    bottom: 10,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: THEME.borderRadius.round,
  },
  scanBadgeText: { color: '#9A3412', fontSize: 10, fontWeight: '800' },
  metaSection: { padding: THEME.spacing.lg },
  brandName: { fontSize: 12, fontWeight: '800', color: THEME.colors.primaryDark, textTransform: 'uppercase', marginBottom: 4 },
  translatedTitle: { fontSize: 18, fontWeight: '800', color: THEME.colors.textMain, lineHeight: 25, marginBottom: 4 },
  japaneseTitle: { fontSize: 13, color: THEME.colors.textMuted, marginBottom: 12 },
  englishCompanionBox: {
    backgroundColor: THEME.colors.primaryLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#C7D2FE',
    padding: 10,
    marginBottom: 12,
  },
  englishCompanionToggle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  englishCompanionBadge: { fontSize: 11, fontWeight: '800', color: THEME.colors.primaryDark },
  englishCompanionAction: { fontSize: 11, fontWeight: '700', color: THEME.colors.primary },
  englishCompanionTitle: { fontSize: 13, fontWeight: '800', color: THEME.colors.textMain, marginBottom: 2 },
  englishCompanionDesc: { fontSize: 11, color: THEME.colors.textMuted, lineHeight: 16 },
  compareCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: THEME.colors.gold,
    padding: 13,
    marginBottom: 14,
    ...THEME.shadows.card,
  },
  compareHeader: { marginBottom: 8 },
  compareTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  compareIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: THEME.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compareTitle: { fontSize: 14, fontWeight: '900', color: THEME.colors.primaryDark },
  compareSub: { fontSize: 10, color: THEME.colors.textMuted, fontWeight: '600' },
  countryPillsRow: { gap: 6, paddingBottom: 8 },
  countrySelectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.colors.background,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  countrySelectChipActive: {
    backgroundColor: THEME.colors.primaryDark,
    borderColor: THEME.colors.gold,
  },
  countrySelectText: { fontSize: 11, fontWeight: '700', color: THEME.colors.textMain },
  compareLangRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.borderLight,
  },
  compareLangLabel: { fontSize: 10, fontWeight: '700', color: THEME.colors.textMuted },
  compareLangPills: { flexDirection: 'row', gap: 5 },
  compareLangPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: THEME.colors.background,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  compareLangPillActive: { backgroundColor: THEME.colors.primaryDark, borderColor: THEME.colors.primaryDark },
  compareLangPillText: { fontSize: 10, fontWeight: '800', color: THEME.colors.textMain },
  vsRow: { flexDirection: 'row', alignItems: 'stretch', gap: 6, marginBottom: 8 },
  vsBox: {
    flex: 1,
    backgroundColor: THEME.colors.primaryLight,
    borderRadius: 10,
    padding: 9,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  vsBoxHome: { backgroundColor: THEME.colors.goldLight, borderColor: THEME.colors.gold },
  vsHomeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  vsCountryTag: { fontSize: 9, fontWeight: '900', color: THEME.colors.primaryDark, marginBottom: 3 },
  vsBrandName: { fontSize: 12, fontWeight: '800', color: THEME.colors.textMain, lineHeight: 16 },
  vsLocalBrands: { fontSize: 10, color: THEME.colors.goldDark, fontWeight: '700', marginTop: 2 },
  vsPriceMain: { fontSize: 14, fontWeight: '900', color: THEME.colors.primaryDark, marginTop: 4 },
  vsPriceSub: { fontSize: 10, fontWeight: '700', color: THEME.colors.textMuted, marginTop: 2 },
  vsBadge: {
    alignSelf: 'center',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: THEME.colors.primaryDark,
    borderWidth: 1.5,
    borderColor: THEME.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsBadgeText: { color: THEME.colors.goldLight, fontSize: 9, fontWeight: '900' },
  matchPillRow: { flexDirection: 'row', marginBottom: 8 },
  matchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.gold,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  matchPillText: { fontSize: 10, fontWeight: '900', color: THEME.colors.royalDeep },
  compareTextBlock: {
    backgroundColor: THEME.colors.background,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: THEME.colors.borderLight,
  },
  compareTextBlockNe: { backgroundColor: '#FDFBF4', borderColor: '#E8DCB4' },
  compareBlockTag: { fontSize: 9, fontWeight: '900', color: THEME.colors.primaryDark, marginBottom: 4, letterSpacing: 0.4 },
  compareSummary: { fontSize: 12, color: THEME.colors.textMain, fontWeight: '700', lineHeight: 18, marginBottom: 5 },
  compareFormula: { fontSize: 11, color: THEME.colors.greenDark, fontWeight: '700', lineHeight: 16, marginBottom: 5 },
  compareBullet: { fontSize: 11, color: THEME.colors.textMain, lineHeight: 17, marginBottom: 2 },
  compareTip: { fontSize: 11, color: THEME.colors.primary, fontWeight: '700', marginTop: 4, lineHeight: 16 },
  nearbyStoreCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
    padding: 13,
    marginBottom: 14,
    ...THEME.shadows.card,
  },
  nearbyHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 },
  nearbyIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: THEME.colors.primaryDark,
    borderWidth: 1,
    borderColor: THEME.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nearbyTitle: { fontSize: 13, fontWeight: '900', color: THEME.colors.primaryDark },
  nearbySub: { fontSize: 10, color: THEME.colors.textMuted },
  nearbyGpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: THEME.borderRadius.round,
  },
  nearbyGpsBtnText: { fontSize: 10, fontWeight: '900', color: THEME.colors.royalDeep },
  nearbyErrText: { fontSize: 10, color: THEME.colors.coral, marginBottom: 6, fontWeight: '600' },
  nearbyCityRow: { gap: 6, paddingBottom: 10 },
  nearbyCityChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: THEME.colors.background,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  nearbyCityChipActive: { backgroundColor: THEME.colors.primaryDark, borderColor: THEME.colors.primaryDark },
  nearbyCityChipText: { fontSize: 10, fontWeight: '700', color: THEME.colors.textMain },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.colors.background,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: THEME.colors.borderLight,
  },
  branchNameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  branchChain: { fontSize: 12, fontWeight: '900', color: THEME.colors.primaryDark },
  branchDist: { fontSize: 10, fontWeight: '800', color: THEME.colors.greenDark },
  branchSub: { fontSize: 11, fontWeight: '700', color: THEME.colors.textMain, marginTop: 1 },
  branchAddr: { fontSize: 10, color: THEME.colors.textMuted, marginTop: 1 },
  branchBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 5 },
  branchBadgeTax: { backgroundColor: THEME.colors.goldLight, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  branchBadgeTaxText: { fontSize: 9, fontWeight: '800', color: THEME.colors.goldDark },
  branchBadgePharm: { backgroundColor: '#DCFCE7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  branchBadgePharmText: { fontSize: 9, fontWeight: '800', color: '#166534' },
  branchBadgeCoupon: { backgroundColor: THEME.colors.coral, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  branchBadgeCouponText: { fontSize: 9, fontWeight: '800', color: '#FFFFFF' },
  branchMapBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.primaryDark,
    borderWidth: 1,
    borderColor: THEME.colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 2,
  },
  branchMapBtnText: { fontSize: 9, fontWeight: '800', color: THEME.colors.goldLight },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  priceJpy: { fontSize: 22, fontWeight: '900', color: THEME.colors.textMain },
  priceEstimate: { fontSize: 11, color: THEME.colors.textMuted, marginTop: 2 },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  ratingScore: { fontSize: 15, fontWeight: '800', color: '#92400E', marginRight: 3 },
  reviewCount: { fontSize: 11, color: '#B45309' },
  specTable: {
    backgroundColor: THEME.colors.background,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.colors.borderLight,
  },
  specRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, gap: 12 },
  specKey: { fontSize: 11, fontWeight: '700', color: THEME.colors.textMuted },
  specVal: { flex: 1, textAlign: 'right', fontSize: 11, fontWeight: '700', color: THEME.colors.textMain },
  allergenMatrixBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 14,
  },
  allergenMatrixHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  allergenMatrixTitle: { fontSize: 12, fontWeight: '800', color: THEME.colors.textMain },
  allergenCleanPill: { backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  allergenCleanText: { fontSize: 10, fontWeight: '800', color: '#166534' },
  allergenWarnPill: { backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  allergenWarnText: { fontSize: 10, fontWeight: '800', color: '#92400E' },
  allergenIconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  allergenIconTile: {
    width: '23.2%',
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#EEF2F6',
  },
  allergenIconTilePresent: { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' },
  allergenIconTileDanger: { backgroundColor: THEME.colors.danger, borderColor: THEME.colors.danger },
  matrixEmoji: { fontSize: 17, marginBottom: 2 },
  matrixLabel: { fontSize: 9, fontWeight: '600', color: THEME.colors.textSubtle },
  expandAllergensBtn: { marginTop: 10, paddingVertical: 6, alignItems: 'center', borderTopWidth: 1, borderTopColor: THEME.colors.borderLight },
  expandAllergensText: { fontSize: 11, fontWeight: '800', color: THEME.colors.primaryDark },
  medPanel: {
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#86EFAC',
    padding: 13,
    marginBottom: 14,
  },
  medPanelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  medClassBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.greenDark,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  medClassText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  safetyFlagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  safetyFlagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  safetyFlagText: { fontSize: 10, fontWeight: '800', color: '#1E3A8A' },
  medSubHeading: { fontSize: 12, fontWeight: '800', color: '#065F46', marginBottom: 6, marginTop: 4 },
  indicationWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginBottom: 10 },
  indicationChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  indicationChipText: { fontSize: 11, fontWeight: '700', color: '#14532D' },
  clinicalTable: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  clinicalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ECFDF5',
    gap: 8,
  },
  actNameEn: { fontSize: 12, fontWeight: '800', color: THEME.colors.textMain },
  actNameJa: { fontSize: 10, color: '#047857', fontWeight: '600' },
  actRole: { fontSize: 10, color: THEME.colors.textMuted, marginTop: 1 },
  actAmountBox: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    maxWidth: 110,
  },
  actAmount: { fontSize: 10, fontWeight: '800', color: '#065F46', textAlign: 'right' },
  dosageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#ECFDF5',
    gap: 8,
  },
  dosageAge: { flex: 1, fontSize: 11, fontWeight: '800', color: THEME.colors.textMain },
  dosageDose: { fontSize: 11, fontWeight: '800', color: '#065F46', textAlign: 'right' },
  dosageFreq: { fontSize: 10, color: THEME.colors.textMuted, textAlign: 'right' },
  timingBox: {
    flexDirection: 'row',
    backgroundColor: '#CCFBF1',
    borderRadius: 8,
    padding: 8,
    marginBottom: 6,
  },
  timingText: { flex: 1, fontSize: 11, color: '#115E59', fontWeight: '600', lineHeight: 16 },
  customsBox: {
    flexDirection: 'row',
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    padding: 8,
  },
  customsText: { flex: 1, fontSize: 11, color: '#1E40AF', fontWeight: '600', lineHeight: 16 },
  pharmaQaBox: {
    backgroundColor: '#F3F5FD',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: THEME.colors.gold,
    padding: 12,
    marginBottom: 14,
  },
  pharmaQaHeader: { marginBottom: 8 },
  pharmaQaTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pharmaQaIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: THEME.colors.primaryDark,
    borderWidth: 1,
    borderColor: THEME.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pharmaQaTitle: { fontSize: 13, fontWeight: '900', color: THEME.colors.primaryDark },
  pharmaQaSub: { fontSize: 10, color: THEME.colors.primary, fontWeight: '600' },
  quickPromptsRow: { gap: 6, paddingBottom: 8 },
  quickPromptChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  quickPromptText: { fontSize: 11, fontWeight: '700', color: THEME.colors.primaryDark },
  qaInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qaInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    color: THEME.colors.textMain,
  },
  qaSendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.colors.primaryDark,
    borderWidth: 1,
    borderColor: THEME.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qaReplyCard: {
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  qaHighlightsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginBottom: 6 },
  qaHighlightPill: {
    backgroundColor: THEME.colors.goldLight,
    borderWidth: 1,
    borderColor: THEME.colors.gold,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  qaHighlightText: { fontSize: 10, fontWeight: '800', color: THEME.colors.primaryDark },
  qaReplyAnswer: { fontSize: 12, color: THEME.colors.textMain, lineHeight: 18, fontWeight: '600' },
  qaDisclaimer: { fontSize: 9, color: THEME.colors.textSubtle, marginTop: 6, fontStyle: 'italic' },
  couponBox: {
    backgroundColor: THEME.colors.coralLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E9C5DC',
    padding: 12,
    marginBottom: 14,
  },
  couponBoxHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  couponBoxTitle: { fontSize: 12, fontWeight: '800', color: THEME.colors.coral },
  inlineCouponChip: {
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 4,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#E9C5DC',
  },
  inlineCouponStore: { fontSize: 11, fontWeight: '800', color: THEME.colors.textMain },
  inlineCouponOff: { fontSize: 11, fontWeight: '900', color: THEME.colors.coral, marginTop: 1 },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dietaryTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  dietaryTagText: { fontSize: 11, fontWeight: '600', color: '#065F46' },
  tabsContainer: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: THEME.colors.border, justifyContent: 'space-around' },
  tabButton: { paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent', paddingHorizontal: 6 },
  tabButtonActive: { borderBottomColor: THEME.colors.primary },
  tabText: { fontSize: 12, fontWeight: '600', color: THEME.colors.textMuted },
  tabTextActive: { color: THEME.colors.primaryDark, fontWeight: '800' },
  tabContent: { padding: THEME.spacing.lg },
  sectionHeader: { fontSize: 15, fontWeight: '800', color: THEME.colors.textMain, marginBottom: 8 },
  bodyParagraph: { fontSize: 14, color: THEME.colors.textMain, lineHeight: 22 },
  featureItem: { flexDirection: 'row', marginBottom: 8 },
  featureText: { flex: 1, fontSize: 13, color: THEME.colors.textMain, lineHeight: 20 },
  nutritionBox: {
    marginTop: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  nutritionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  nutritionTitle: { fontSize: 13, fontWeight: '800', color: THEME.colors.textMain },
  nutritionServing: { fontSize: 11, color: THEME.colors.textMuted, fontWeight: '600' },
  nutritionGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  nutCell: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 8, paddingVertical: 8, alignItems: 'center', borderWidth: 1, borderColor: THEME.colors.borderLight },
  nutVal: { fontSize: 13, fontWeight: '900', color: THEME.colors.textMain },
  nutLbl: { fontSize: 9, color: THEME.colors.textMuted, marginTop: 2 },
  ingHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  jaToggleBtn: { backgroundColor: THEME.colors.primaryLight, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  jaToggleText: { fontSize: 11, fontWeight: '800', color: THEME.colors.primaryDark },
  rawJaBox: { backgroundColor: '#F8FAFC', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: THEME.colors.border },
  rawJaLabel: { fontSize: 11, fontWeight: '800', color: THEME.colors.primaryDark, marginBottom: 6 },
  rawJaText: { fontSize: 13, color: THEME.colors.textMain, lineHeight: 21 },
  ingredientsList: { backgroundColor: THEME.colors.background, borderRadius: 12, padding: 12 },
  ingredientRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: THEME.colors.borderLight },
  bulletDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: THEME.colors.primary, marginRight: 10 },
  ingredientText: { flex: 1, fontSize: 13, color: THEME.colors.textMain },
  warningsBox: { marginTop: 16, backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1, borderRadius: 12, padding: 12 },
  warningsTitle: { fontSize: 13, fontWeight: '800', color: '#991B1B', marginBottom: 8 },
  warningItem: { flexDirection: 'row', marginBottom: 6 },
  warningText: { flex: 1, fontSize: 12, color: '#B91C1C', lineHeight: 18 },
  reviewsTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  writeReviewToggle: { flexDirection: 'row', alignItems: 'center', backgroundColor: THEME.colors.primaryLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: THEME.borderRadius.round },
  writeReviewToggleText: { fontSize: 12, fontWeight: '700', color: THEME.colors.primaryDark },
  reviewForm: { backgroundColor: THEME.colors.background, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: THEME.colors.border, marginBottom: 12 },
  starPickerRow: { flexDirection: 'row', marginBottom: 8 },
  formInput: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: THEME.colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, color: THEME.colors.textMain, marginBottom: 8 },
  countryChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: THEME.colors.border, marginRight: 6 },
  countryChipSelected: { backgroundColor: THEME.colors.primary, borderColor: THEME.colors.primary },
  countryChipText: { fontSize: 11, fontWeight: '600', color: THEME.colors.textMain },
  submitReviewBtn: { backgroundColor: THEME.colors.primary, paddingVertical: 11, borderRadius: THEME.borderRadius.round, alignItems: 'center' },
  submitReviewBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  reviewCard: { backgroundColor: THEME.colors.background, borderRadius: 12, padding: 12, marginBottom: 8 },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  reviewerInfo: { flexDirection: 'row', alignItems: 'center' },
  reviewerFlag: { fontSize: 14, marginRight: 6 },
  reviewerName: { fontSize: 12, fontWeight: '700', color: THEME.colors.textMain },
  reviewComment: { fontSize: 13, color: THEME.colors.textMain, lineHeight: 19, fontStyle: 'italic', marginBottom: 4 },
  reviewDate: { fontSize: 10, color: THEME.colors.textSubtle },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: THEME.spacing.md,
    paddingVertical: 12,
    paddingBottom: 24,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
    gap: 10,
  },
  listActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: THEME.borderRadius.round,
    backgroundColor: THEME.colors.primaryLight,
    borderWidth: 1.5,
    borderColor: THEME.colors.primary,
  },
  listActionBtnActive: { backgroundColor: THEME.colors.greenDark, borderColor: THEME.colors.greenDark },
  listActionText: { fontSize: 13, fontWeight: '800', color: THEME.colors.primaryDark },
  proxyButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: THEME.colors.primaryDark,
    borderWidth: 1.5,
    borderColor: THEME.colors.gold,
    paddingVertical: 13,
    borderRadius: THEME.borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proxyButtonText: { color: THEME.colors.goldLight, fontSize: 13, fontWeight: '900' },
});
