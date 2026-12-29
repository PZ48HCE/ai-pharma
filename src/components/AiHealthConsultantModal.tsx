import React, { useState, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getPalette, THEME } from '../styles/theme';
import {
  AppThemeMode,
  CountryCode,
  HealthChatMessage,
  Product,
  SupportedLanguage,
} from '../types/product';
import { apiClient, resolveProductImageUrl } from '../services/api';

interface AiHealthConsultantModalProps {
  visible: boolean;
  onClose: () => void;
  currentLanguage: SupportedLanguage;
  themeMode: AppThemeMode;
  products: Product[];
  messages: HealthChatMessage[];
  onUpdateMessages: (next: HealthChatMessage[]) => void;
  onSelectProduct: (product: Product) => void;
  focusProduct?: Product | null;
  allergenProfile: string[];
  homeCountry: CountryCode;
  isApiOnline: boolean;
}

const COUNTRY_NAME_MAP: Record<CountryCode, string> = {
  NP: 'Nepal',
  US: 'United States',
  IN: 'India',
  GB: 'United Kingdom',
  AU: 'Australia',
  TW: 'Taiwan',
  KR: 'South Korea',
  TH: 'Thailand',
  VN: 'Vietnam',
  SG: 'Singapore',
  MY: 'Malaysia',
};

const QUICK_PROMPTS_EN = [
  'Headache & fever medicine in Japan',
  'Non-drowsy allergy medicine',
  'Japanese equivalent to Dolo 650 or Tylenol',
  'Stomach acidity & diarrhea relief',
  'Muscle & shoulder pain patches',
];

const QUICK_PROMPTS_NE = [
  'ज्वरो र टाउको दुखाइको जापानी औषधि',
  'निद्रा नलाग्ने एलर्जीको औषधि',
  'Dolo 650 / Cetamol को जापानी समकक्षी',
  'पेट दुख्ने र ग्यास्ट्रिकको औषधि',
  'ढाड र काँध दुख्ने प्याच',
];

