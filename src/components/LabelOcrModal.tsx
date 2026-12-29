import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { THEME, LANGUAGE_LABELS } from '../styles/theme';
import { OcrTranslationResult, SupportedLanguage } from '../types/product';
import { apiClient } from '../services/api';

interface LabelOcrModalProps {
  visible: boolean;
  onClose: () => void;
  currentLanguage: SupportedLanguage;
  allergenProfile: string[];
}

const SAMPLE_LABELS = [
  {
    name: 'Matcha Dessert Label',
    ja: '名称：抹茶チョコレート菓子\n原材料名：砂糖、小麦粉、全粉乳、ココアバター、宇治抹茶、ゼラチン、洋酒、大豆由来レシチン、香料',
  },
  {
    name: 'Japanese OTC Pain Reliever',
    ja: '【指定第2類医薬品】解熱鎮痛薬\n成分：イブプロフェン 150mg、酸化マグネシウム 100mg、無水カフェイン 80mg\n用法・用量：15才以上 1回2錠（15才未満は服用しないでください）',
  },
  {
    name: 'Hydrating Skincare Lotion',
    ja: '保湿化粧水（無香料・無着色）\n全成分：水、グリセリン、ヒアルロン酸Na、セラミド、スクワラン、コラーゲン',
  },
];

function offlineAnalyzeLabel(labelTextJa: string, targetLanguage: SupportedLanguage): OcrTranslationResult {
  const checks: Array<{ patterns: string[]; en: string; allergen?: string; note?: string }> = [
    { patterns: ['小麦', '小麦粉'], en: 'Wheat / Wheat Flour', allergen: 'Wheat (Gluten)' },
    { patterns: ['乳', '全粉乳', '牛乳'], en: 'Milk / Dairy', allergen: 'Milk / Dairy' },
    { patterns: ['卵'], en: 'Egg', allergen: 'Egg' },
    { patterns: ['大豆', 'レシチン'], en: 'Soy / Soy Lecithin', allergen: 'Soy' },
    { patterns: ['落花生', 'ピーナッツ'], en: 'Peanut', allergen: 'Peanut' },
    { patterns: ['ゼラチン'], en: 'Gelatin', note: 'Contains Gelatin (Verify Halal/Vegetarian)' },
    { patterns: ['洋酒', '酒精', 'アルコール'], en: 'Alcohol / Liqueur', note: 'Contains Alcohol' },
    { patterns: ['豚'], en: 'Pork-derived', note: 'Contains Pork (Not Halal)' },
    { patterns: ['抹茶'], en: 'Matcha Green Tea' },
    { patterns: ['砂糖'], en: 'Sugar' },
    { patterns: ['ヒアルロン酸'], en: 'Hyaluronic Acid' },
    { patterns: ['セラミド'], en: 'Ceramide' },
    { patterns: ['イブプロフェン'], en: 'Ibuprofen (Pain Reliever)' },
    { patterns: ['酸化マグネシウム'], en: 'Magnesium Oxide' },
  ];

  const allergens: string[] = [];
  const notes: string[] = [];
  const ingredients: string[] = [];

  for (const item of checks) {
    if (item.patterns.some((p) => labelTextJa.includes(p))) {
      ingredients.push(`${item.en} (${item.patterns[0]})`);
      if (item.allergen && !allergens.includes(item.allergen)) allergens.push(item.allergen);
      if (item.note && !notes.includes(item.note)) notes.push(item.note);
    }
  }

  return {
    detectedTextJa: labelTextJa,
    productName: 'Offline Label Scan Result',
    category: labelTextJa.includes('医薬品') ? 'medicine' : labelTextJa.includes('化粧水') ? 'cosmetics' : 'snacks',
    description: 'Parsed locally using offline Japanese allergen & ingredient dictionary (start backend API + set GEMINI_API_KEY for full multimodal photo OCR).',
    ingredients: ingredients.length > 0 ? ingredients : ['Connect backend API for full translation.'],
    detectedAllergens: allergens,
    dietaryNotes: notes.length > 0 ? notes : ['No gelatin, pork, or alcohol keywords detected.'],
    instructions: 'Check label dosage / storage guidance carefully.',
    warnings: allergens.length > 0 ? [`Contains: ${allergens.join(', ')}`] : [],
    targetLanguage,
    engine: 'dictionary-fallback',
    confidence: 0.72,
  };
}

