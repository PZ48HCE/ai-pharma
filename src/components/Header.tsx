import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME, LANGUAGE_LABELS, getPalette } from '../styles/theme';
import { AppThemeMode, SupportedLanguage } from '../types/product';
import { UI_STRINGS } from '../i18n/uiStrings';

interface HeaderProps {
  currentLanguage: SupportedLanguage;
  onOpenLanguagePicker: () => void;
  isApiOnline: boolean;
  shoppingListCount: number;
  onOpenShoppingList: () => void;
  themeMode: AppThemeMode;
  onToggleThemeMode: () => void;
  onOpenAiHealthChat: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentLanguage,
  onOpenLanguagePicker,
  isApiOnline,
  shoppingListCount,
  onOpenShoppingList,
  themeMode,
  onToggleThemeMode,
  onOpenAiHealthChat,
}) => {
  const currentLangMeta = LANGUAGE_LABELS[currentLanguage] || LANGUAGE_LABELS.en;
  const strings = UI_STRINGS[currentLanguage] || UI_STRINGS.en;
  const palette = getPalette(themeMode);

  return (
    <View style={[styles.container, { backgroundColor: palette.primaryDark, borderBottomColor: palette.gold }]}>
      <View style={styles.brandContainer}>
        {/* AI Pharma Royal Navy & Imperial Gold Emblem */}
        <View style={styles.logoBadge}>
          <Ionicons name="medkit" size={18} color={THEME.colors.royalDeep} />
          <View style={styles.colorDotsRow}>
            <View style={[styles.dot, { backgroundColor: THEME.colors.royalDeep }]} />
            <View style={[styles.dot, { backgroundColor: THEME.colors.greenDark }]} />
            <View style={[styles.dot, { backgroundColor: THEME.colors.coral }]} />
          </View>
        </View>
        <View style={{ flexShrink: 1 }}>
          <View style={styles.titleRow}>
            <Text style={styles.brandTitle} numberOfLines={1}>
              AI <Text style={styles.brandTitlePharma}>Pharma</Text>
            </Text>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isApiOnline ? '#34D399' : THEME.colors.gold },
              ]}
            />
          </View>
          <Text style={styles.brandSubtitle} numberOfLines={1}>
            {strings.subtitle}
          </Text>
        </View>
      </View>

      <View style={styles.rightRow}>
        <TouchableOpacity
          style={styles.listButton}
          onPress={onOpenAiHealthChat}
          activeOpacity={0.75}
          accessibilityLabel="Open AI Health Consultant"
        >
          <Ionicons name="chatbubbles-outline" size={16} color={palette.gold} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.listButton}
          onPress={onToggleThemeMode}
          activeOpacity={0.75}
          accessibilityLabel="Toggle Royal or Obsidian Dark theme"
        >
          <Ionicons
            name={themeMode === 'obsidian' ? 'sunny' : 'moon-outline'}
            size={16}
            color={themeMode === 'obsidian' ? '#FDE68A' : '#FDF6DC'}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.listButton}
          onPress={onOpenShoppingList}
          activeOpacity={0.75}
        >
          <Ionicons name="checkbox-outline" size={16} color="#FDF6DC" />
          {shoppingListCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{shoppingListCount > 9 ? '9+' : shoppingListCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.langPill}
          onPress={onOpenLanguagePicker}
          activeOpacity={0.75}
        >
          <Text style={styles.flagEmoji}>{currentLangMeta.flag}</Text>
          <Text style={styles.langText}>{currentLangMeta.short}</Text>
          <Ionicons name="chevron-down" size={12} color={THEME.colors.gold} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: Platform.OS === 'web' ? 12 : 48,
    paddingBottom: 10,
    backgroundColor: THEME.colors.primaryDark,
    borderBottomWidth: 2,
    borderBottomColor: THEME.colors.gold,
    gap: 6,
  },
  brandContainer: { flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0 },
  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: THEME.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: THEME.colors.goldLight,
    flexShrink: 0,
  },
  colorDotsRow: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 1,
  },
  dot: { width: 3.5, height: 3.5, borderRadius: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  brandTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.3,
    color: '#FFFFFF',
  },
  brandTitlePharma: {
    color: THEME.colors.gold,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginLeft: 5 },
  brandSubtitle: { fontSize: 9.5, color: 'rgba(255,255,255,0.78)', fontWeight: '600' },
  rightRow: { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 0 },
  listButton: {
    position: 'relative',
    width: 31,
    height: 31,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: THEME.colors.coral,
    borderWidth: 1,
    borderColor: THEME.colors.goldLight,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#FFFFFF', fontSize: 9.5, fontWeight: '800' },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.55)',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: THEME.borderRadius.round,
  },
  flagEmoji: { fontSize: 13, marginRight: 4 },
  langText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF', marginRight: 2 },
});
