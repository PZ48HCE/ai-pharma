import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../styles/theme';

interface ManualBarcodeModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmitBarcode: (barcode: string) => void;
}

const QUICK_EXAMPLES = [
  { label: 'Salonpas Ae OTC', code: '4987188100578' },
  { label: 'Ohta’s Isan GI', code: '4987033409060' },
  { label: 'Taiko Seirogan', code: '4987110001614' },
  { label: 'Shiroi Koibito', code: '4956758001020' },
  { label: 'Tokyo Banana', code: '4534315000015' },
  { label: 'Nissin Seafood (Pork!)', code: '4902105003374' },
];

export const ManualBarcodeModal: React.FC<ManualBarcodeModalProps> = ({
  visible,
  onClose,
  onSubmitBarcode,
}) => {
  const [code, setCode] = useState('');

  const handleLookup = () => {
    const cleaned = code.replace(/\s+/g, '').trim();
    if (!cleaned) return;
    onClose();
    setCode('');
    onSubmitBarcode(cleaned);
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Ionicons name="keypad-outline" size={20} color={THEME.colors.primary} style={{ marginRight: 8 }} />
              <Text style={styles.title}>Manual Barcode Lookup</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={THEME.colors.textMuted} />
            </TouchableOpacity>
          </View>

          <Text style={styles.sub}>
            Enter a JAN / EAN-13 or UPC code printed beneath the bars. Unknown codes automatically query Open Food Facts, Open Beauty Facts, and UPCitemdb when online.
          </Text>

          <TextInput
            style={styles.input}
            value={code}
            onChangeText={setCode}
            placeholder="e.g. 4901301413246"
            placeholderTextColor={THEME.colors.textSubtle}
            keyboardType="number-pad"
            autoFocus
            onSubmitEditing={handleLookup}
          />

          <Text style={styles.quickLabel}>Quick Lookup Examples:</Text>
          <View style={styles.chipsWrap}>
            {QUICK_EXAMPLES.map((ex) => (
              <TouchableOpacity
                key={ex.code}
                style={styles.chip}
                onPress={() => setCode(ex.code)}
              >
                <Text style={styles.chipText}>{ex.label}</Text>
                <Text style={styles.chipCode}>{ex.code}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, !code.trim() && styles.submitBtnDisabled]}
            disabled={!code.trim()}
            onPress={handleLookup}
          >
            <Ionicons name="search" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.submitBtnText}>Look Up Product</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: THEME.spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: THEME.borderRadius.xl,
    padding: THEME.spacing.lg,
    ...THEME.shadows.float,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: THEME.colors.textMain,
  },
  sub: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    lineHeight: 18,
    marginBottom: THEME.spacing.md,
  },
  input: {
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
    borderRadius: THEME.borderRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: THEME.colors.textMain,
    backgroundColor: THEME.colors.background,
    marginBottom: THEME.spacing.md,
  },
  quickLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textMuted,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: THEME.spacing.lg,
  },
  chip: {
    backgroundColor: THEME.colors.background,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textMain,
  },
  chipCode: {
    fontSize: 10,
    color: THEME.colors.textMuted,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.primary,
    paddingVertical: 14,
    borderRadius: THEME.borderRadius.round,
  },
  submitBtnDisabled: {
    opacity: 0.45,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
