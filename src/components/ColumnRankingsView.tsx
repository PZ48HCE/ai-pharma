import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../styles/theme';
import { Article, MedicineSymptomCategory, Product, ProductCategory, SupportedLanguage } from '../types/product';
import { RankingsView } from './RankingsView';
import { resolveProductImageUrl } from '../services/api';

interface ColumnRankingsViewProps {
  currentLanguage: SupportedLanguage;
  products: Product[];
  articles: Article[];
  allergenProfile: string[];
  initialSubTab?: 'rankings' | 'columns';
  initialCategory?: 'all' | ProductCategory;
  initialSymptom?: 'all' | MedicineSymptomCategory;
  onSelectProduct: (product: Product) => void;
  isApiOnline?: boolean;
}

export const ColumnRankingsView: React.FC<ColumnRankingsViewProps> = ({
  currentLanguage,
  products,
  articles,
  allergenProfile,
  initialSubTab = 'rankings',
  initialCategory = 'all',
  initialSymptom = 'all',
  onSelectProduct,
  isApiOnline = false,
}) => {
  const [subTab, setSubTab] = useState<'rankings' | 'columns'>(initialSubTab);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab, initialCategory, initialSymptom]);

  const selectedArticleTranslation = selectedArticle
    ? selectedArticle.translations[currentLanguage] || selectedArticle.translations.en
    : null;

  return (
    <View style={styles.container}>
      {/* Top Switcher */}
      <View style={styles.topTabs}>
        <TouchableOpacity
          style={[styles.tabBtn, subTab === 'rankings' && styles.tabBtnActive]}
          onPress={() => setSubTab('rankings')}
        >
          <Ionicons
            name="trophy-outline"
            size={16}
            color={subTab === 'rankings' ? THEME.colors.primaryDark : THEME.colors.textMuted}
            style={{ marginRight: 6 }}
          />
          <Text style={[styles.tabText, subTab === 'rankings' && styles.tabTextActive]}>
            Scan Rankings ({products.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, subTab === 'columns' && styles.tabBtnActive]}
          onPress={() => setSubTab('columns')}
        >
          <Ionicons
            name="newspaper-outline"
            size={16}
            color={subTab === 'columns' ? THEME.colors.primaryDark : THEME.colors.textMuted}
            style={{ marginRight: 6 }}
          />
          <Text style={[styles.tabText, subTab === 'columns' && styles.tabTextActive]}>
            AI Pharma Guides ({articles.length})
          </Text>
        </TouchableOpacity>
      </View>

      {subTab === 'rankings' ? (
        <RankingsView
          key={`rank-${initialCategory}-${initialSymptom}`}
          currentLanguage={currentLanguage}
          products={products}
          allergenProfile={allergenProfile}
          initialCategory={initialCategory}
          initialSymptom={initialSymptom}
          onSelectProduct={onSelectProduct}
          isApiOnline={isApiOnline}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.columnsContent} showsVerticalScrollIndicator={false}>
          {articles.map((art) => {
            const trans = art.translations[currentLanguage] || art.translations.en;
            if (!trans) return null;
            return (
              <TouchableOpacity
                key={art.id}
                style={styles.articleCard}
                onPress={() => setSelectedArticle(art)}
                activeOpacity={0.85}
              >
                <View style={styles.articleHeroBox}>
                  <Image
                    source={{ uri: resolveProductImageUrl(art.imageUrl) }}
                    style={styles.articleHeroImg}
                    resizeMode="contain"
                  />
                </View>
                <View style={styles.articleBody}>
                  <View style={styles.metaRow}>
                    <View style={styles.catBadge}>
                      <Text style={styles.catBadgeText}>{art.category}</Text>
                    </View>
                    <Text style={styles.readTime}>{trans.readTime}</Text>
                  </View>
                  <Text style={styles.articleTitle}>{trans.title}</Text>
                  <Text style={styles.articleSub} numberOfLines={2}>
                    {trans.subtitle}
                  </Text>
                  <View style={styles.footerRow}>
                    <Text style={styles.featuredCount}>{art.featuredBarcodes.length} real JAN products featured</Text>
                    <Ionicons name="arrow-forward-circle" size={20} color={THEME.colors.primary} />
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
          <View style={{ height: 32 }} />
        </ScrollView>
      )}

      {/* Article Reader Modal */}
      <Modal
        visible={Boolean(selectedArticle)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedArticle(null)}
      >
        {selectedArticle && selectedArticleTranslation && (
          <View style={styles.modalOverlay}>
            <View style={styles.articleSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalCat}>{selectedArticle.category}</Text>
                <TouchableOpacity onPress={() => setSelectedArticle(null)}>
                  <Ionicons name="close" size={24} color={THEME.colors.textMain} />
                </TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalImgWrap}>
                  <Image
                    source={{ uri: resolveProductImageUrl(selectedArticle.imageUrl) }}
                    style={styles.modalImg}
                    resizeMode="contain"
                  />
                </View>
                <View style={{ padding: THEME.spacing.lg }}>
                  <Text style={styles.modalTitle}>{selectedArticleTranslation.title}</Text>
                  <Text style={styles.modalSub}>{selectedArticleTranslation.subtitle}</Text>
                  {selectedArticleTranslation.body.map((p, i) => (
                    <Text key={i} style={styles.para}>{p}</Text>
                  ))}
                  {selectedArticleTranslation.tips.length > 0 && (
                    <View style={styles.tipsBox}>
                      <Text style={styles.tipsTitle}>AI Pharma Pharmacist & Traveler Tips</Text>
                      {selectedArticleTranslation.tips.map((tip, i) => (
                        <Text key={i} style={styles.tipLine}>• {tip}</Text>
                      ))}
                    </View>
                  )}
                  <Text style={styles.featuredHeader}>Featured Products in This Column</Text>
                  {selectedArticle.featuredBarcodes.map((code) => {
                    const prod = products.find((p) => p.barcode === code);
                    if (!prod) return null;
                    const ptr = prod.translations[currentLanguage] || prod.translations.en;
                    return (
                      <TouchableOpacity
                        key={code}
                        style={styles.featuredCard}
                        onPress={() => {
                          setSelectedArticle(null);
                          onSelectProduct(prod);
                        }}
                      >
                        <Image
                          source={{ uri: resolveProductImageUrl(prod.imageUrl) }}
                          style={styles.featuredThumb}
                          resizeMode="contain"
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.featuredBrand}>{prod.brand}</Text>
                          <Text style={styles.featuredName} numberOfLines={2}>
                            {ptr?.title || prod.originalNameJa}
                          </Text>
                          <Text style={styles.featuredPrice}>¥{prod.priceJpy}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={THEME.colors.textSubtle} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <View style={{ height: 32 }} />
              </ScrollView>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.background },
  topTabs: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  tabBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 13, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabBtnActive: { borderBottomColor: THEME.colors.primary },
  tabText: { fontSize: 13, fontWeight: '600', color: THEME.colors.textMuted },
  tabTextActive: { color: THEME.colors.primaryDark, fontWeight: '800' },
  columnsContent: { padding: THEME.spacing.lg },
  articleCard: { backgroundColor: '#FFFFFF', borderRadius: THEME.borderRadius.lg, overflow: 'hidden', marginBottom: THEME.spacing.md, borderWidth: 1, borderColor: THEME.colors.borderLight, ...THEME.shadows.card },
  articleHeroBox: { width: '100%', height: 150, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', padding: 12 },
  articleHeroImg: { width: '100%', height: '100%' },
  articleBody: { padding: THEME.spacing.md },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  catBadge: { backgroundColor: THEME.colors.primaryLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  catBadgeText: { color: THEME.colors.primaryDark, fontSize: 10, fontWeight: '800' },
  readTime: { fontSize: 11, color: THEME.colors.textSubtle },
  articleTitle: { fontSize: 15, fontWeight: '800', color: THEME.colors.textMain, lineHeight: 21, marginBottom: 4 },
  articleSub: { fontSize: 12, color: THEME.colors.textMuted, lineHeight: 17, marginBottom: 10 },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  featuredCount: { fontSize: 11, fontWeight: '700', color: THEME.colors.textMuted },
  modalOverlay: { flex: 1, backgroundColor: THEME.colors.overlay, justifyContent: 'flex-end' },
  articleSheet: { height: '88%', backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: THEME.spacing.md, borderBottomWidth: 1, borderBottomColor: THEME.colors.borderLight },
  modalCat: { fontSize: 12, fontWeight: '800', color: THEME.colors.primaryDark, textTransform: 'uppercase' },
  modalImgWrap: { width: '100%', height: 180, backgroundColor: '#F8FAFC', padding: 14 },
  modalImg: { width: '100%', height: '100%' },
  modalTitle: { fontSize: 19, fontWeight: '800', color: THEME.colors.textMain, lineHeight: 26, marginBottom: 6 },
  modalSub: { fontSize: 13, color: THEME.colors.textMuted, lineHeight: 19, marginBottom: 14 },
  para: { fontSize: 14, color: THEME.colors.textMain, lineHeight: 22, marginBottom: 10 },
  tipsBox: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A', borderWidth: 1, borderRadius: 12, padding: 12, marginVertical: 10 },
  tipsTitle: { fontSize: 13, fontWeight: '800', color: '#92400E', marginBottom: 6 },
  tipLine: { fontSize: 12, color: '#92400E', lineHeight: 18, marginBottom: 4 },
  featuredHeader: { fontSize: 15, fontWeight: '800', color: THEME.colors.textMain, marginTop: 10, marginBottom: 10 },
  featuredCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: THEME.colors.background, borderRadius: 12, padding: 10, marginBottom: 8, gap: 10 },
  featuredThumb: { width: 52, height: 52, backgroundColor: '#FFFFFF', borderRadius: 8 },
  featuredBrand: { fontSize: 10, fontWeight: '700', color: THEME.colors.primaryDark },
  featuredName: { fontSize: 12, fontWeight: '700', color: THEME.colors.textMain, marginVertical: 2 },
  featuredPrice: { fontSize: 13, fontWeight: '800', color: THEME.colors.textMain },
});
