import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../styles/theme';

interface TaxFreeCalculatorModalProps {
  visible: boolean;
  initialAmountJpy?: number;
  onClose: () => void;
}

const CURRENCIES = [
  { code: 'NPR', symbol: 'रू', flag: '🇳🇵', ratePerJpy: 0.9 },
  { code: 'USD', symbol: '$', flag: '🇺🇸', ratePerJpy: 0.0067 },
  { code: 'INR', symbol: '₹', flag: '🇮🇳', ratePerJpy: 0.56 },
  { code: 'TWD', symbol: 'NT$', flag: '🇹🇼', ratePerJpy: 0.215 },
  { code: 'HKD', symbol: 'HK$', flag: '🇭🇰', ratePerJpy: 0.052 },
  { code: 'KRW', symbol: '₩', flag: '🇰🇷', ratePerJpy: 9.2 },
  { code: 'THB', symbol: '฿', flag: '🇹🇭', ratePerJpy: 0.23 },
  { code: 'VND', symbol: '₫', flag: '🇻🇳', ratePerJpy: 170 },
  { code: 'SGD', symbol: 'S$', flag: '🇸🇬', ratePerJpy: 0.009 },
  { code: 'AUD', symbol: 'A$', flag: '🇦🇺', ratePerJpy: 0.0102 },
];

const QUICK_AMOUNTS = [5500, 11000, 33000, 55000];
const COUPON_DISCOUNTS = [0, 3, 5, 7, 8];