export const AiHealthConsultantModal: React.FC<AiHealthConsultantModalProps> = ({
  visible,
  onClose,
  currentLanguage,
  themeMode,
  products,
  messages,
  onUpdateMessages,
  onSelectProduct,
  focusProduct,
  allergenProfile,
  homeCountry,
  isApiOnline,
}) => {
  const palette = getPalette(themeMode);
  const isObsidian = themeMode === 'obsidian';
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const quickPrompts = currentLanguage === 'ne' ? QUICK_PROMPTS_NE : QUICK_PROMPTS_EN;
  const homeCountryName = COUNTRY_NAME_MAP[homeCountry] || 'Nepal';

  const sendQuestion = async (rawText?: string) => {
    const q = (rawText ?? input).trim();
    if (!q || isLoading) return;
    setInput('');

    const userMsg: HealthChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: q,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const withUser = [...messages, userMsg];
    onUpdateMessages(withUser);
    setIsLoading(true);

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    try {
      if (isApiOnline) {
        const reply = await apiClient.consultAiHealth({
          question: q,
          targetLanguage: currentLanguage,
          barcode: focusProduct?.barcode,
          userAllergens: allergenProfile,
          homeCountry: homeCountryName,
        });

        const botMsg: HealthChatMessage = {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: reply.answer,
          safetyHighlights: reply.safetyHighlights,
          suggestedBarcodes: reply.suggestedBarcodes,
          disclaimer: reply.disclaimer,
          engine: reply.engine,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        onUpdateMessages([...withUser, botMsg]);
      } else {
        // Offline local symptom matching fallback
        const ql = q.toLowerCase();
        const matches = products
          .filter((p) => p.isOtcMedicine || p.category === 'medicine')
          .filter((p) => {
            const blob = `${p.originalNameJa} ${p.romajiName} ${p.brand} ${p.ingredientsJa} ${p.translations.en?.description || ''}`.toLowerCase();
            return (
              blob.includes(ql) ||
              (/fever|pain|headache|dolo|tylenol|ज्वरो|टाउको/.test(ql) && p.medicineDetails?.symptomCategories?.includes('pain_fever')) ||
              (/allerg|pollen|एलर्जी/.test(ql) && p.medicineDetails?.symptomCategories?.includes('allergy')) ||
              (/stomach|acid|diarrhea|पेट/.test(ql) && p.medicineDetails?.symptomCategories?.includes('stomach_gi')) ||
              (/cold|cough|throat|रुघा/.test(ql) && p.medicineDetails?.symptomCategories?.includes('cold_throat')) ||
              (/muscle|patch|shoulder|ढाड/.test(ql) && p.medicineDetails?.symptomCategories?.includes('muscle_patch'))
            );
          })
          .slice(0, 4);

        const botMsg: HealthChatMessage = {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text:
            matches.length > 0
              ? `Offline Clinical Match: Found ${matches.length} verified OTC options matching "${q}" — including ${matches.map((m) => m.translations.en?.title || m.originalNameJa).join(', ')}. Tap any card below for dosage and ${homeCountryName} comparison.`
              : 'Offline mode active. Try searching symptoms like "fever", "allergy", "stomach", "cold", or "muscle patch" to match our 110 offline medicines.',
          safetyHighlights: [
            '📴 Offline Clinical Rules Engine',
            '🩺 Always confirm dosage and age limits with a licensed pharmacist',
          ],
          suggestedBarcodes: matches.map((m) => m.barcode),
          disclaimer: 'Educational OTC reference only — consult a pharmacist or doctor.',
          engine: 'pharma-rules',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        onUpdateMessages([...withUser, botMsg]);
      }
    } catch {
      const errMsg: HealthChatMessage = {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: 'Could not reach the AI Health Consultant right now. Please try again or browse the 110 offline medicines in Catalog.',
        engine: 'pharma-rules',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      onUpdateMessages([...withUser, errMsg]);
    } finally {
      setIsLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: palette.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={[styles.header, { backgroundColor: palette.primaryDark, borderBottomColor: palette.gold }]}>
          <View style={styles.headerLeft}>
            <View style={[styles.avatarBadge, { backgroundColor: palette.gold }]}>
              <Ionicons name="medical" size={20} color={palette.royalDeep} />
            </View>
            <View>
              <Text style={styles.headerTitle}>AI Health Consultant</Text>
              <Text style={styles.headerSub}>
                110-Medicine Grounded Pharmacist · {homeCountryName} Context
              </Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            {messages.length > 0 && (
              <TouchableOpacity
                style={styles.clearBtn}
                onPress={() => onUpdateMessages([])}
              >
                <Ionicons name="trash-outline" size={16} color={palette.goldLight} />
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {focusProduct && (
          <View style={[styles.focusBanner, { backgroundColor: isObsidian ? '#1B2236' : '#EEF2FF', borderBottomColor: palette.border }]}>
            <Ionicons name="flask-outline" size={16} color={palette.primary} />
            <Text style={[styles.focusText, { color: palette.textMain }]} numberOfLines={1}>
              Product Context: {focusProduct.translations[currentLanguage]?.title || focusProduct.translations.en?.title || focusProduct.originalNameJa}
            </Text>
          </View>
        )}

        {/* Messages */}
        <ScrollView
          ref={scrollRef}
          style={styles.chatBody}
          contentContainerStyle={{ padding: 14, paddingBottom: 24 }}
        >
          {messages.length === 0 && (
            <View style={[styles.welcomeCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <View style={styles.welcomeTop}>
                <Ionicons name="sparkles" size={20} color={palette.gold} />
                <Text style={[styles.welcomeTitle, { color: palette.textMain }]}>
                  {currentLanguage === 'ne'
                    ? 'नमस्ते! म तपाईंको AI फार्मासिस्ट हुँ'
                    : 'Ask AI Pharma About Any Symptom or Global Medicine'}
                </Text>
              </View>
              <Text style={[styles.welcomeDesc, { color: palette.textMuted }]}>
                {currentLanguage === 'ne'
                  ? 'लक्षण वा आफ्नो देशको औषधिको नाम लेख्नुहोस् — म जापान र ८ देशको प्रमाणित OTC औषधि, डोज र सुरक्षा जानकारी देखाउनेछु।'
                  : 'Grounded in our verified 110-product catalog across Japan, USA, India, UK, France, Germany, Spain & South Korea. Tap a quick question below or type your own:'}
              </Text>
              <View style={styles.quickGrid}>
                {quickPrompts.map((qp) => (
                  <TouchableOpacity
                    key={qp}
                    style={[styles.quickChip, { backgroundColor: palette.primaryLight, borderColor: palette.border }]}
                    onPress={() => void sendQuestion(qp)}
                  >
                    <Ionicons name="chatbubble-ellipses-outline" size={13} color={palette.primary} />
                    <Text style={[styles.quickChipText, { color: palette.textMain }]}>{qp}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            const suggestedProducts = (msg.suggestedBarcodes || [])
              .map((bc) => products.find((p) => p.barcode === bc))
              .filter(Boolean) as Product[];

            return (
              <View
                key={msg.id}
                style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowBot]}
              >
                <View
                  style={[
                    styles.bubble,
                    isUser
                      ? { backgroundColor: THEME.colors.primaryDark, borderBottomRightRadius: 4 }
                      : { backgroundColor: palette.card, borderColor: palette.border, borderWidth: 1, borderBottomLeftRadius: 4 },
                  ]}
                >
                  {!isUser && (
                    <View style={styles.botBadgeRow}>
                      <Ionicons name="medkit" size={12} color={palette.gold} />
                      <Text style={[styles.botLabel, { color: palette.goldDark }]}>
                        AI PHARMA · {msg.engine === 'gemini' ? 'GEMINI 2.5 FLASH' : 'CLINICAL RULES'}
                      </Text>
                    </View>
                  )}
                  <Text style={[styles.msgText, { color: isUser ? '#FFFFFF' : palette.textMain }]}>
                    {msg.text}
                  </Text>

                  {msg.safetyHighlights && msg.safetyHighlights.length > 0 && (
                    <View style={styles.highlightsWrap}>
                      {msg.safetyHighlights.map((h, i) => (
                        <View
                          key={`${msg.id}-h-${i}`}
                          style={[styles.highlightPill, { backgroundColor: isObsidian ? '#222A40' : '#FDF6DC' }]}
                        >
                          <Text style={[styles.highlightText, { color: isObsidian ? '#F5D57A' : '#7C5E10' }]}>
                            {h}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {suggestedProducts.length > 0 && (
                    <View style={styles.suggestedSection}>
                      <Text style={[styles.suggestedHeader, { color: palette.textMuted }]}>
                        Matched Verified Medicines (Tap to inspect):
                      </Text>
                      {suggestedProducts.map((sp) => {
                        const title =
                          sp.translations[currentLanguage]?.title ||
                          sp.translations.en?.title ||
                          sp.originalNameJa;
                        return (
                          <TouchableOpacity
                            key={sp.barcode}
                            style={[
                              styles.suggestedCard,
                              { backgroundColor: palette.background, borderColor: palette.border },
                            ]}
                            onPress={() => {
                              onClose();
                              onSelectProduct(sp);
                            }}
                          >
                            {sp.imageUrl ? (
                              <Image
                                source={{ uri: resolveProductImageUrl(sp.imageUrl) }}
                                style={styles.suggestedImg}
                                resizeMode="contain"
                              />
                            ) : (
                              <View style={[styles.suggestedImg, { alignItems: 'center', justifyContent: 'center' }]}>
                                <Ionicons name="medkit-outline" size={20} color={palette.primary} />
                              </View>
                            )}
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.suggestedTitle, { color: palette.textMain }]} numberOfLines={1}>
                                {title}
                              </Text>
                              <Text style={[styles.suggestedMeta, { color: palette.textMuted }]} numberOfLines={1}>
                                {sp.originCountry} · {sp.ingredientsJa.slice(0, 48)}
                              </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={16} color={palette.gold} />
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}

                  {msg.disclaimer && (
                    <Text style={[styles.disclaimerText, { color: palette.textSubtle }]}>
                      {msg.disclaimer}
                    </Text>
                  )}
                  <Text style={[styles.timeText, { color: isUser ? 'rgba(255,255,255,0.65)' : palette.textSubtle }]}>
                    {msg.timestamp}
                  </Text>
                </View>
              </View>
            );
          })}

          {isLoading && (
            <View style={[styles.loadingRow, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <ActivityIndicator size="small" color={palette.gold} />
              <Text style={[styles.loadingText, { color: palette.textMuted }]}>
                AI Pharmacist is checking active ingredients & dosage rules...
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Input Composer */}
        <View style={[styles.composer, { backgroundColor: palette.card, borderTopColor: palette.border }]}>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: palette.background,
                color: palette.textMain,
                borderColor: palette.border,
              },
            ]}
            placeholder={
              currentLanguage === 'ne'
                ? 'लक्षण वा औषधिको नाम लेख्नुहोस्...'
                : 'Ask about symptoms, dosage, or home-country equivalents...'
            }
            placeholderTextColor={palette.textSubtle}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => void sendQuestion()}
            returnKeyType="send"
          />
          <TouchableOpacity
            style={[styles.sendBtn, { backgroundColor: palette.primaryDark, borderColor: palette.gold }]}
            onPress={() => void sendQuestion()}
            disabled={isLoading || !input.trim()}
          >
            <Ionicons name="send" size={18} color={palette.gold} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'web' ? 14 : 50,
    paddingBottom: 14,
    borderBottomWidth: 2,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  avatarBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  headerSub: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '600' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  clearBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  focusText: { fontSize: 12, fontWeight: '700', flex: 1 },
  chatBody: { flex: 1 },
  welcomeCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  welcomeTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  welcomeTitle: { fontSize: 16, fontWeight: '800', flex: 1 },
  welcomeDesc: { fontSize: 13, lineHeight: 19, marginBottom: 12 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  quickChipText: { fontSize: 12, fontWeight: '700' },
  msgRow: { marginBottom: 12, flexDirection: 'row' },
  msgRowUser: { justifyContent: 'flex-end' },
  msgRowBot: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '90%', borderRadius: 16, padding: 12 },
  botBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 6 },
  botLabel: { fontSize: 10, fontWeight: '900', letterSpacing: 0.6 },
  msgText: { fontSize: 14, lineHeight: 20 },
  highlightsWrap: { marginTop: 8, gap: 5 },
  highlightPill: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 },
  highlightText: { fontSize: 11.5, fontWeight: '700' },
  suggestedSection: { marginTop: 10, gap: 6 },
  suggestedHeader: { fontSize: 11, fontWeight: '800', marginBottom: 2 },
  suggestedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  suggestedImg: { width: 40, height: 40, borderRadius: 8, backgroundColor: '#FFFFFF' },
  suggestedTitle: { fontSize: 12.5, fontWeight: '800' },
  suggestedMeta: { fontSize: 11, marginTop: 2 },
  disclaimerText: { fontSize: 10, marginTop: 8, fontStyle: 'italic' },
  timeText: { fontSize: 10, marginTop: 4, textAlign: 'right' },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  loadingText: { fontSize: 12, fontWeight: '600' },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 12,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
