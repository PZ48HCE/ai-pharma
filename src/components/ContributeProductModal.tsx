import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME, COMMON_ALLERGENS } from '../styles/theme';
import { Product, ProductCategory, SupportedLanguage } from '../types/product';

interface ContributeProductModalProps {
  visible: boolean;
  initialBarcode: string;
  currentLanguage: SupportedLanguage;
  onClose: () => void;
  onSubmitProduct: (input: {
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
  }) => Promise<Product>;
}

const CATEGORIES: ProductCategory[] = ['snacks', 'cosmetics', 'medicine', 'beverages', 'daily'];

export const ContributeProductModal: React.FC<ContributeProductModalProps> = ({
  visible,
  initialBarcode,
  currentLanguage,
  onClose,
  onSubmitProduct,
}) => {
  const [barcode, setBarcode] = useState(initialBarcode);
  const [originalNameJa, setOriginalNameJa] = useState('');
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<ProductCategory>('snacks');
  const [priceJpy, setPriceJpy] = useState('');
  const [description, setDescription] = useState('');
  const [ingredientsText, setIngredientsText] = useState('');
  const [allergens, setAllergens] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setBarcode(initialBarcode);
  }, [initialBarcode]);

  const toggleAllergen = (name: string) => {
    setAllergens((prev) => (prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name]));
  };

  const handleSave = async () => {
    if (!barcode.trim() || (!originalNameJa.trim() && !title.trim())) {
      Alert.alert('Missing Fields', 'Please enter the barcode and product name.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitProduct({
        barcode: barcode.trim(),
        originalNameJa: originalNameJa.trim() || title.trim(),
        title: title.trim() || originalNameJa.trim(),
        brand: brand.trim() || 'Japan Local Brand',
        category,
        priceJpy: Number(priceJpy) || 0,
        description: description.trim() || 'Added by an AI Pharma community shopper.',
        ingredientsText: ingredientsText.trim(),
        allergens,
        language: currentLanguage,
      });
      setOriginalNameJa('');
      setTitle('');
      setBrand('');
      setPriceJpy('');
      setDescription('');
      setIngredientsText('');
      setAllergens([]);
      onClose();
    } catch (err) {
      Alert.alert('Save Error', err instanceof Error ? err.message : 'Could not save product.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Add Missing Product</Text>
              <Text style={styles.sub}>Contribute to the community catalog & auto-translate</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={THEME.colors.textMain} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Barcode (JAN / EAN-13) *</Text>
            <TextInput style={styles.input} value={barcode} onChangeText={setBarcode} placeholder="49..." />

            <Text style={styles.label}>Japanese Name (日本語)</Text>
            <TextInput style={styles.input} value={originalNameJa} onChangeText={setOriginalNameJa} placeholder="e.g. 東京ばな奈" />

            <Text style={styles.label}>Product Title ({currentLanguage.toUpperCase()}) *</Text>
            <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="e.g. Tokyo Banana Original (8 pcs)" />

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Brand</Text>
                <TextInput style={styles.input} value={brand} onChangeText={setBrand} placeholder="e.g. Shiseido" />
              </View>
              <View style={{ width: 110 }}>
                <Text style={styles.label}>Price (¥ JPY)</Text>
                <TextInput
                  style={styles.input}
                  value={priceJpy}
                  onChangeText={setPriceJpy}
                  keyboardType="numeric"
                  placeholder="500"
                />
              </View>
            </View>

            <Text style={styles.label}>Category</Text>
            <View style={styles.chipsWrap}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, category === cat && styles.chipSelected]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.chipText, category === cat && styles.chipTextSelected]}>
                    {cat.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
              multiline
              value={description}
              onChangeText={setDescription}
              placeholder="What is this product and why do travelers like it?"
            />

            <Text style={styles.label}>Ingredients (comma-separated)</Text>
            <TextInput
              style={styles.input}
              value={ingredientsText}
              onChangeText={setIngredientsText}
              placeholder="Sugar, Wheat Flour, Milk, Matcha..."
            />

            <Text style={styles.label}>Allergens Present</Text>
            <View style={styles.chipsWrap}>
              {COMMON_ALLERGENS.map((al) => {
                const active = allergens.includes(al);
                return (
                  <TouchableOpacity
                    key={al}
                    style={[styles.chip, active && styles.allergenChipActive]}
                    onPress={() => toggleAllergen(al)}
                  >
                    <Text style={[styles.chipText, active && { color: '#92400E' }]}>{al}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={submitting}>
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Save & Open Product</Text>
              )}
            </TouchableOpacity>
            <View style={{ height: 30 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet: {
    height: '86%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: THEME.spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: THEME.spacing.md,
    paddingBottom: THEME.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
  },
  title: { fontSize: 18, fontWeight: '800', color: THEME.colors.textMain },
  sub: { fontSize: 12, color: THEME.colors.textMuted },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 5,
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: THEME.borderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: THEME.colors.textMain,
    backgroundColor: THEME.colors.background,
  },
  row: { flexDirection: 'row', gap: 10 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.background,
  },
  chipSelected: { backgroundColor: THEME.colors.primary, borderColor: THEME.colors.primary },
  allergenChipActive: { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' },
  chipText: { fontSize: 11, fontWeight: '700', color: THEME.colors.textMuted },
  chipTextSelected: { color: '#FFFFFF' },
  saveBtn: {
    marginTop: THEME.spacing.xl,
    backgroundColor: THEME.colors.primary,
    paddingVertical: 14,
    borderRadius: THEME.borderRadius.round,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