export const TaxFreeCalculatorModal: React.FC<TaxFreeCalculatorModalProps> = ({
  visible,
  initialAmountJpy = 11000,
  onClose,
}) => {
  const [amountInput, setAmountInput] = useState(String(initialAmountJpy));
  const [taxType, setTaxType] = useState<'general' | 'food'>('general');
  const [couponPct, setCouponPct] = useState<number>(5);
  const [currencyIdx, setCurrencyIdx] = useState<number>(0);

  const shelfPrice = Math.max(0, Number(amountInput.replace(/[^\d]/g, '')) || 0);
  const taxRate = taxType === 'general' ? 0.1 : 0.08;
  const preTaxPrice = Math.round(shelfPrice / (1 + taxRate));
  const eligibleTaxFree = preTaxPrice >= 5000;
  const baseForCheckout = eligibleTaxFree ? preTaxPrice : shelfPrice;
  const couponSaving = Math.round(baseForCheckout * (couponPct / 100));
  const finalJpy = Math.max(0, baseForCheckout - couponSaving);
  const totalSavedJpy = Math.max(0, shelfPrice - finalJpy);

  const currency = CURRENCIES[currencyIdx] || CURRENCIES[0];
  const converted = finalJpy * currency.ratePerJpy;
  const formattedLocal =
    currency.code === 'KRW' || currency.code === 'VND'
      ? `${currency.symbol}${Math.round(converted).toLocaleString()}`
      : `${currency.symbol}${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={styles.iconCircle}>
                <Ionicons name="calculator" size={18} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.title}>Japan Tax-Free & Coupon Calculator</Text>
                <Text style={styles.sub}>Check exact checkout price + currency conversion</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={THEME.colors.textMain} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Tax-Included Shelf Total (¥ JPY)</Text>
            <TextInput
              style={styles.input}
              value={amountInput}
              onChangeText={setAmountInput}
              keyboardType="numeric"
              placeholder="11000"
            />
            <View style={styles.quickRow}>
              {QUICK_AMOUNTS.map((amt) => (
                <TouchableOpacity
                  key={amt}
                  style={styles.quickChip}
                  onPress={() => setAmountInput(String(amt))}
                >
                  <Text style={styles.quickChipText}>¥{amt.toLocaleString()}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Japan Consumption Tax Category</Text>
            <View style={styles.toggleRow}>
              <TouchableOpacity
                style={[styles.toggleBtn, taxType === 'general' && styles.toggleBtnActive]}
                onPress={() => setTaxType('general')}
              >
                <Text style={[styles.toggleText, taxType === 'general' && { color: '#FFFFFF' }]}>
                  Cosmetics / Medicine / Goods (10%)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleBtn, taxType === 'food' && styles.toggleBtnActive]}
                onPress={() => setTaxType('food')}
              >
                <Text style={[styles.toggleText, taxType === 'food' && { color: '#FFFFFF' }]}>
                  Snacks / Drinks (8%)
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Extra AI Pharma Store Coupon Discount</Text>
            <View style={styles.quickRow}>
              {COUPON_DISCOUNTS.map((pct) => (
                <TouchableOpacity
                  key={pct}
                  style={[styles.pctChip, couponPct === pct && styles.pctChipActive]}
                  onPress={() => setCouponPct(pct)}
                >
                  <Text style={[styles.pctChipText, couponPct === pct && { color: '#FFFFFF' }]}>
                    {pct === 0 ? 'None' : `+${pct}% OFF`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Your Home Currency</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginBottom: 16 }}>
              {CURRENCIES.map((c, idx) => (
                <TouchableOpacity
                  key={c.code}
                  style={[styles.currChip, currencyIdx === idx && styles.currChipActive]}
                  onPress={() => setCurrencyIdx(idx)}
                >
                  <Text style={{ fontSize: 13 }}>{c.flag} </Text>
                  <Text style={[styles.currText, currencyIdx === idx && { color: '#FFFFFF' }]}>{c.code}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Result Summary Card */}
            <View style={styles.resultCard}>
              <View style={styles.resultTop}>
                <Text style={styles.resultHeading}>Estimated Checkout Total</Text>
                <View style={[styles.eligBadge, { backgroundColor: eligibleTaxFree ? '#DCFCE7' : '#FEF3C7' }]}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: eligibleTaxFree ? '#166534' : '#92400E' }}>
                    {eligibleTaxFree ? '✓ TAX-FREE ELIGIBLE' : 'UNDER ¥5,000 PRE-TAX'}
                  </Text>
                </View>
              </View>

              <Text style={styles.finalJpy}>¥{finalJpy.toLocaleString()}</Text>
              <Text style={styles.finalLocal}>≈ {formattedLocal} ({currency.code})</Text>

              <View style={styles.breakdown}>
                <View style={styles.line}>
                  <Text style={styles.lineLbl}>Shelf Price (incl. {taxType === 'general' ? '10%' : '8%'} tax)</Text>
                  <Text style={styles.lineVal}>¥{shelfPrice.toLocaleString()}</Text>
                </View>
                <View style={styles.line}>
                  <Text style={styles.lineLbl}>Tax-Free Deduction</Text>
                  <Text style={[styles.lineVal, { color: THEME.colors.greenDark }]}>
                    {eligibleTaxFree ? `-¥${(shelfPrice - preTaxPrice).toLocaleString()}` : '¥0 (need ¥5,000+ pre-tax)'}
                  </Text>
                </View>
                <View style={styles.line}>
                  <Text style={styles.lineLbl}>AI Pharma Coupon ({couponPct}% OFF)</Text>
                  <Text style={[styles.lineVal, { color: THEME.colors.coral }]}>
                    -¥{couponSaving.toLocaleString()}
                  </Text>
                </View>
                <View style={[styles.line, styles.savingsRow]}>
                  <Text style={styles.savingsLbl}>Total Tourist Savings</Text>
                  <Text style={styles.savingsVal}>
                    ¥{totalSavedJpy.toLocaleString()} (
                    {shelfPrice > 0 ? Math.round((totalSavedJpy / shelfPrice) * 100) : 0}% saved!)
                  </Text>
                </View>
              </View>
            </View>
            <View style={{ height: 24 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: THEME.colors.overlay, justifyContent: 'flex-end' },
  sheet: { height: '86%', backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: THEME.spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: THEME.colors.borderLight, marginBottom: 12 },
  iconCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: THEME.colors.primary, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800', color: THEME.colors.textMain },
  sub: { fontSize: 11, color: THEME.colors.textMuted },
  label: { fontSize: 11, fontWeight: '800', color: THEME.colors.textMuted, textTransform: 'uppercase', marginBottom: 6, marginTop: 10 },
  input: {
    borderWidth: 1.5,
    borderColor: THEME.colors.primary,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 22,
    fontWeight: '900',
    color: THEME.colors.textMain,
    backgroundColor: THEME.colors.primaryLight,
    marginBottom: 8,
  },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  quickChip: { backgroundColor: THEME.colors.background, borderWidth: 1, borderColor: THEME.colors.border, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  quickChipText: { fontSize: 12, fontWeight: '700', color: THEME.colors.textMain },
  toggleRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  toggleBtn: { flex: 1, paddingVertical: 10, paddingHorizontal: 8, borderRadius: 10, backgroundColor: THEME.colors.background, borderWidth: 1, borderColor: THEME.colors.border, alignItems: 'center' },
  toggleBtnActive: { backgroundColor: THEME.colors.primaryDark, borderColor: THEME.colors.primaryDark },
  toggleText: { fontSize: 11, fontWeight: '700', color: THEME.colors.textMain, textAlign: 'center' },
  pctChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, backgroundColor: THEME.colors.background, borderWidth: 1, borderColor: THEME.colors.border },
  pctChipActive: { backgroundColor: THEME.colors.coral, borderColor: THEME.colors.coral },
  pctChipText: { fontSize: 12, fontWeight: '800', color: THEME.colors.textMain },
  currChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 11, paddingVertical: 7, borderRadius: 12, backgroundColor: THEME.colors.background, borderWidth: 1, borderColor: THEME.colors.border },
  currChipActive: { backgroundColor: THEME.colors.primary, borderColor: THEME.colors.primary },
  currText: { fontSize: 12, fontWeight: '800', color: THEME.colors.textMain },
  resultCard: { backgroundColor: '#F8FAFC', borderRadius: 16, padding: 16, borderWidth: 1.5, borderColor: '#BAE6FD' },
  resultTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  resultHeading: { fontSize: 12, fontWeight: '800', color: THEME.colors.textMuted },
  eligBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  finalJpy: { fontSize: 30, fontWeight: '900', color: THEME.colors.primaryDark },
  finalLocal: { fontSize: 15, fontWeight: '700', color: THEME.colors.textMain, marginBottom: 12 },
  breakdown: { borderTopWidth: 1, borderTopColor: THEME.colors.border, paddingTop: 10 },
  line: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  lineLbl: { fontSize: 12, color: THEME.colors.textMuted },
  lineVal: { fontSize: 12, fontWeight: '700', color: THEME.colors.textMain },
  savingsRow: { borderTopWidth: 1, borderTopColor: THEME.colors.border, paddingTop: 8, marginTop: 4, marginBottom: 0 },
  savingsLbl: { fontSize: 13, fontWeight: '800', color: THEME.colors.greenDark },
  savingsVal: { fontSize: 13, fontWeight: '900', color: THEME.colors.greenDark },
});