export const LabelOcrModal: React.FC<LabelOcrModalProps> = ({
  visible,
  onClose,
  currentLanguage,
  allergenProfile,
}) => {
  const [labelText, setLabelText] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<OcrTranslationResult | null>(null);

  const pickImage = async (useCamera: boolean) => {
    try {
      const perm = useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!perm.granted) {
        Alert.alert('Permission Needed', 'Please allow camera/photo access to scan Japanese labels.');
        return;
      }

      const pickerResult = useCamera
        ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.65 })
        : await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.65 });

      if (!pickerResult.canceled && pickerResult.assets[0]) {
        const asset = pickerResult.assets[0];
        setPhotoUri(asset.uri);
        setPhotoBase64(asset.base64 || null);
      }
    } catch {
      Alert.alert('Camera Unavailable', 'Photo picker is unavailable on this simulator/browser. Try pasting Japanese label text or tapping a sample below!');
    }
  };

  const handleAnalyze = async () => {
    if (!photoBase64 && !labelText.trim()) {
      Alert.alert('Add Photo or Label Text', 'Snap/pick a label photo or paste Japanese packaging text first.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.analyzeLabelOcr({
        imageBase64: photoBase64 || undefined,
        mimeType: 'image/jpeg',
        labelTextJa: labelText.trim() || undefined,
        targetLanguage: currentLanguage,
      });
      setResult(res);
    } catch {
      setResult(offlineAnalyzeLabel(labelText.trim() || '原材料名：小麦粉、全粉乳', currentLanguage));
    } finally {
      setLoading(false);
    }
  };

  const matchedPersonalAllergens = result
    ? result.detectedAllergens.filter((al) =>
        allergenProfile.some(
          (userAl) =>
            al.toLowerCase().includes(userAl.toLowerCase()) ||
            userAl.toLowerCase().includes(al.toLowerCase())
        )
      )
    : [];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Photo Label OCR & Translator</Text>
              <Text style={styles.sub}>
                No barcode? Snap any Japanese label or paste text → {LANGUAGE_LABELS[currentLanguage].flag}{' '}
                {LANGUAGE_LABELS[currentLanguage].native}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <Ionicons name="close" size={24} color={THEME.colors.textMain} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
            {/* Photo Capture Buttons */}
            <View style={styles.photoActionsRow}>
              <TouchableOpacity style={styles.photoBtn} onPress={() => pickImage(true)}>
                <Ionicons name="camera" size={20} color={THEME.colors.primary} />
                <Text style={styles.photoBtnText}>Snap Label Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.photoBtn} onPress={() => pickImage(false)}>
                <Ionicons name="images" size={20} color={THEME.colors.accent} />
                <Text style={[styles.photoBtnText, { color: THEME.colors.accent }]}>Choose Photo</Text>
              </TouchableOpacity>
            </View>

            {photoUri && (
              <View style={styles.previewWrap}>
                <Image source={{ uri: photoUri }} style={styles.previewImg} resizeMode="cover" />
                <TouchableOpacity
                  style={styles.removeImgBtn}
                  onPress={() => {
                    setPhotoUri(null);
                    setPhotoBase64(null);
                  }}
                >
                  <Ionicons name="close-circle" size={24} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            )}

            {/* Japanese Text Input + One-Tap Presets */}
            <Text style={styles.sectionLabel}>Or Paste / Test Japanese Label Text</Text>
            <View style={styles.sampleRow}>
              {SAMPLE_LABELS.map((sample) => (
                <TouchableOpacity
                  key={sample.name}
                  style={styles.samplePill}
                  onPress={() => setLabelText(sample.ja)}
                >
                  <Text style={styles.samplePillText}>{sample.name}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.textArea}
              multiline
              numberOfLines={4}
              value={labelText}
              onChangeText={setLabelText}
              placeholder="Paste Japanese ingredients (原材料名...) or dosage text here..."
              placeholderTextColor={THEME.colors.textSubtle}
            />

            <TouchableOpacity
              style={[styles.analyzeBtn, loading && { opacity: 0.6 }]}
              onPress={handleAnalyze}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="sparkles" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={styles.analyzeBtnText}>Translate & Scan Allergens</Text>
                </>
              )}
            </TouchableOpacity>

            {/* OCR Results Card */}
            {result && (
              <View style={styles.resultBox}>
                <View style={styles.resultHeaderRow}>
                  <Text style={styles.resultTitle}>{result.productName}</Text>
                  <View
                    style={[
                      styles.engineBadge,
                      { backgroundColor: result.engine === 'gemini' ? '#DBEAFE' : '#FEF3C7' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.engineBadgeText,
                        { color: result.engine === 'gemini' ? '#1D4ED8' : '#92400E' },
                      ]}
                    >
                      {result.engine === 'gemini' ? 'Gemini AI Vision' : 'JP Label Parser'}
                    </Text>
                  </View>
                </View>

                {matchedPersonalAllergens.length > 0 && (
                  <View style={styles.personalDangerBox}>
                    <Ionicons name="alert-circle" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.personalDangerTitle}>PERSONAL ALLERGY MATCH!</Text>
                      <Text style={styles.personalDangerBody}>
                        This label contains {matchedPersonalAllergens.join(', ')} from your Allergen Shield.
                      </Text>
                    </View>
                  </View>
                )}

                <Text style={styles.resultDesc}>{result.description}</Text>

                {result.detectedAllergens.length > 0 && (
                  <View style={styles.subSection}>
                    <Text style={styles.subSectionTitle}>Detected Allergens</Text>
                    <View style={styles.chipsWrap}>
                      {result.detectedAllergens.map((al, i) => (
                        <View key={i} style={styles.allergenChip}>
                          <Text style={styles.allergenChipText}>⚠️ {al}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {result.dietaryNotes.length > 0 && (
                  <View style={styles.subSection}>
                    <Text style={styles.subSectionTitle}>Dietary & Halal / Alcohol Check</Text>
                    {result.dietaryNotes.map((note, i) => (
                      <Text key={i} style={styles.noteLine}>• {note}</Text>
                    ))}
                  </View>
                )}

                <View style={styles.subSection}>
                  <Text style={styles.subSectionTitle}>Translated Ingredients</Text>
                  {result.ingredients.map((ing, i) => (
                    <Text key={i} style={styles.ingLine}>• {ing}</Text>
                  ))}
                </View>

                {result.warnings.length > 0 && (
                  <View style={styles.warningBox}>
                    {result.warnings.map((w, i) => (
                      <Text key={i} style={styles.warningLine}>• {w}</Text>
                    ))}
                  </View>
                )}
              </View>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '88%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: THEME.spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: THEME.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
    marginBottom: THEME.spacing.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.textMain,
  },
  sub: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    marginTop: 2,
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: THEME.spacing.md,
  },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: THEME.borderRadius.md,
    backgroundColor: THEME.colors.background,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  photoBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  previewWrap: {
    position: 'relative',
    marginBottom: THEME.spacing.md,
    borderRadius: THEME.borderRadius.md,
    overflow: 'hidden',
  },
  previewImg: {
    width: '100%',
    height: 160,
  },
  removeImgBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 14,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  sampleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  samplePill: {
    backgroundColor: THEME.colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: THEME.borderRadius.round,
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  samplePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  textArea: {
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: THEME.borderRadius.md,
    padding: 12,
    minHeight: 92,
    textAlignVertical: 'top',
    fontSize: 13,
    color: THEME.colors.textMain,
    backgroundColor: THEME.colors.background,
    marginBottom: THEME.spacing.md,
  },
  analyzeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.primary,
    paddingVertical: 14,
    borderRadius: THEME.borderRadius.round,
    marginBottom: THEME.spacing.lg,
  },
  analyzeBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  resultBox: {
    backgroundColor: THEME.colors.background,
    borderRadius: THEME.borderRadius.lg,
    padding: THEME.spacing.md,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  resultHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  resultTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: THEME.colors.textMain,
  },
  engineBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  engineBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  personalDangerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.danger,
    borderRadius: THEME.borderRadius.md,
    padding: 12,
    marginBottom: 10,
  },
  personalDangerTitle: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  personalDangerBody: {
    color: '#FEE2E2',
    fontSize: 12,
    marginTop: 2,
  },
  resultDesc: {
    fontSize: 13,
    color: THEME.colors.textMain,
    lineHeight: 19,
    marginBottom: 10,
  },
  subSection: {
    marginTop: 10,
  },
  subSectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.colors.textMain,
    marginBottom: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  allergenChip: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  allergenChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
  },
  noteLine: {
    fontSize: 12,
    color: '#065F46',
    lineHeight: 18,
    marginBottom: 2,
  },
  ingLine: {
    fontSize: 12,
    color: THEME.colors.textMain,
    lineHeight: 18,
    marginBottom: 2,
  },
  warningBox: {
    marginTop: 12,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  warningLine: {
    fontSize: 11,
    color: '#991B1B',
    lineHeight: 16,
  },
});
