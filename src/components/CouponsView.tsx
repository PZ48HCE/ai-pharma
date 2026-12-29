import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../styles/theme';
import { StoreCoupon, SupportedLanguage } from '../types/product';

interface CouponsViewProps {
  currentLanguage: SupportedLanguage;
  coupons: StoreCoupon[];
  onRedeemCoupon: (couponId: string) => Promise<void>;
  onOpenTaxFreeCalculator?: () => void;
  externalSelectedCoupon?: StoreCoupon | null;
  onClearExternalCoupon?: () => void;
}

// Deterministic visual Code-128 style bar pattern for authentic cashier screen
function buildBarcodeBars(value: string): number[] {
  const bars: number[] = [3, 1, 2, 1, 3];
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    bars.push((code % 3) + 1, ((code >> 1) % 2) + 1, ((code >> 2) % 3) + 1, 1);
  }
  bars.push(2, 1, 3, 1, 2);
  return bars;
}

export const CouponLiveModal: React.FC<{
  coupon: StoreCoupon | null;
  visible: boolean;
  currentLanguage: SupportedLanguage;
  onClose: () => void;
  onRedeemCoupon: (couponId: string) => Promise<void>;
}> = ({ coupon, visible, currentLanguage, onClose, onRedeemCoupon }) => {
  const [liveTime, setLiveTime] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [markedUsed, setMarkedUsed] = useState(false);

  useEffect(() => {
    setMarkedUsed(false);
    if (!visible) return;
    const updateClock = () => {
      const now = new Date();
      setLiveTime(
        now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) +
          ' JST'
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, [visible, coupon?.id]);

  if (!coupon) return null;
  const trans = coupon.translations[currentLanguage] || coupon.translations.en;
  const bars = buildBarcodeBars(coupon.barcodeValue);

  const handleMarkUsed = async () => {
    setRedeeming(true);
    try {
      await onRedeemCoupon(coupon.id);
      setMarkedUsed(true);
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          {/* Store Brand Banner */}
          <View style={[styles.modalBanner, { backgroundColor: coupon.brandColor }]}>
            <View style={styles.modalBannerTop}>
              <View style={styles.liveClockPill}>
                <View style={styles.livePulseDot} />
                <Text style={styles.liveClockText}>LIVE · {liveTime}</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalStoreEn}>{coupon.storeNameEn}</Text>
            <Text style={styles.modalStoreJa}>{coupon.storeNameJa}</Text>
            <View style={styles.modalDiscountChip}>
              <Text style={styles.modalDiscountText}>{coupon.headlineDiscount}</Text>
            </View>
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: THEME.spacing.lg, paddingBottom: 48 }}>
            <Text style={styles.modalTitle}>{trans?.title || coupon.storeNameEn}</Text>
            <Text style={styles.modalSub}>{trans?.howToUse}</Text>

            {/* Cashier Live Barcode Card */}
            <View style={styles.barcodeCard}>
              <Text style={styles.noScreenshotTag}>SHOW LIVE SCREEN AT REGISTER · NO SCREENSHOTS</Text>
              <View style={styles.barcodeGraphic}>
                {bars.map((w, idx) => (
                  <View
                    key={idx}
                    style={{
                      width: w * 2,
                      height: 76,
                      backgroundColor: idx % 2 === 0 ? '#0F172A' : '#FFFFFF',
                    }}
                  />
                ))}
              </View>
              <Text style={styles.barcodeDigits}>{coupon.barcodeValue.split('').join(' ')}</Text>
              <Text style={styles.validUntil}>Valid until {coupon.validUntil}</Text>
            </View>

            {/* Bilingual Japanese Staff Note */}
            <View style={styles.cashierNoteBox}>
              <View style={styles.cashierNoteHeader}>
                <Ionicons name="chatbubble-ellipses" size={16} color={THEME.colors.primaryDark} />
                <Text style={styles.cashierNoteLabel}>Show to Store Clerk (レジ担当者様へ)</Text>
              </View>
              <Text style={styles.cashierNoteJa}>{coupon.cashierNoteJa}</Text>
            </View>

            {/* Discount Tiers */}
            <Text style={styles.sectionHeader}>Discount Tiers</Text>
            {coupon.tiers.map((tier, idx) => (
              <View key={idx} style={styles.tierRow}>
                <View style={styles.tierBadge}>
                  <Text style={styles.tierBadgeText}>+{tier.extraDiscountPercent}%</Text>
                </View>
                <Text style={styles.tierText}>{tier.label}</Text>
              </View>
            ))}

            {/* Terms */}
            <Text style={[styles.sectionHeader, { marginTop: 14 }]}>Eligibility & Terms</Text>
            {coupon.terms.map((term, idx) => (
              <Text key={idx} style={styles.termLine}>• {term}</Text>
            ))}

            <TouchableOpacity
              style={[styles.redeemBtn, markedUsed && { backgroundColor: THEME.colors.greenDark }]}
              onPress={handleMarkUsed}
              disabled={redeeming || markedUsed}
            >
              {redeeming ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Ionicons
                    name={markedUsed ? 'checkmark-circle' : 'gift-outline'}
                    size={18}
                    color="#FFFFFF"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.redeemBtnText}>
                    {markedUsed
                      ? 'Coupon Marked Used (+20 AI Pharma Points!)'
                      : 'Mark Coupon Used at Checkout (+20 pts)'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export const CouponsView: React.FC<CouponsViewProps> = ({
  currentLanguage,
  coupons,
  onRedeemCoupon,
  onOpenTaxFreeCalculator,
  externalSelectedCoupon,
  onClearExternalCoupon,
}) => {
  const [filter, setFilter] = useState<'all' | 'discount' | 'drugstore' | 'electronics' | 'department'>('all');
  const [selectedCoupon, setSelectedCoupon] = useState<StoreCoupon | null>(null);

  const activeCoupon = externalSelectedCoupon || selectedCoupon;

  const filtered = coupons.filter((c) => filter === 'all' || c.storeCategory === filter);

  return (
    <View style={styles.container}>
      {/* Top Info Banner */}
      <View style={styles.topBanner}>
        <Ionicons name="ticket" size={22} color="#FFFFFF" style={{ marginRight: 10 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.topBannerTitle}>Japan Tax-Free + Extra Discount Coupons</Text>
          <Text style={styles.topBannerSub}>
            Stack 10% Tax-Free with up to 8% extra OFF across 10 major Japanese store chains.
          </Text>
        </View>
        {onOpenTaxFreeCalculator && (
          <TouchableOpacity style={styles.calcChip} onPress={onOpenTaxFreeCalculator}>
            <Ionicons name="calculator-outline" size={16} color={THEME.colors.coral} />
            <Text style={styles.calcChipText}>Calc</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Store Category Filter */}
      <View style={styles.filterWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterBar}>
          {(
            [
              { id: 'all', label: `All (${coupons.length})` },
              { id: 'discount', label: 'Don Quijote' },
              { id: 'drugstore', label: 'Drugstores' },
              { id: 'electronics', label: 'Electronics' },
              { id: 'department', label: 'Sports & Duty-Free' },
            ] as const
          ).map((f) => (
            <TouchableOpacity
              key={f.id}
              style={[styles.filterPill, filter === f.id && styles.filterPillActive]}
              onPress={() => setFilter(f.id)}
            >
              <Text style={[styles.filterPillText, filter === f.id && styles.filterPillTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
        {filtered.map((coupon) => {
          const trans = coupon.translations[currentLanguage] || coupon.translations.en;
          return (
            <TouchableOpacity
              key={coupon.id}
              style={styles.couponCard}
              onPress={() => setSelectedCoupon(coupon)}
              activeOpacity={0.85}
            >
              <View style={[styles.couponLeftStripe, { backgroundColor: coupon.brandColor }]}>
                <Text style={styles.stripeBadge}>{coupon.badgeText}</Text>
                <Text style={styles.stripePercent}>
                  {coupon.taxFreePercent}%+{coupon.maxExtraDiscountPercent}%
                </Text>
                <Text style={styles.stripeOff}>MAX OFF</Text>
              </View>

              <View style={styles.couponBody}>
                <View style={styles.storeRow}>
                  <Text style={styles.storeNameEn}>{coupon.storeNameEn}</Text>
                  <Text style={styles.storeNameJa}>{coupon.storeNameJa}</Text>
                </View>
                <Text style={styles.couponTitle} numberOfLines={2}>
                  {trans?.title || coupon.headlineDiscount}
                </Text>
                <Text style={styles.couponSub} numberOfLines={2}>
                  {trans?.subtitle}
                </Text>
                <View style={styles.couponFooter}>
                  <Text style={styles.redemptionText}>
                    {coupon.redemptionCount.toLocaleString()} travelers used
                  </Text>
                  <View style={styles.usePill}>
                    <Text style={styles.usePillText}>Show Barcode</Text>
                    <Ionicons name="chevron-forward" size={13} color="#FFFFFF" />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
        <View style={{ height: 32 }} />
      </ScrollView>

      <CouponLiveModal
        coupon={activeCoupon}
        visible={Boolean(activeCoupon)}
        currentLanguage={currentLanguage}
        onClose={() => {
          setSelectedCoupon(null);
          onClearExternalCoupon?.();
        }}
        onRedeemCoupon={onRedeemCoupon}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.background },
  topBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.coral,
    paddingHorizontal: THEME.spacing.lg,
    paddingVertical: 14,
  },
  topBannerTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  topBannerSub: { color: 'rgba(255,255,255,0.92)', fontSize: 11, lineHeight: 16, marginTop: 2 },
  calcChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: THEME.borderRadius.round,
    marginLeft: 8,
  },
  calcChipText: { color: THEME.colors.coral, fontSize: 11, fontWeight: '900' },
  filterWrap: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  filterBar: { flexDirection: 'row', paddingHorizontal: THEME.spacing.lg, paddingVertical: 10, gap: 8 },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: THEME.borderRadius.round,
    backgroundColor: THEME.colors.background,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  filterPillActive: { backgroundColor: THEME.colors.primary, borderColor: THEME.colors.primary },
  filterPillText: { fontSize: 12, fontWeight: '700', color: THEME.colors.textMuted },
  filterPillTextActive: { color: '#FFFFFF' },
  listContent: { padding: THEME.spacing.lg },
  couponCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.lg,
    overflow: 'hidden',
    marginBottom: THEME.spacing.md,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    ...THEME.shadows.card,
  },
  couponLeftStripe: {
    width: 92,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripeBadge: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 8,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 4,
  },
  stripePercent: { color: '#FFFFFF', fontSize: 19, fontWeight: '900' },
  stripeOff: { color: '#FFFFFF', fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  couponBody: { flex: 1, padding: 12 },
  storeRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginBottom: 2 },
  storeNameEn: { fontSize: 14, fontWeight: '800', color: THEME.colors.textMain },
  storeNameJa: { fontSize: 11, color: THEME.colors.textMuted },
  couponTitle: { fontSize: 12, fontWeight: '700', color: THEME.colors.coral, marginBottom: 3 },
  couponSub: { fontSize: 11, color: THEME.colors.textMuted, lineHeight: 16, marginBottom: 10 },
  couponFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  redemptionText: { fontSize: 10, color: THEME.colors.textSubtle, fontWeight: '600' },
  usePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.borderRadius.round,
    gap: 2,
  },
  usePillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: THEME.colors.overlay, justifyContent: 'flex-end' },
  modalSheet: {
    height: '90%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  modalBanner: { padding: THEME.spacing.lg, paddingBottom: 20 },
  modalBannerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  liveClockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.borderRadius.round,
  },
  livePulseDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#4ADE80', marginRight: 6 },
  liveClockText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  modalCloseBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.25)', alignItems: 'center', justifyContent: 'center' },
  modalStoreEn: { color: '#FFFFFF', fontSize: 22, fontWeight: '900' },
  modalStoreJa: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginBottom: 10 },
  modalDiscountChip: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8 },
  modalDiscountText: { fontSize: 12, fontWeight: '900', color: THEME.colors.textMain },
  modalTitle: { fontSize: 16, fontWeight: '800', color: THEME.colors.textMain, marginBottom: 4 },
  modalSub: { fontSize: 12, color: THEME.colors.textMuted, lineHeight: 18, marginBottom: THEME.spacing.md },
  barcodeCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: THEME.colors.gold,
    borderRadius: THEME.borderRadius.lg,
    padding: 16,
    alignItems: 'center',
    marginBottom: THEME.spacing.md,
  },
  noScreenshotTag: { fontSize: 9, fontWeight: '800', color: THEME.colors.danger, letterSpacing: 0.6, marginBottom: 10 },
  barcodeGraphic: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', maxWidth: '100%' },
  barcodeDigits: { marginTop: 10, fontSize: 14, fontWeight: '800', color: THEME.colors.textMain, letterSpacing: 1.5 },
  validUntil: { marginTop: 4, fontSize: 11, color: THEME.colors.textMuted },
  cashierNoteBox: {
    backgroundColor: THEME.colors.primaryLight,
    borderRadius: THEME.borderRadius.md,
    borderWidth: 1,
    borderColor: '#C7D2FE',
    padding: 12,
    marginBottom: THEME.spacing.md,
  },
  cashierNoteHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  cashierNoteLabel: { fontSize: 12, fontWeight: '800', color: THEME.colors.primaryDark },
  cashierNoteJa: { fontSize: 13, color: THEME.colors.textMain, lineHeight: 20, fontWeight: '600' },
  sectionHeader: { fontSize: 14, fontWeight: '800', color: THEME.colors.textMain, marginBottom: 8 },
  tierRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 10 },
  tierBadge: { backgroundColor: THEME.colors.coral, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, minWidth: 46, alignItems: 'center' },
  tierBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  tierText: { flex: 1, fontSize: 12, color: THEME.colors.textMain, fontWeight: '600' },
  termLine: { fontSize: 11, color: THEME.colors.textMuted, lineHeight: 17, marginBottom: 4 },
  redeemBtn: {
    marginTop: THEME.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.primary,
    paddingVertical: 14,
    borderRadius: THEME.borderRadius.round,
    marginBottom: 20,
  },
  redeemBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
