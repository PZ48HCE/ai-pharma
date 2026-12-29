import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../styles/theme';
import { Product, ProductCategory, SupportedLanguage } from '../types/product';
import { resolveProductImageUrl } from '../services/api';

interface BarcodeSimulatorSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectBarcode: (barcode: string) => void;
  currentLanguage: SupportedLanguage;
  products: Product[];
}

export const BarcodeSimulatorSheet: React.FC<BarcodeSimulatorSheetProps> = ({
  visible,
  onClose,
  onSelectBarcode,
  currentLanguage,
  products,
}) => {
  const [catFilter, setCatFilter] = useState<'all' | ProductCategory>('all');
  const filtered = products.filter((p) => catFilter === 'all' || p.category === catFilter);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>AI Pharma Real Japanese JANs ({products.length})</Text>
              <Text style={styles.subtitle}>
                1-tap scan simulation across Japanese OTC medicines, foods & skincare
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={24} color={THEME.colors.textMain} />
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 38, marginBottom: 10 }} contentContainerStyle={{ gap: 6, alignItems: 'center' }}>
            {(
              [
                { id: 'all', label: `All (${products.length})` },
                { id: 'medicine', label: `OTC Medicine (${products.filter((p) => p.category === 'medicine').length})` },
                { id: 'snacks', label: `Food & Snacks (${products.filter((p) => p.category === 'snacks').length})` },
                { id: 'beverages', label: `Drinks (${products.filter((p) => p.category === 'beverages').length})` },
                { id: 'cosmetics', label: `Cosmetics (${products.filter((p) => p.category === 'cosmetics').length})` },
                { id: 'daily', label: `Daily (${products.filter((p) => p.category === 'daily').length})` },
              ] as const
            ).map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.catChip, catFilter === c.id && styles.catChipActive]}
                onPress={() => setCatFilter(c.id)}
              >
                <Text style={[styles.catChipText, catFilter === c.id && { color: '#FFFFFF' }]}>{c.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView style={styles.scrollList} showsVerticalScrollIndicator={false}>
            {filtered.map((prod) => {
              const trans = prod.translations[currentLanguage] || prod.translations.en;
              return (
                <TouchableOpacity
                  key={prod.barcode}
                  style={styles.card}
                  onPress={() => {
                    onClose();
                    onSelectBarcode(prod.barcode);
                  }}
                  activeOpacity={0.7}
                >
                  <Image
                    source={{ uri: resolveProductImageUrl(prod.imageUrl) }}
                    style={styles.cardThumb}
                    resizeMode="contain"
                  />
                  <View style={styles.cardInfo}>
                    <View style={styles.badgeRow}>
                      <View style={styles.categoryBadge}>
                        <Text style={styles.categoryBadgeText}>{prod.category.toUpperCase()}</Text>
                      </View>
                      <Text style={styles.barcodeNum}>{prod.barcode}</Text>
                    </View>
                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {trans?.title || prod.originalNameJa}
                    </Text>
                    <Text style={styles.cardJa} numberOfLines={1}>
                      {prod.originalNameJa}
                    </Text>
                  </View>
                  <View style={styles.scanSimBtn}>
                    <Ionicons name="scan" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.scanSimBtnText}>Scan</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    height: '78%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: THEME.spacing.lg,
    paddingHorizontal: THEME.spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: THEME.spacing.md,
    paddingBottom: THEME.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
  },
  title: { fontSize: 17, fontWeight: '800', color: THEME.colors.textMain },
  subtitle: { fontSize: 12, color: THEME.colors.textMuted, marginTop: 2 },
  closeBtn: { padding: 4 },
  catChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: THEME.colors.background,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  catChipActive: { backgroundColor: THEME.colors.primary, borderColor: THEME.colors.primary },
  catChipText: { fontSize: 11, fontWeight: '700', color: THEME.colors.textMuted },
  scrollList: { flex: 1 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.background,
    borderRadius: THEME.borderRadius.lg,
    padding: THEME.spacing.md,
    marginBottom: THEME.spacing.sm,
    borderWidth: 1,
    borderColor: THEME.colors.borderLight,
  },
  cardThumb: { width: 52, height: 52, borderRadius: THEME.borderRadius.md, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEF2F6', marginRight: 10 },
  cardInfo: { flex: 1, marginRight: 8 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  categoryBadge: { backgroundColor: THEME.colors.primaryLight, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginRight: 6 },
  categoryBadgeText: { color: THEME.colors.primary, fontSize: 9, fontWeight: '700' },
  barcodeNum: { fontSize: 11, color: THEME.colors.textMuted, fontWeight: '600' },
  cardTitle: { fontSize: 12, fontWeight: '700', color: THEME.colors.textMain, lineHeight: 16 },
  cardJa: { fontSize: 10, color: THEME.colors.textSubtle, marginTop: 2 },
  scanSimBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: THEME.borderRadius.round,
  },
  scanSimBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
});
