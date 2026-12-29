import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME, LANGUAGE_LABELS, SUPPORTED_LANGUAGES } from '../styles/theme';
import { SupportedLanguage } from '../types/product';

interface LanguagePickerModalProps {
  visible: boolean;
  onClose: () => void;
  selectedLanguage: SupportedLanguage;
  onSelectLanguage: (lang: SupportedLanguage) => void;
}

export const LanguagePickerModal: React.FC<LanguagePickerModalProps> = ({
  visible,
  onClose,
  selectedLanguage,
  onSelectLanguage,
}) => {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity activeOpacity={1} style={styles.dialog}>
          <View style={styles.header}>
            <Text style={styles.title}>Select Language (8 Supported · नेपाली Included)</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={20} color={THEME.colors.textMuted} />
            </TouchableOpacity>
          </View>

          <Text style={styles.sub}>
            App UI, product descriptions, ingredients, and instructions adapt instantly.
          </Text>

          <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
            {SUPPORTED_LANGUAGES.map((lang) => {
              const meta = LANGUAGE_LABELS[lang];
              const isSelected = selectedLanguage === lang;

              return (
                <TouchableOpacity
                  key={lang}
                  style={[styles.langItem, isSelected && styles.langItemSelected]}
                  onPress={() => {
                    onSelectLanguage(lang);
                    onClose();
                  }}
                >
                  <View style={styles.langLeft}>
                    <Text style={styles.flag}>{meta.flag}</Text>
                    <View>
                      <Text style={[styles.langNative, isSelected && styles.langNativeSelected]}>
                        {meta.native}
                      </Text>
                      <Text style={styles.langEnglish}>{meta.label}</Text>
                    </View>
                  </View>

                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={22} color={THEME.colors.primary} />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: THEME.spacing.lg,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.xl,
    padding: THEME.spacing.lg,
    ...THEME.shadows.float,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: THEME.colors.textMain,
  },
  sub: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    lineHeight: 18,
    marginBottom: THEME.spacing.md,
  },
  langItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: THEME.borderRadius.md,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  langItemSelected: {
    backgroundColor: THEME.colors.primaryLight,
    borderColor: THEME.colors.gold,
  },
  langLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flag: {
    fontSize: 22,
    marginRight: 12,
  },
  langNative: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.textMain,
  },
  langNativeSelected: {
    color: THEME.colors.primary,
  },
  langEnglish: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 1,
  },
});
